'use strict';

/**
 * Keywave Studio desktop shell.
 *
 * The UI is a static Next.js export in app/out. This shell serves that folder
 * over a loopback HTTP server (so Next.js absolute asset paths resolve) and
 * opens it in an Electron window.
 *
 *   electron .                              → normal desktop window
 *   electron . --screenshot app/shots/x.png → draw, capture a PNG, then exit
 */

const { app, BrowserWindow } = require('electron');
const { createServer } = require('node:http');
const { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } = require('node:fs');
const { dirname, extname, join, normalize, resolve, sep } = require('node:path');
const { URL } = require('node:url');

const root = resolve(__dirname, '..');
const outDir = join(root, 'out');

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

function flagValue(name) {
  const index = process.argv.indexOf(name);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const inline = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return inline ? inline.slice(name.length + 1) : null;
}

function startStaticServer() {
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
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolveServer({ server, port: typeof address === 'object' && address ? address.port : 0 });
    });
  });
}

function wait(ms) {
  return new Promise((resolveWait) => setTimeout(resolveWait, ms));
}

async function main() {
  if (!existsSync(join(outDir, 'index.html'))) {
    throw new Error('No built site found in app/out. Run "npm run build" first.');
  }

  const screenshot = flagValue('--screenshot');
  const { server, port } = await startStaticServer();

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    show: !screenshot,
    backgroundColor: '#0b0e13',
    title: 'Keywave Studio — สตูดิโอ SMK-25 II',
    autoHideMenuBar: true,
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.removeMenu();
  await win.loadURL(`http://127.0.0.1:${port}/`);

  if (screenshot) {
    // Show the window without stealing focus so Chromium composites every layer
    // (canvas + overlays) before the frame is captured.
    win.showInactive();
    await win.webContents.executeJavaScript('document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true').catch(() => null);
    // Give fonts, canvas animation and the first transitions time to settle.
    await wait(2600);
    await win.webContents.executeJavaScript('new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))').catch(() => null);
    await wait(250);
    const image = await win.webContents.capturePage();
    const target = resolve(screenshot);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, image.toPNG());
    console.log(`Saved screenshot → ${target}`);
    server.close();
    app.quit();
    return;
  }

  win.once('ready-to-show', () => win.show());
  win.on('closed', () => server.close());
}

app.whenReady().then(main).catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  app.quit();
  process.exitCode = 1;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) void main();
});
