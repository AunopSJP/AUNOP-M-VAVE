#!/usr/bin/env node
/** End-to-end check of the local MCP bridge: Thai browser app ↔ MCP server ↔ external AI JSON-RPC calls, including The Weeknd mode + 1-Finger Chord. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = 8799;
const bridge = `http://127.0.0.1:${port}`;
const outDir = join(root, 'out');

// Static server for the exported app.
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const statics = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  let file = join(outDir, normalize(p).replace(/^[/\\]+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    const idx = join(outDir, normalize(p).replace(/^[/\\]+/, ''), 'index.html');
    if (existsSync(idx)) file = idx;
    else { res.writeHead(404); res.end(); return; }
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => statics.listen(0, '127.0.0.1', r));
const appPort = statics.address().port;

const mcpProc = spawn(process.execPath, [join(root, 'server', 'mcp-server.mjs')], {
  env: { ...process.env, PORT: String(port), COMMAND_TIMEOUT_MS: '4000' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let mcpLog = '';
mcpProc.stdout.on('data', (d) => { mcpLog += d.toString(); });
mcpProc.stderr.on('data', (d) => { mcpLog += d.toString(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch { /* retry */ }
    await sleep(150);
  }
  return false;
}

let rpcId = 0;
async function rpc(method, params, notification = false) {
  const body = notification ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: ++rpcId, method, params };
  const res = await fetch(`${bridge}/mcp`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

const results = [];
const check = (name, cond, detail = '') => { results.push(cond); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); };

const { chromium } = await import('playwright-core');
const candidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const executablePath = candidates.find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });

try {
  check('bridge server starts', await waitFor(`${bridge}/health`));
  const health = await (await fetch(`${bridge}/health`)).json();
  check('health reports service and 14 tools', health.ok === true && health.tools === 14, `${health.tools} tools`);

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${appPort}/?tour=0&tab=coach`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);

  // Connect the app's MCP client (hidden behind the Thai Advanced drawer).
  await page.locator('section[data-tour="coach-chat"] [data-advanced] > button').click();
  await page.waitForTimeout(250);
  const hub = page.locator('section[data-tour="coach-chat"] [data-advanced]');
  const endpointInput = hub.locator('input[placeholder="http://localhost:8787"]');
  await endpointInput.fill(bridge);
  await hub.locator('button[type="submit"]', { hasText: 'เชื่อมต่อ' }).click();
  await page.waitForTimeout(1000);
  check('MCP hub shows Connected in Thai', (await hub.locator('text=เชื่อมต่อแล้ว').count()) > 0);
  check('MCP hub lists live server name', (await hub.locator('text=keywave-studio-mcp').count()) > 0);
  check('MCP hub lists 14 live tools', (await hub.locator('text=14 เครื่องมือ').count()) > 0);

  // MCP handshake before a tool call.
  const init = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'qa', version: '1.0' } });
  check('initialize handshake', init.json?.result?.serverInfo?.name === 'keywave-studio-mcp', init.json?.result?.serverInfo?.name);
  const note = await rpc('notifications/initialized', {}, true);
  check('notifications return 202', note.status === 202, `status ${note.status}`);
  const list = await rpc('tools/list', {});
  const toolNames = (list.json?.result?.tools ?? []).map((t) => t.name);
  check('tools/list exposes 14 tools', toolNames.length === 14, toolNames.join(', '));
  check('new Thai UX + Weeknd tools are exposed', ['set_one_finger_chord', 'set_weeknd_preset', 'set_weeknd_knobs', 'play_song_starter'].every((n) => toolNames.includes(n)));

  const callTool = async (name, args = {}) => {
    const out = await rpc('tools/call', { name, arguments: args });
    const text = out.json?.result?.content?.[0]?.text ?? 'null';
    let data = null;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    return { isError: Boolean(out.json?.result?.isError), data };
  };

  const state = await callTool('get_state');
  check('get_state returns Thai learn song + studio key', state.data.learn?.song === 'ฝนเที่ยงคืน' && state.data.studio?.key === 'A minor', `${state.data.learn?.song} / ${state.data.studio?.key}`);
  check('get_state reports oneFingerChord + weeknd snapshot', state.data.oneFingerChord === false && state.data.weeknd?.presetId === 'blinding-lights' && state.data.weeknd?.presets?.length === 8 && state.data.weeknd?.starters?.length === 4);

  const progress = await callTool('generate_progression', { prompt: 'dreamy synthwave in A minor', title: 'Bridge Night Drive' });
  check('generate_progression loads a song into Learn', progress.data.ok === true && progress.data.loadedInto === 'learn' && progress.data.song?.chords?.length === 8, JSON.stringify(progress.data.song?.chords));

  const preset = await callTool('create_preset', { prompt: 'dreamy synth pad like The Weeknd', name: 'MCP Dream Pad' });
  check('create_preset designs and loads a custom preset', preset.data.ok === true && preset.data.preset?.name === 'MCP Dream Pad' && Number.isFinite(preset.data.preset?.macros?.warmth), preset.data.preset?.name);

  const tweak = await callTool('tweak_synth', { request: 'more vintage and warmer' });
  check('tweak_synth changes macros via free text', tweak.data.ok === true && Array.isArray(tweak.data.changed) && tweak.data.changed.length > 0, (tweak.data.changed ?? []).join(', '));

  const direct = await callTool('tweak_synth', { brightness: 30, space: 88 });
  check('tweak_synth accepts explicit macro values', direct.data.ok === true && direct.data.macros?.brightness === 30 && direct.data.macros?.space === 88, JSON.stringify({ b: direct.data.macros?.brightness, s: direct.data.macros?.space }));

  const bass = await callTool('add_bassline', {});
  check('add_bassline adds clips to Studio', bass.data.ok === true && Array.isArray(bass.data.chords), String(bass.data.chords));

  const groove = await callTool('set_groove', { genre: 'lo-fi' });
  check('set_groove switches the kit', groove.data.ok === true && groove.data.groove?.id === 'lofi', groove.data.groove?.name);

  // 1-Finger Chord toggle
  const oneFingerOn = await callTool('set_one_finger_chord', { enabled: true });
  check('set_one_finger_chord turns the beginner toggle on', oneFingerOn.data.ok === true && oneFingerOn.data.oneFingerChord === true, oneFingerOn.data.message);
  await page.waitForTimeout(250);
  check('browser reflects 1-Finger Chord switch', (await page.getByRole('switch', { name: /โหมดกดนิ้วเดียวเป็นคอร์ด/ }).getAttribute('aria-checked')) === 'true');
  const oneFingerOff = await callTool('set_one_finger_chord', { enabled: false });
  check('set_one_finger_chord turns it back off', oneFingerOff.data.ok === true && oneFingerOff.data.oneFingerChord === false);

  // MIDI-like chord via the app's own on-screen keys, then ask analyze_playing.
  await page.locator('button[aria-label^="A3 คีย์"]').click({ force: true });
  await page.locator('button[aria-label^="C4 คีย์"]').click({ force: true });
  await page.locator('button[aria-label^="E4 คีย์"]').click({ force: true });
  await page.waitForTimeout(200);
  const analysis = await callTool('analyze_playing');
  check('analyze_playing identifies the chord from live input', analysis.data.ok === true && analysis.data.hasNotes === true, `${analysis.data.chord} · ${analysis.data.held?.join(' ')}`);

  // The Weeknd mode through MCP
  const openXo = await callTool('open_tab', { tab: 'xo' });
  check('open_tab switches to xo (โหมด The Weeknd)', openXo.data.ok === true && openXo.data.tab === 'xo', openXo.data.tab);
  await page.waitForTimeout(350);
  check('browser shows The Weeknd theme', (await page.locator('.app-shell.theme-xo').count()) === 1);

  const hills = await callTool('set_weeknd_preset', { preset: 'The Hills' });
  check('set_weeknd_preset resolves keywords (The Hills)', hills.data.ok === true && hills.data.preset?.id === 'the-hills' && hills.data.pads?.length === 8, hills.data.preset?.name);
  await page.waitForTimeout(350);
  check('browser hero updates to The Hills preset', (await page.locator('h1').innerText()).includes('The Hills'));

  const allPresets = [];
  for (const id of ['blinding-lights', 'is-there-someone-else', 'take-my-breath', 'save-your-tears', 'starboy', 'i-feel-it-coming', 'wicked-games']) {
    const r = await callTool('set_weeknd_preset', { preset: id, open: false });
    allPresets.push(r.data.ok === true && r.data.preset?.id === id);
  }
  check('all 8 Weeknd presets load through MCP', allPresets.every(Boolean), `${allPresets.filter(Boolean).length}/7 + the-hills`);

  const knobs = await callTool('set_weeknd_knobs', { grit: 91, volume: 64, wobble: 55 });
  check('set_weeknd_knobs sets Thai-labelled knobs by id', knobs.data.ok === true && knobs.data.knobs?.grit === 91 && knobs.data.knobs?.volume === 64 && knobs.data.knobs?.wobble === 55, JSON.stringify(knobs.data.knobs));
  const knobTweak = await callTool('set_weeknd_knobs', { request: 'เพิ่มเสียงแตก' });
  check('set_weeknd_knobs understands a Thai request', knobTweak.data.ok === true && knobTweak.data.changed > 0, `changed ${knobTweak.data.changed}`);
  const unknownPreset = await callTool('set_weeknd_preset', { preset: 'not-a-real-weeknd-preset' });
  check('unknown Weeknd preset returns a friendly error', unknownPreset.data.ok === false && typeof unknownPreset.data.error === 'string', unknownPreset.data.error);

  const starter = await callTool('play_song_starter', { starter: 'starboy', play: true });
  check('play_song_starter loads the Starboy starter and starts jamming', starter.data.ok === true && starter.data.starter?.id === 'starter-starboy' && starter.data.starter?.presetId === 'starboy' && starter.data.playing === true, `${starter.data.starter?.title} · ${starter.data.starter?.chords?.join(' ')}`);
  await page.waitForTimeout(800);
  const jamState = await callTool('get_state');
  check('get_state shows the Weeknd jam running', jamState.data.tab === 'xo' && jamState.data.weeknd?.jamming === true && jamState.data.weeknd?.starterId === 'starter-starboy', `step ${jamState.data.weeknd?.jamStep}`);

  const stopXo = await callTool('control_transport', { action: 'stop' });
  await page.waitForTimeout(250);
  const stoppedState = await callTool('get_state');
  check('control_transport stops the Weeknd jam', stopXo.data.ok === true && stoppedState.data.weeknd?.jamming === false);

  const tears = await callTool('play_song_starter', { starter: 'save-your-tears', play: false });
  check('play_song_starter with play=false loads without playing', tears.data.ok === true && tears.data.starter?.id === 'starter-tears' && tears.data.playing === false);

  // Studio transport still works.
  const tab = await callTool('open_tab', { tab: 'studio' });
  check('open_tab switches back to studio', tab.data.ok === true && tab.data.tab === 'studio', tab.data.tab);
  await page.waitForTimeout(300);
  const transport = await callTool('control_transport', { action: 'play' });
  await page.waitForTimeout(500);
  const stop = await callTool('control_transport', { action: 'stop' });
  check('control_transport starts and stops Studio', transport.data.ok === true && stop.data.ok === true, JSON.stringify(stop.data));

  const unknown = await rpc('tools/call', { name: 'launch_rocket', arguments: {} });
  check('unknown tools return a JSON-RPC error', unknown.json?.error?.code === -32602, JSON.stringify(unknown.json?.error?.code));

  await callTool('open_tab', { tab: 'xo' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(root, 'shots', 'qa', '15-mcp-connected.png') });
  check('no browser errors during MCP session', pageErrors.length === 0, pageErrors.join(' | '));
  await context.close();
} catch (error) {
  console.error('MCP test crashed:', error);
  results.push(false);
} finally {
  await browser.close();
  statics.close();
  mcpProc.kill();
  if (results.some((ok) => !ok)) {
    console.log('\nServer log:\n' + mcpLog.slice(0, 2000));
    process.exitCode = 1;
  }
  console.log(`\nMCP summary: ${results.filter(Boolean).length} passed, ${results.filter((ok) => !ok).length} failed`);
}
