import type { McpToolInfo } from './types';

export function normalizeEndpoint(input: string): string {
  let trimmed = input.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) trimmed = `http://${trimmed || 'localhost:8787'}`;
  if (/\/mcp$/i.test(trimmed)) trimmed = trimmed.slice(0, -4);
  return trimmed;
}

function parseRpcBody(text: string, contentType: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (contentType.includes('text/event-stream') || trimmed.startsWith('event:') || trimmed.startsWith('data:')) {
    const dataLines = trimmed
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    for (let i = dataLines.length - 1; i >= 0; i -= 1) {
      try {
        return JSON.parse(dataLines[i]);
      } catch {
        // Keep looking through earlier SSE events.
      }
    }
    return null;
  }
  return JSON.parse(trimmed);
}

export async function mcpRpc(
  baseUrl: string,
  method: string,
  params: Record<string, unknown> | undefined,
  id: number | string | null,
  signal?: AbortSignal,
): Promise<unknown> {
  const base = normalizeEndpoint(baseUrl);
  const payload = id === null ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id, method, params: params ?? {} };
  const response = await fetch(`${base}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok && response.status !== 202) {
    throw new Error(`MCP server replied ${response.status}`);
  }
  const text = await response.text();
  const parsed = parseRpcBody(text, response.headers.get('content-type') ?? '');
  if (parsed && typeof parsed === 'object' && 'error' in parsed) {
    const error = (parsed as { error: { message?: string } }).error;
    throw new Error(error?.message ?? 'MCP server returned an error.');
  }
  if (parsed && typeof parsed === 'object' && 'result' in parsed) {
    return (parsed as { result: unknown }).result;
  }
  return parsed;
}

export interface McpConnectionResult {
  serverName: string;
  protocolVersion: string;
  tools: McpToolInfo[];
}

export async function mcpConnect(baseUrl: string): Promise<McpConnectionResult> {
  const base = normalizeEndpoint(baseUrl);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const init = (await mcpRpc(
      base,
      'initialize',
      {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'keywave-studio-web', version: '1.0.0' },
      },
      1,
      controller.signal,
    )) as { serverInfo?: { name?: string }; protocolVersion?: string } | null;
    await mcpRpc(base, 'notifications/initialized', {}, null, controller.signal).catch(() => null);
    const list = (await mcpRpc(base, 'tools/list', {}, 2, controller.signal)) as { tools?: McpToolInfo[] } | null;
    return {
      serverName: init?.serverInfo?.name ?? 'keywave-mcp',
      protocolVersion: init?.protocolVersion ?? '2025-03-26',
      tools: Array.isArray(list?.tools) ? list.tools : [],
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface BridgeCommand {
  id: string;
  tool: string;
  args: Record<string, unknown>;
}

export async function pollBridgeCommand(
  baseUrl: string,
  clientId: string,
  signal: AbortSignal,
): Promise<BridgeCommand | null> {
  const base = normalizeEndpoint(baseUrl);
  const response = await fetch(
    `${base}/api/commands?client=${encodeURIComponent(clientId)}&wait=15000`,
    { method: 'GET', signal, cache: 'no-store' },
  );
  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`Command poll failed (${response.status})`);
  const text = await response.text();
  if (!text) return null;
  const data = JSON.parse(text) as { command?: BridgeCommand | null };
  return data.command ?? null;
}

export async function postBridgeResult(
  baseUrl: string,
  id: string,
  result: unknown,
  error?: string,
): Promise<void> {
  const base = normalizeEndpoint(baseUrl);
  await fetch(`${base}/api/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, result, error }),
  });
}

export async function bridgeHealth(baseUrl: string): Promise<boolean> {
  try {
    const base = normalizeEndpoint(baseUrl);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    const response = await fetch(`${base}/health`, { signal: controller.signal, cache: 'no-store' });
    window.clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}
