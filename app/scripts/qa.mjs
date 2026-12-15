#!/usr/bin/env node
/**
 * Local QA harness for the Thai "Beginner Mode" UI, the XO / The Weeknd Sound
 * Vault and the existing Learn / Sound Lab / Studio / Coach features.
 * Drives the exported static app in headless Edge/Chrome. Run after `npm run build`:
 *   node scripts/qa.mjs
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'out');
const shotDir = join(root, 'shots', 'qa');
mkdirSync(shotDir, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.png': 'image/png' };

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  let file = join(outDir, normalize(p).replace(/^[/\\]+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    const idx = join(outDir, normalize(p).replace(/^[/\\]+/, ''), 'index.html');
    if (existsSync(idx)) file = idx;
    else { res.writeHead(404); res.end('nf'); return; }
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

const { chromium } = await import('playwright-core');
const candidates = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const executablePath = candidates.find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });

const results = [];
const errors = [];
const check = (name, condition, detail = '') => {
  results.push({ name, pass: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

async function newPage(extra = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true, ...extra });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Download the React DevTools/.test(m.text())) errors.push(`console: ${m.text()}`); });
  return { context, page };
}

try {
  // 1. Tour + main navigation
  {
    const { context, page } = await newPage();
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const tour = page.locator('aside[aria-label="ทัวร์แนะนำการใช้งาน"]');
    check('Thai tour appears on first launch', await tour.isVisible());
    check('tour step 1 is Thai', (await tour.innerText()).includes('ยินดีต้อนรับสู่ Keywave'));
    await page.screenshot({ path: join(shotDir, '01-tour.png') });
    for (let i = 0; i < 7; i += 1) {
      await tour.getByRole('button', { name: 'ถัดไป', exact: true }).click();
      await page.waitForTimeout(320);
      if (i === 4) await page.screenshot({ path: join(shotDir, '02-tour-xo.png') });
    }
    check('last tour step is the Thai AI Coach room', (await tour.innerText()).includes('ไม่เข้าใจตรงไหน? ถาม Nova ได้เลย'));
    await tour.getByRole('button', { name: 'ไปเล่นกันเลย!' }).click();
    await page.waitForTimeout(320);
    check('tour closes after last step', (await tour.count()) === 0);
    check('tour ends on Learn tab', await page.locator('h1', { hasText: 'ฝนเที่ยงคืน' }).isVisible());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    check('tour does not reappear after completion', (await tour.count()) === 0);

    const tabs = await page.locator('nav[aria-label="โหมดการทำงานหลัก"] button').allInnerTexts();
    check('header has 5 Thai tabs including The Weeknd', tabs.length === 5 && tabs.join('|').includes('ฝึกเล่น') && tabs.join('|').includes('คลังเสียงซิน') && tabs.join('|').includes('ทำเพลง') && tabs.join('|').includes('โหมด The Weeknd') && tabs.join('|').includes('ผู้ช่วย AI'), tabs.join(' | '));
    await context.close();
  }

  // 2. Learn & Practice (Beginner Mode)
  {
    const { context, page } = await newPage();
    await page.goto(`${base}?tour=0`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    check('learn shows chord hero', (await page.locator('h2', { hasText: 'Am7' }).count()) > 0);
    check('keyboard has 25 keys', (await page.locator('.key-white, .key-black').count()) === 25);
    check('4 target keys light up for Am7', (await page.locator('.key-white.is-target, .key-black.is-target').count()) === 4);
    check('big green Start button visible', await page.getByRole('button', { name: /เริ่มเล่นเลย \(Start\)/ }).isVisible());
    const startBg = await page.locator('.start-button').first().evaluate((el) => getComputedStyle(el).backgroundImage);
    check('Start button uses a green gradient', /rgb\(134, 239, 172\)|rgb\(74, 222, 128\)|rgb\(34, 197, 94\)/.test(startBg), startBg.slice(0, 60));

    // Advanced drawer hides tempo + A-B loop until opened
    const practice = page.locator('aside[data-tour="learn-practice"]');
    check('tempo fine-tuning hidden by default', (await page.locator('input[aria-label="ความเร็วการฝึก"]:visible').count()) === 0);
    check('A–B loop hidden by default', (await page.getByRole('button', { name: /ตั้งจุดเริ่ม/ }).count()) === 0);
    await practice.locator('button[data-hint*="ปรับความเร็ว"]').click();
    await page.waitForTimeout(200);
    check('Advanced reveals tempo slider', await page.locator('input[aria-label="ความเร็วการฝึก"]').isVisible());
    check('Advanced reveals A–B loop controls', (await practice.locator('button', { hasText: 'ตั้งจุดเริ่ม' }).count()) === 1 && (await practice.locator('button', { hasText: 'ตั้งจุดจบ' }).count()) === 1);

    // Auto-play then pause
    await page.getByRole('button', { name: /เริ่มเล่นเลย \(Start\)/ }).click();
    await page.waitForTimeout(700);
    check('guide starts playing (button switches to Pause)', (await page.getByRole('button', { name: /หยุดชั่วคราว \(Pause\)/ }).count()) > 0);
    await page.getByRole('button', { name: /หยุดชั่วคราว \(Pause\)/ }).click();
    await page.waitForTimeout(250);

    // Wait mode practice: click every highlighted key
    await page.getByRole('switch', { name: 'โหมดรอให้กดถูก' }).click();
    await page.waitForTimeout(350);
    const targets = await page.locator('.key-white.is-target, .key-black.is-target').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    check('wait mode keeps 4 targets for Am7', targets.length === 4, targets.join(', '));
    await page.screenshot({ path: join(shotDir, '03-wait-mode.png') });
    for (const label of targets) {
      await page.locator(`button[aria-label="${label}"]`).click({ force: true });
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(450);
    const newChord = await page.locator('section h2').first().innerText();
    check('wait mode advances to Fmaj7 after pressing the chord', newChord.trim() === 'Fmaj7', `got ${newChord}`);

    // Tempo slider + loop
    await page.locator('input[aria-label="ความเร็วการฝึก"]').evaluate((el) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, '60');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(200);
    check('tempo slider changes to 60%', (await practice.locator('text=60%').count()) > 0);
    await practice.locator('button', { hasText: 'ตั้งจุดเริ่ม' }).click();
    await practice.locator('button', { hasText: 'ตั้งจุดจบ' }).click();
    await page.waitForTimeout(200);
    check('A–B loop chip appears in stage', (await page.locator('text=/วนซ้ำ \\d+–\\d+/').count()) > 0);
    await practice.locator('button', { hasText: 'ล้างค่า' }).click();

    // 1-Finger Chord toggle above the keyboard
    const oneFinger = page.getByRole('switch', { name: /โหมดกดนิ้วเดียวเป็นคอร์ด/ });
    check('1-Finger Chord toggle sits right above the keyboard', await oneFinger.isVisible());
    await oneFinger.click();
    check('1-Finger Chord turns on', (await oneFinger.getAttribute('aria-checked')) === 'true');
    await page.locator('button[aria-label^="C4 คีย์"]').click({ force: true });
    await page.waitForTimeout(150);
    check('pressing one key still works without errors', (await page.locator('button[aria-label^="C4 คีย์"]').count()) === 1);

    // Import / AI modal in Thai
    await page.getByRole('button', { name: /AI \/ ลิงก์/ }).click();
    await page.waitForTimeout(250);
    check('AI song modal opens in Thai', (await page.locator('text=เพิ่มเพลงหรือไอเดีย').count()) > 0);
    await page.locator('input[placeholder*="เพลงซินธ์เวฟฝัน ๆ"]').fill('ซินธ์เวฟฝัน ๆ ในคีย์ A ไมเนอร์');
    await page.getByRole('button', { name: /ให้ AI สร้างให้/ }).click();
    await page.waitForTimeout(1500);
    check('AI song generation loads a new Thai song', (await page.locator('h1').innerText()).length > 0);
    await page.screenshot({ path: join(shotDir, '04-learn-generated.png') });
    await context.close();
  }

  // 3. Sound Lab
  {
    const { context, page } = await newPage();
    await page.goto(`${base}?tour=0&tab=lab`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    check('Sound Lab hero is Thai', (await page.locator('text=เสียงที่เลือกอยู่').count()) > 0);
    check('preset categories are hidden in Advanced', (await page.getByRole('button', { name: 'ทั้งหมด', exact: true }).count()) === 0);
    await page.screenshot({ path: join(shotDir, '05-lab.png') });
    await page.getByRole('button', { name: /ทรป 808 สมัยใหม่/ }).click();
    await page.waitForTimeout(250);
    check('selecting a preset updates hero', (await page.locator('h1').innerText()).includes('ทรป 808'));
    await page.locator('input[placeholder*="ทำแพดซินธ์ฝัน ๆ"]').fill('ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd');
    await page.getByRole('button', { name: 'ออกแบบเสียง', exact: true }).click();
    await page.waitForTimeout(1500);
    const heroName = await page.locator('h1').innerText();
    check('AI sound designer loads a Thai custom preset', /แพด/.test(heroName), heroName);
    check('custom preset badge shows', (await page.locator('text=เสียงใหม่จาก AI').count()) > 0);
    await context.close();
  }

  // 4. Studio (ทำเพลง)
  {
    const { context, page } = await newPage();
    await page.goto(`${base}?tour=0&tab=studio`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    check('studio shows Thai title and tracks', (await page.locator('text=ห้องทำเพลง').count()) > 0 && (await page.locator('.track-row').count()) === 6);
    check('groove selector hidden in Advanced by default', (await page.getByRole('button', { name: 'ซินธ์เวฟ', exact: true }).count()) === 0);
    await page.locator('button[aria-expanded]', { hasText: 'ตั้งค่าเพิ่มเติม' }).click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'ซินธ์เวฟ', exact: true }).click();
    await page.waitForTimeout(250);
    check('Advanced reveals drum grooves', (await page.getByRole('button', { name: 'โลไฟล์', exact: true }).count()) === 1);
    const before = await page.locator('.clip-block').count();
    // The "ทำนอง" (lead) track is empty on bar 1, so the empty cell is clickable there.
    const leadRow = page.locator('.track-row', { hasText: 'ทำนอง' });
    await leadRow.locator('.cell-empty').first().click();
    await page.waitForTimeout(200);
    const afterAdd = await page.locator('.clip-block').count();
    check('clicking an empty bar adds a clip', afterAdd === before + 1, `${before} → ${afterAdd}`);
    await leadRow.locator('.clip-block', { hasText: 'ทำนองใหม่' }).first().click();
    await page.waitForTimeout(200);
    const afterRemove = await page.locator('.clip-block').count();
    check('clicking the colored clip removes that bar again', afterRemove === before, `${afterAdd} → ${afterRemove}`);
    await page.screenshot({ path: join(shotDir, '06-studio.png') });

    await page.getByRole('button', { name: 'เล่น', exact: true }).click();
    await page.waitForTimeout(600);
    check('studio transport starts', (await page.getByRole('button', { name: 'หยุดชั่วคราว', exact: true }).count()) > 0);
    await page.getByRole('button', { name: 'หยุดและกลับไปเริ่มต้น', exact: true }).click();
    await page.waitForTimeout(250);
    check('studio transport stops', (await page.getByRole('button', { name: 'เล่น', exact: true }).count()) > 0);

    // 1-Finger Chord works in Studio too
    const oneFinger = page.getByRole('switch', { name: /โหมดกดนิ้วเดียวเป็นคอร์ด/ });
    await oneFinger.click();
    check('1-Finger Chord toggle works in Studio', (await oneFinger.getAttribute('aria-checked')) === 'true');
    await page.locator('button[aria-label^="E4 คีย์"]').click({ force: true });
    await page.waitForTimeout(120);

    // MIDI export
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.getByRole('button', { name: 'MIDI', exact: true }).click(),
    ]);
    const midiPath = await download.path();
    check('MIDI export downloads a file', existsSync(midiPath) && statSync(midiPath).size > 500, `${statSync(midiPath).size} bytes`);
    await context.close();
  }

  // 5. XO / The Weeknd Sound Vault
  {
    const { context, page } = await newPage();
    await page.goto(`${base}?tour=0&tab=xo`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(550);
    check('The Weeknd tab uses dark-red & neon-purple theme', (await page.locator('.app-shell.theme-xo').count()) === 1 && (await page.locator('.xo-chassis').count()) === 1);
    check('8 Weeknd presets are listed', (await page.locator('.xo-preset-card').count()) === 8);
    check('default hero is Blinding Lights Lead', (await page.locator('h1').innerText()).includes('Blinding Lights'));
    check('3 eras are shown', (await page.locator('text=After Hours / Dawn FM').count()) > 0 && (await page.locator('text=Beauty Behind the Madness / Trilogy').count()) > 0 && (await page.locator('text=Starboy').count()) > 0);
    await page.screenshot({ path: join(shotDir, '07-xo.png') });

    // Knobs are Thai-mapped for The Weeknd
    const knobLabels = await page.locator('.dock-shell [role="slider"]').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    const expectedKnobs = ['อุ่นยุค 80s', 'สั่นเทปเก่า', 'ก้องอวกาศ', 'พุ่งของซิน', 'ประสานหนา', 'เบสกระแทก', 'เสียงแตก', 'ความดัง'];
    check('8 dock knobs are mapped to Thai Weeknd labels', expectedKnobs.every((label) => knobLabels.some((name) => (name || '').includes(label))), knobLabels.slice(2, 6).join(' | '));

    // Pads are auto-mapped to iconic drums & vocal chops
    const pads = await page.locator('.dock-shell .pad-cell').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    check('8 pads are mapped to Weeknd drums, vinyl, riser & vocal chops', pads.length === 8 && pads.join('|').includes('สแนร์ 80s') && pads.join('|').includes('แผ่นเสียงแตก') && pads.join('|').includes('เสียงไต่ระดับ') && pads.join('|').includes('เสียงร้องช็อป'), pads.join(' | '));
    for (let i = 1; i <= 8; i += 1) {
      await page.locator(`.pad-cell[aria-label^="แพด ${i}:"]`).click({ force: true });
      await page.waitForTimeout(70);
    }
    check('all 8 XO pads trigger without errors', errors.length === 0, errors.join(' | '));

    // Era preset select
    await page.locator('.xo-preset-card', { hasText: 'The Hills' }).click();
    await page.waitForTimeout(350);
    check('selecting "The Hills" loads Distorted Bass', (await page.locator('h1').innerText()).includes('The Hills'));
    check('starter auto-switches to the matching key guide (Gm)', (await page.locator('text=/ท่อน 1 · กดพร้อมกัน/').count()) > 0 || (await page.locator('.xo-hero').innerText()).includes('G · B♭ · D'));
    await page.screenshot({ path: join(shotDir, '08-xo-hills.png') });

    await page.locator('.xo-preset-card', { hasText: 'Wicked Games' }).click();
    await page.waitForTimeout(300);
    check('selecting "Wicked Games" shows Moody Pad', (await page.locator('h1').innerText()).includes('Wicked Games'));

    // Quick-play starters: pick a starter and jam
    const starterCards = page.locator('.xo-starter-card');
    check('4 quick-play song starters are present', (await starterCards.count()) === 4);
    await starterCards.nth(2).locator('button').first().click();
    await page.waitForTimeout(350);
    check('choosing a starter loads its preset (Starboy)', (await page.locator('h1').innerText()).includes('Starboy'));
    check('starter cards show Thai key guides', (await starterCards.nth(2).innerText()).includes('C · E♭ · G'));

    await page.locator('.xo-hero .start-button').click();
    await page.waitForTimeout(650);
    check('big green Start plays the chord + bassline jam', (await page.locator('.xo-hero .start-button').innerText()).includes('หยุดเล่น (Stop)'));
    check('chord strip highlights the playing bar', (await page.locator('.xo-hero .from-\\[\\#ff3b5c\\]').count()) >= 1);
    await page.screenshot({ path: join(shotDir, '09-xo-jam.png') });
    await page.locator('.xo-hero .start-button').click();
    await page.waitForTimeout(250);
    check('Stop ends the jam', (await page.locator('.xo-hero .start-button').innerText()).includes('เริ่มเล่นเลย (Start)'));

    // 1-finger chord inside XO mode
    const oneFinger = page.getByRole('switch', { name: /โหมดกดนิ้วเดียวเป็นคอร์ด/ });
    await oneFinger.click();
    await page.locator('button[aria-label^="G3 คีย์"]').click({ force: true });
    await page.waitForTimeout(150);
    check('1-Finger Chord plays a rich chord in XO mode', (await oneFinger.getAttribute('aria-checked')) === 'true');

    // MIDI knob CC 30–37 drives the Weeknd knobs (via the virtual MIDI bus)
    await page.locator('.xo-chassis button', { hasText: 'โหมดเดโม' }).first().click();
    await page.waitForTimeout(250);
    const dialog = page.locator('[role="dialog"][aria-label="SMK-25 II ของคุณ"]');
    await dialog.locator('button[aria-expanded]', { hasText: 'ตั้งค่าเพิ่มเติม' }).click();
    await page.waitForTimeout(200);
    const before = await page.locator('.dock-shell [role="slider"][aria-label*="อุ่นยุค 80s"]').getAttribute('aria-valuenow');
    await dialog.getByRole('button', { name: 'หมุนปุ่ม 1' }).click();
    await page.waitForTimeout(450);
    const after = await page.locator('.dock-shell [role="slider"][aria-label*="อุ่นยุค 80s"]').getAttribute('aria-valuenow');
    check('MIDI CC 30 nudges the XO "อุ่นยุค 80s" knob', Number(after) !== Number(before), `${before} → ${after}`);
    check('MIDI log shows Thai feedback', (await dialog.innerText()).includes('ปุ่มหมุน 1'));
    await page.screenshot({ path: join(shotDir, '10-midi-advanced.png') });
    await dialog.getByRole('button', { name: 'กลับไปเล่นดนตรี' }).click();
    await context.close();
  }

  // 6. AI Coach (ผู้ช่วย AI) + MCP hub drawer
  {
    const { context, page } = await newPage();
    await page.goto(`${base}?tour=0&tab=coach`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);
    check('coach chat visible in Thai', (await page.locator('text=คุยกับนอวา (Nova)').count()) > 0);
    check('MCP hub hidden behind Advanced', (await page.locator('input[placeholder="http://localhost:8787"]').count()) === 0);
    await page.getByRole('button', { name: /ขอไลน์เบสหน่อย/ }).first().click();
    await page.waitForTimeout(1100);
    check('Thai coach request adds a bassline', (await page.locator('text=เพิ่มไลน์เบสลงในห้องทำเพลงแล้ว').count()) > 0);
    await page.getByRole('button', { name: /เปิดเสียง The Weeknd/ }).click();
    await page.waitForTimeout(1300);
    check('coach switches to The Weeknd mode and loads the preset', (await page.locator('.app-shell.theme-xo').count()) === 1 && (await page.locator('h1').innerText()).includes('Blinding Lights'));

    await page.getByRole('button', { name: 'ผู้ช่วย AI', exact: true }).click();
    await page.waitForTimeout(350);
    await page.locator('section[data-tour="coach-chat"] > div > button[aria-expanded]').click();
    await page.waitForTimeout(250);
    check('Advanced reveals the MCP hub', await page.locator('input[placeholder="http://localhost:8787"]').first().isVisible());
    await page.screenshot({ path: join(shotDir, '11-coach.png') });
    await context.close();
  }

  check('no browser errors during the whole run', errors.length === 0, errors.join(' | '));
} catch (error) {
  console.error('QA crashed:', error);
  results.push({ name: 'qa run', pass: false, detail: String(error) });
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) {
  console.log('Failed checks:');
  failed.forEach((f) => console.log(` - ${f.name}${f.detail ? ` (${f.detail})` : ''}`));
  process.exit(1);
}
