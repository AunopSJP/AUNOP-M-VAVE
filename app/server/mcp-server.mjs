#!/usr/bin/env node
/**
 * Keywave Studio — local MCP bridge server
 * ---------------------------------------------------------------------------
 * A zero-dependency Model Context Protocol server that exposes the app's
 * music tools to Claude, ChatGPT, Gemini, local LLMs or any MCP-capable client.
 *
 *   npm run mcp                 Start the HTTP (Streamable HTTP / JSON-RPC) bridge on :8787
 *   npm run mcp:stdio           Stdio proxy for desktop MCP clients (requires the HTTP bridge running)
 *
 * How it works:
 *   1. Keywave Studio (browser) connects to http://localhost:8787 from AI Coach → MCP hub.
 *   2. The browser long-polls GET /api/commands for tool calls.
 *   3. An external AI calls POST /mcp → tools/call. The bridge queues the command,
 *      the browser executes it against live app state and POSTs /api/results.
 *   4. The MCP client receives the real result as JSON text content.
 *
 * Environment: PORT (default 8787), HOST (default 127.0.0.1), COMMAND_TIMEOUT_MS (default 15000).
 */
import { createServer } from 'node:http';
import process from 'node:process';
import readline from 'node:readline';

const VERSION = '1.0.0';
const SERVER_NAME = 'keywave-studio-mcp';
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const COMMAND_TIMEOUT_MS = Number(process.env.COMMAND_TIMEOUT_MS || 15000);
const HTTP_BASE = `http://127.0.0.1:${PORT}`;
const IS_STDIO_PROXY = process.argv.includes('--stdio');
const debug = (...args) => {
  if (process.env.DEBUG_MCP) console.error('[mcp:debug]', ...args);
};

const tool = (name, description, properties = {}, required = []) => ({
  name,
  description,
  inputSchema: {
    type: 'object',
    properties,
    ...(required.length ? { required } : {}),
    additionalProperties: false,
  },
});

const MACRO_SCHEMA = {
  warmth: { type: 'number', minimum: 0, maximum: 100, description: 'Low-end body and cosiness.' },
  brightness: { type: 'number', minimum: 0, maximum: 100, description: 'Top-end sparkle versus duskiness.' },
  space: { type: 'number', minimum: 0, maximum: 100, description: 'Reverb and echo amount.' },
  retro: { type: 'number', minimum: 0, maximum: 100, description: '80s chorus wobble and tape-style grit.' },
  punch: { type: 'number', minimum: 0, maximum: 100, description: 'Attack tightness and forward compression.' },
  shimmer: { type: 'number', minimum: 0, maximum: 100, description: 'Glassy octave layer above each note.' },
  volume: { type: 'number', minimum: 0, maximum: 100, description: 'Final loudness of the instrument.' },
  wildness: { type: 'number', minimum: 0, maximum: 100, description: 'Resonance, drive and unpredictable movement.' },
};

const TOOLS = [
  tool(
    'get_state',
    'Report what is currently loaded in Keywave: the active tab, Learn song and step, Sound Lab preset and macro values, Quick Studio project, transport state and tracks.',
    {},
  ),
  tool(
    'generate_progression',
    'Generate an 8-chord playable progression from a mood, key, style, chord symbols or free-text prompt, then load it into Learn & Play. Example prompt: "dreamy synthwave in A minor" or "Am F C G".',
    {
      prompt: { type: 'string', description: 'Free-text description, mood, song-style idea, or chord symbols like "Am F C G".' },
      mood: { type: 'string', description: 'Optional mood such as sad, dreamy, happy.' },
      style: { type: 'string', description: 'Optional genre such as synthwave, lo-fi, pop, trap.' },
      key: { type: 'string', description: 'Optional key, e.g. "A minor" or "C major".' },
      title: { type: 'string', description: 'Optional custom title.' },
      bars: { type: 'number', description: 'Hint only; Keywave songs use 8 chords.' },
    },
  ),
  tool(
    'load_into_learn',
    'Load a chord progression or a described song into Learn & Play. Accepts free text, a title and/or an array of chord symbols such as ["Am7","Fmaj7","Cmaj7","G"].',
    {
      prompt: { type: 'string', description: 'Description or idea for the song.' },
      title: { type: 'string', description: 'Optional song title.' },
      chords: { type: 'array', items: { type: 'string' }, description: 'Optional chord symbols to use in order.' },
    },
  ),
  tool(
    'tweak_synth',
    'Adjust the Sound Lab synth. You can pass explicit macro values (warmth, brightness, space, retro, punch, shimmer, volume, wildness) OR a plain-English request like "more vintage", "brighter", "more space", "punchier", "dreamier" or "softer".',
    {
      request: { type: 'string', description: 'Plain-English direction for the sound, e.g. "more vintage" or "cleaner and softer".' },
      ...MACRO_SCHEMA,
    },
  ),
  tool(
    'create_preset',
    'Design a brand-new synth preset from a plain-English prompt and load it into Sound Lab. The 8 easy-tweak macro knobs are updated automatically.',
    {
      prompt: { type: 'string', description: 'Describe the sound, e.g. "dreamy synth pad like The Weeknd".' },
      name: { type: 'string', description: 'Optional custom preset name.' },
    },
    ['prompt'],
  ),
  tool(
    'add_bassline',
    'Add a matching bassline to Quick Studio across all 16 bars. It follows the root of each chord in the current key and groove.',
    { style: { type: 'string', description: 'Optional hint such as "pulse", "syncopated" or "deep".' } },
  ),
  tool(
    'set_groove',
    'Switch the Quick Studio drum groove and pad kit. Supports Synthwave, Pop, Hip-Hop and Lo-Fi.',
    { genre: { type: 'string', description: 'One of: synthwave, pop, hip-hop, lo-fi.' } },
    ['genre'],
  ),
  tool(
    'analyze_playing',
    'Analyze what the user is playing in real time from MIDI input. Returns held/recent note names, the identified chord, whether it fits the current key, and a plain-English explanation.',
    {},
  ),
  tool(
    'open_tab',
    'Switch the Thai interface to a tab: learn (ฝึกเล่น), lab (คลังเสียงซิน), studio (ทำเพลง), xo (🔥 โหมด The Weeknd) or coach (ผู้ช่วย AI).',
    { tab: { type: 'string', enum: ['learn', 'lab', 'studio', 'xo', 'coach'], description: 'Target tab.' } },
    ['tab'],
  ),
  tool(
    'control_transport',
    'Start or stop playback in the active tab: Learn & Play guide, Quick Studio, or the XO / The Weeknd quick-play starter jam.',
    { action: { type: 'string', enum: ['play', 'stop'], description: 'Transport action.' } },
    ['action'],
  ),
  tool(
    'set_one_finger_chord',
    "Turn the Thai beginner feature 'โหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)' on or off. When on, pressing a single key on the SMK-25 II plays a full 5-note rich chord (1-3-5-7-9) in the current key. Omit `enabled` to toggle.",
    { enabled: { type: 'boolean', description: 'true = on, false = off. Omit to toggle.' } },
  ),
  tool(
    'set_weeknd_preset',
    "Load one of the 8 XO / The Weeknd Sound Vault presets and (by default) switch to the '🔥 โหมด The Weeknd' tab. Accepts a preset id or keywords: blinding-lights, is-there-someone-else, take-my-breath, save-your-tears, starboy, i-feel-it-coming, the-hills, wicked-games.",
    {
      preset: { type: 'string', description: 'Preset id or keyword, e.g. "blinding-lights", "The Hills", "Save Your Tears".' },
      open: { type: 'boolean', description: 'Switch to the The Weeknd tab (default true).' },
    },
    ['preset'],
  ),
  tool(
    'set_weeknd_knobs',
    "Adjust the 8 Thai-labelled XO / The Weeknd knobs: 1. ความอุ่นยุค 80s (warmth80), 2. เสียงสั่นเทปเก่า (wobble), 3. ความก้องอวกาศ (reverb), 4. ความพุ่งของซิน (cutoff), 5. เสียงประสานหนา (chorus), 6. เบสกระแทก (subPunch), 7. เสียงแตก (grit), 8. ความดัง (volume). Pass explicit 0–100 values or a plain request such as 'warmer 80s' or 'เพิ่มเสียงแตก'.",
    {
      warmth80: { type: 'number', minimum: 0, maximum: 100, description: 'ความอุ่นยุค 80s (Analog Warmth)' },
      wobble: { type: 'number', minimum: 0, maximum: 100, description: 'เสียงสั่นเทปเก่า (Tape Wobble)' },
      reverb: { type: 'number', minimum: 0, maximum: 100, description: 'ความก้องอวกาศ (Space Reverb)' },
      cutoff: { type: 'number', minimum: 0, maximum: 100, description: 'ความพุ่งของซิน (Synth Cutoff)' },
      chorus: { type: 'number', minimum: 0, maximum: 100, description: 'เสียงประสานหนา (Chorus)' },
      subPunch: { type: 'number', minimum: 0, maximum: 100, description: 'เบสกระแทก (Sub Punch)' },
      grit: { type: 'number', minimum: 0, maximum: 100, description: 'เสียงแตก (Dark Grit)' },
      volume: { type: 'number', minimum: 0, maximum: 100, description: 'ความดัง (Volume)' },
      request: { type: 'string', description: 'Optional plain-language tweak, English or Thai, e.g. "more tape wobble" or "เพิ่มความก้อง".' },
    },
  ),
  tool(
    'play_song_starter',
    "Pick one of the 4 quick-play song starters in the '🔥 โหมด The Weeknd' tab and start/stop jamming its chord progression with bassline and drums. Starter ids: starter-blinding (Blinding Lights style), starter-tears (Save Your Tears style), starter-starboy (Starboy style), starter-hills (The Hills style).",
    {
      starter: { type: 'string', description: 'Starter id, title or style keyword.' },
      play: { type: 'boolean', description: 'true (default) starts playing, false only loads the starter.' },
    },
  ),
];

// ---------------------------------------------------------------------------
// Browser command queue
// ---------------------------------------------------------------------------
/** @type {Array<{id:string, tool:string, args:Record<string, unknown>}>} */
const commandQueue = [];
/** @type {Map<string, {resolve:Function, timer:NodeJS.Timeout, tool:string}>} */
const pending = new Map();
/** @type {Set<{resolve:Function, timer:NodeJS.Timeout}>} */
const pollWaiters = new Set();
const recentClients = new Map();
let commandCounter = 0;

function queueCommand(toolName, args) {
  return new Promise((resolve, reject) => {
    const id = `cmd_${++commandCounter}_${Date.now().toString(36)}`;
    const command = { id, tool: toolName, args: args ?? {} };
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(
        new Error(
          'Keywave Studio did not respond in time. Open the app, go to ผู้ช่วย AI → ตั้งค่าเพิ่มเติม (Advanced), make sure the MCP bridge shows Connected (เชื่อมต่อแล้ว), then try again.',
        ),
      );
    }, COMMAND_TIMEOUT_MS);
    pending.set(id, { resolve, timer, tool: toolName });

    // Hand the command straight to a waiting poller when possible.
    let delivered = false;
    debug(`queue ${toolName} ${id}; waiters=${pollWaiters.size}; queue=${commandQueue.length}`);
    for (const waiter of pollWaiters) {
      clearTimeout(waiter.timer);
      pollWaiters.delete(waiter);
      waiter.resolve({ command });
      delivered = true;
      break;
    }
    if (!delivered) commandQueue.push(command);
    debug(`delivered=${delivered}`);
  });
}

function deliverResult(id, result, error) {
  const entry = pending.get(id);
  if (!entry) return false;
  clearTimeout(entry.timer);
  pending.delete(id);
  if (error) entry.resolve({ __error: error });
  else entry.resolve({ __result: result });
  return true;
}

function touchClient(clientId) {
  if (!clientId) return;
  recentClients.set(clientId, Date.now());
   const cutoff = Date.now() - 60000;
  for (const [key, seen] of recentClients) {
    if (seen < cutoff) recentClients.delete(key);
  }
}

function connectedClientCount() {
  const since = Date.now() - 45000;
  let recent = 0;
  for (const seen of recentClients.values()) if (seen >= since) recent += 1;
  return Math.max(pollWaiters.size, recent);
}

// ---------------------------------------------------------------------------
// JSON-RPC / MCP handling
// ---------------------------------------------------------------------------
let rpcCounter = 0;
const rpcId = () => `${SERVER_NAME}-${++rpcCounter}`;

async function handleRpc(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return { jsonrpc: '2.0', id: message?.id ?? null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request.' } };
  }
  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;
  if (isNotification || method.startsWith('notifications/')) {
    return null;
  }
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, text, data) => ({ jsonrpc: '2.0', id, error: { code, message: text, ...(data ? { data } : {}) } });

  switch (method) {
    case 'initialize': {
      const requested = typeof params?.protocolVersion === 'string' ? params.protocolVersion : '2025-03-26';
      return ok({
        protocolVersion: requested,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, title: 'Keywave Studio', version: VERSION },
        instructions:
          "Keywave Studio is a beginner-friendly, fully Thai-language music learning and production app for the M-VAVE SMK-25 II MIDI controller, with an 'XO / The Weeknd Sound Vault' special mode. Use get_state first to see what is loaded (including oneFingerChord and the weeknd snapshot). Use generate_progression / load_into_learn to teach a song, create_preset or tweak_synth to shape the Sound Lab sound, add_bassline / set_groove to build a track, and analyze_playing to inspect MIDI input. For the Weeknd mode use set_weeknd_preset, set_weeknd_knobs and play_song_starter; open_tab accepts learn, lab, studio, xo, coach. Toggle the Thai 1-Finger Chord beginner switch with set_one_finger_chord. The Keywave browser tab must be open and connected from ผู้ช่วย AI (AI Coach) → ตั้งค่าเพิ่มเติม (Advanced) → MCP hub → Connect for commands to execute.",
      });
    }
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS });
    case 'tools/call': {
      const name = params?.name;
      const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};
      if (!TOOLS.some((entry) => entry.name === name)) {
        return fail(-32602, `Unknown tool: ${name}`);
      }
      try {
        const outcome = await queueCommand(name, args);
        if (outcome && typeof outcome === 'object' && '__error' in outcome) {
          return ok({
            content: [{ type: 'text', text: JSON.stringify({ ok: false, error: outcome.__error }) }],
            isError: true,
          });
        }
        const result = outcome?.__result;
        const failed = result && typeof result === 'object' && result.ok === false;
        return ok({
          content: [{ type: 'text', text: JSON.stringify(result ?? null) }],
          ...(failed ? { isError: true } : {}),
        });
      } catch (error) {
        return ok({
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                ok: false,
                error: error instanceof Error ? error.message : 'Keywave Studio did not respond.',
                hint: 'Open Keywave Studio → ผู้ช่วย AI → ตั้งค่าเพิ่มเติม (Advanced) → MCP hub → Connect, then retry.',
              }),
            },
          ],
          isError: true,
        });
      }
    }
    case 'resources/list':
      return ok({ resources: [] });
    case 'prompts/list':
      return ok({ prompts: [] });
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------
function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, status, body) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function handleCommandPoll(req, res, url) {
  const clientId = url.searchParams.get('client') || 'anonymous';
  const waitMs = Math.min(30000, Math.max(0, Number(url.searchParams.get('wait') || 0)));
  touchClient(clientId);
  debug(`poll start client=${clientId} wait=${waitMs} queue=${commandQueue.length}`);

  if (commandQueue.length > 0) {
    const command = commandQueue.shift();
    sendJson(res, 200, { command });
    return;
  }
  if (waitMs === 0) {
    sendJson(res, 200, { command: null });
    return;
  }

  let settled = false;
  const cleanup = () => {
    if (settled) return;
    settled = true;
    if (waiter.timer) clearTimeout(waiter.timer);
    pollWaiters.delete(waiter);
  };
  const finish = (payload) => {
    debug(`poll finish payload=${payload ? 'yes' : 'no'} ended=${res.writableEnded} settled=${settled}`);
    cleanup();
    if (!res.writableEnded) {
      setCors(res);
      if (payload) sendJson(res, 200, payload);
      else {
        res.writeHead(204);
        res.end();
      }
    }
  };
  const waiter = {
    resolve: (payload) => finish(payload),
    timer: null,
  };
  waiter.timer = setTimeout(() => {
    touchClient(clientId);
    finish(null);
  }, waitMs);
  pollWaiters.add(waiter);
  debug(`waiter added; total=${pollWaiters.size}`);
  res.on('close', () => {
    // The browser closed the long poll (usually when switching tabs). Drop the waiter quietly.
    debug(`res close settled=${settled} waiters=${pollWaiters.size}`);
    if (!settled) {
      clearTimeout(waiter.timer);
      pollWaiters.delete(waiter);
      settled = true;
    }
  });
}

const server = createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  let url;
  try {
    url = new URL(req.url ?? '/', HTTP_BASE);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Bad URL' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, {
      ok: true,
      service: SERVER_NAME,
      version: VERSION,
      connectedClients: connectedClientCount(),
      queuedCommands: commandQueue.length,
      pendingCommands: pending.size,
      tools: TOOLS.length,
      mcpEndpoint: `${HTTP_BASE}/mcp`,
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/') {
    sendJson(res, 200, {
      service: SERVER_NAME,
      version: VERSION,
      description: 'Local MCP bridge for Keywave Studio (Thai UI + XO / The Weeknd Sound Vault). Open Keywave → ผู้ช่วย AI → ตั้งค่าเพิ่มเติม (Advanced) → MCP hub → Connect.',
      mcpEndpoint: `${HTTP_BASE}/mcp`,
      health: `${HTTP_BASE}/health`,
      connectedClients: connectedClientCount(),
      tools: TOOLS.map((entry) => ({ name: entry.name, description: entry.description })),
      quickStart: [
        `POST ${HTTP_BASE}/mcp  {"jsonrpc":"2.0","id":1,"method":"tools/list"}`,
        `POST ${HTTP_BASE}/mcp  {"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"analyze_playing","arguments":{}}}`,
      ],
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/commands') {
    handleCommandPoll(req, res, url);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/results') {
    try {
      const body = JSON.parse((await readBody(req)) || '{}');
      const delivered = deliverResult(body.id, body.result, body.error);
      sendJson(res, 200, { ok: true, delivered });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : 'Bad request' });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/mcp') {
    try {
      const raw = await readBody(req);
      let payload;
      try {
        payload = JSON.parse(raw);
      } catch {
        sendJson(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: body must be valid JSON.' } });
        return;
      }
      const messages = Array.isArray(payload) ? payload : [payload];
      const responses = [];
      for (const message of messages) {
        const response = await handleRpc(message);
        if (response) responses.push(response);
      }
      setCors(res);
      res.setHeader('Mcp-Session-Id', 'keywave-local');
      if (responses.length === 0) {
        res.writeHead(202);
        res.end();
        return;
      }
      // Notifications alongside requests: return only the response(s).
      sendJson(res, 200, Array.isArray(payload) ? responses : responses[0]);
    } catch (error) {
      sendJson(res, 500, {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32603, message: error instanceof Error ? error.message : 'Internal error' },
      });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found. Try /mcp, /health or /api/commands.' });
});

// ---------------------------------------------------------------------------
// Stdio proxy (optional, for desktop MCP clients like Claude Desktop)
// ---------------------------------------------------------------------------
async function runStdioProxy() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const write = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let message;
    try {
      message = JSON.parse(trimmed);
    } catch {
      write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    const isNotification = message.id === undefined || message.id === null || String(message.method ?? '').startsWith('notifications/');
    try {
      const response = await fetch(`${HTTP_BASE}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
        body: JSON.stringify(message),
      });
      const text = await response.text();
      if (isNotification) return;
      if (!text) {
        write({ jsonrpc: '2.0', id: message.id ?? null, error: { code: -32603, message: 'Empty response from Keywave bridge.' } });
        return;
      }
      process.stdout.write(`${text}\n`);
    } catch (error) {
      if (!isNotification) {
        write({
          jsonrpc: '2.0',
          id: message.id ?? null,
          error: {
            code: -32000,
            message: `Cannot reach the Keywave MCP bridge at ${HTTP_BASE}. Start it first with "npm run mcp". (${error instanceof Error ? error.message : 'connection failed'})`,
          },
        });
      }
    }
  });
  rl.on('close', () => process.exit(0));
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
if (IS_STDIO_PROXY) {
  process.stderr.write(`[keywave-mcp] stdio proxy → ${HTTP_BASE}/mcp\n`);
  runStdioProxy();
} else {
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[keywave-mcp] Port ${PORT} is already in use. Stop the other process or run with PORT=8788 npm run mcp`);
      console.error('If the bridge is already running, just open Keywave Studio and connect.');
      process.exit(0);
    }
    console.error('[keywave-mcp] Server error:', error);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    const shownHost = HOST === '0.0.0.0' || HOST === '127.0.0.1' ? 'localhost' : HOST;
    console.log('');
    console.log('  ◆ Keywave Studio — MCP bridge');
    console.log(`  ➜ MCP endpoint   http://${shownHost}:${PORT}/mcp`);
    console.log(`  ➜ Health         http://${shownHost}:${PORT}/health`);
    console.log(`  ➜ Exposed tools  ${TOOLS.length} (${TOOLS.map((entry) => entry.name).join(', ')})`);
    console.log('');
    console.log('  1. Keep this running.');
    console.log('  2. Open Keywave Studio → ผู้ช่วย AI → ตั้งค่าเพิ่มเติม (Advanced) → MCP hub → Connect.');
    console.log('  3. Point Claude, ChatGPT, Gemini or any local LLM at the MCP endpoint.');
    console.log('');
  });
  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
