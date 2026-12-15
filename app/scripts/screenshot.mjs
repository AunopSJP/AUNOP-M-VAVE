#!/usr/bin/env node
/**
 * Keywave Studio launcher + screenshot mode.
 *
 *   node scripts/screenshot.mjs                 → serves app/out (default port 4173)
 *   node scripts/screenshot.mjs --screenshot shots/now.png
 *                                               → starts normally, waits ~120 frames,
 *                                                 saves a PNG, and exits.
 *
 * Optional flags: --tab learn|lab|studio|coach, --tour (force tour on), --clean (no tour),
 *                 --width 1440, --height 900, --port 4174
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');
const outDir = join(projectRoot, 'out');

function parseArgs(argv) {
  const args = { screenshot: null, tab: null, tour: null, width: 1440, height: 900, port: null };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--screenshot' || token === '-s') {
      args.screenshot = argv[i + 1] ? resolve(process.cwd(), argv[i + 1]) : null;
      i += 1;
    } else if (token.startsWith('--screenshot=')) {
      args.screenshot = resolve(process.cwd(), token.slice('--screenshot='.length));
    } else if (token === '--tab') {
      args.tab = argv[i + 1] ?? null;
      i += 1;
    } else if (token.startsWith('--tab=')) {
      args.tab = token.slice('--tab='.length);
    } else if (token === '--tour') {
      args.tour = 'on';
    } else if (token === '--clean' || token === '--no-tour') {
      args.tour = 'off';
    } else if (token === '--width') {
      args.width = Number(argv[i + 1]) || 1440;
      i += 1;
    } else if (token === '--height') {
      args.height = Number(argv[i + 1]) || 900;
      i += 1;
    } else if (token === '--port') {
      args.port = Number(argv[i + 1]) || 4173;
      i += 1;
    } else if (token === '--help' || token === '-h') {
      console.log('Usage: node scripts/screenshot.mjs [--screenshot <file.png>] [--tab learn|lab|studio|xo|coach] [--clean] [--tour] [--width 1440] [--height 900] [--port 4173]');
      process.exit(0);
    }
  }
  return args;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function startStaticServer(port) {
  return new Promise((resolveServer, reject) => {
    const server = createServer((req, res) => {
      try {
        const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
        let pathname = decodeURIComponent(requestUrl.pathname);
        if (pathname.endsWith('/')) pathname += 'index.html';
        const safePath = normalize(pathname).replace(/^([/\\])+/, '');
        let filePath = join(outDir, safePath);
        if (!filePath.startsWith(outDir + sep) && filePath !== outDir) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
          const withIndex = join(outDir, safePath, 'index.html');
          const withHtml = join(outDir, `${safePath}.html`);
          if (existsSync(withIndex)) filePath = withIndex;
          else if (existsSync(withHtml)) filePath = withHtml;
          else {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not found');
            return;
          }
        }
        const data = readFileSync(filePath);
        res.writeHead(200, {
          'Content-Type': MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(data);
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Server error: ${error instanceof Error ? error.message : 'unknown'}`);
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      resolveServer({ server, port: typeof address === 'object' && address ? address.port : port });
    });
  });
}

function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    join(process.env.LOCALAPPDATA ?? '', 'Google\\Chrome\\Application\\chrome.exe'),
    join(process.env.LOCALAPPDATA ?? '', 'Microsoft\\Edge\\Application\\msedge.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate)) return candidate;
    } catch {
      // Keep looking.
    }
  }
  return null;
}

async function runScreenshot(args) {
  if (!existsSync(join(outDir, 'index.html'))) {
    console.error('No static build found in app/out. Run "npm run build" first.');
    process.exit(1);
  }
  const { chromium } = await import('playwright-core');
  const { server, port } = await startStaticServer(args.port ?? 0);
  const browserPath = findBrowser();
  if (!browserPath) {
    console.error('Could not find Edge, Chrome or Chromium. Set BROWSER_PATH to your browser executable.');
    server.close();
    process.exit(1);
  }
  const params = new URLSearchParams();
  if (args.tab) params.set('tab', args.tab);
  if (args.tour === 'off') params.set('tour', '0');
  if (args.tour === 'on') params.set('tour', '1');
  const query = params.toString();
  const url = `http://127.0.0.1:${port}/${query ? `?${query}` : ''}`;
  let browser = null;
  try {
    browser = await chromium.launch({
      executablePath: browserPath,
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required', '--disable-features=Translate', '--hide-scrollbars'],
    });
    const context = await browser.newContext({
      viewport: { width: args.width, height: args.height },
      deviceScaleFactor: 1,
      locale: 'en-US',
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.evaluate(() => document.fonts?.ready ?? Promise.resolve());
    // Draw about 120 animation frames so the initial transitions settle before the capture.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0;
          const tick = () => {
            frames += 1;
            if (frames >= 120) resolve();
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    await page.waitForTimeout(120);
    mkdirSync(dirname(args.screenshot), { recursive: true });
    await page.screenshot({ path: args.screenshot, type: 'png', fullPage: false });
    console.log(`Saved screenshot → ${args.screenshot}`);
    if (pageErrors.length > 0) {
      console.error(`Page errors during capture:\n${pageErrors.join('\n')}`);
    }
  } catch (error) {
    console.error(`Screenshot failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    server.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.screenshot) {
    await runScreenshot(args);
    return;
  }
  if (!existsSync(join(outDir, 'index.html'))) {
    console.error('No static build found in app/out. Run "npm run build" first.');
    process.exit(1);
  }
  const port = args.port ?? 4173;
  const { server } = await startStaticServer(port);
  console.log(`Keywave Studio is running at http://127.0.0.1:${port}/`);
  console.log('Press Ctrl+C to stop. Tip: add --screenshot shots/now.png to capture and exit.');
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
