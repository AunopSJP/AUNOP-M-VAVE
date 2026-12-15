# Keywave Studio (ภาษาไทย · Beginner Mode)

A Thai-first, beginner-friendly music learning and production studio built around the **M-VAVE SMK-25 II** MIDI controller. It runs as a static Next.js export with a real Web Audio synthesizer, an interactive controller replica, a fully on-device AI coach, and a local Model Context Protocol (MCP) bridge.

Every label, button, tooltip, tutorial step and feedback message is written in natural Thai. Advanced controls (tempo fine-tuning, A–B looping, hardware map, MIDI log, mixing helpers) live behind a collapsible **"ตั้งค่าเพิ่มเติม (Advanced)"** drawer so the default screen stays calm for complete beginners.

---

## Quick start

```bash
cd app
npm install
npm run build        # static export → app/out
npm start            # opens the desktop window (Electron)
npm run serve        # optional: serve app/out on http://127.0.0.1:4173
npm run mcp          # optional: local MCP bridge on http://localhost:8787/mcp
```

### Screenshot mode

The desktop launcher accepts `--screenshot <file.png>`: it starts normally, lets the UI settle, writes the window picture as PNG and exits.

```bash
npx electron . --screenshot shots/now.png
# or the browser capture helper (supports ?tab= and tour flags)
node scripts/screenshot.mjs --screenshot shots/now.png --clean --tab xo
```

Browser helper flags: `--tab learn|lab|studio|xo|coach`, `--clean` / `--no-tour`, `--tour`, `--width 1440`, `--height 900`, `--port 4173`. It uses the first available Edge/Chrome/Chromium (override with `BROWSER_PATH`).

---

## The 5 rooms (top navigation)

| Tab | Thai label | What it does |
| --- | --- | --- |
| Learn | **ฝึกเล่น** | Follow glowing keys and learn songs chord by chord. |
| Sound Lab | **คลังเสียงซิน** | Browse presets and reshape them with 8 easy Thai-labelled knobs. |
| Studio | **ทำเพลง** | Build a loop from colored clips, record takes and export WAV / MP3 / MIDI. |
| The Weeknd | **🔥 โหมด The Weeknd** | XO / The Weeknd Sound Vault — dark-red & neon-purple signature-sound mode. |
| AI Coach | **ผู้ช่วย AI** | Chat with Nova (นอวา) and connect external AIs via MCP. |

### Ultra-simple Beginner Mode

- **Big green "เริ่มเล่นเลย (Start)"** action button on ฝึกเล่น and in the The Weeknd hero.
- **"ตั้งค่าเพิ่มเติม (Advanced)"** drawers hide:
  - ฝึกเล่น → tempo slowdown slider (50–100%) and A–B loop controls.
  - คลังเสียงซิน → category filter chips and the inspired-by note.
  - ทำเพลง → BPM fine-tuning, key selector, loop, Scale Lock, Auto-Quantize, drum grooves, extra FX/Vox layers.
  - ผู้ช่วย AI → the Multi-AI / MCP hub.
  - MIDI modal → hardware map, key-range calibration, absolute/relative knob mode, virtual MIDI bus tests and the live MIDI log.
- **"โหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)"** toggle sits directly above the keybed. When on, pressing a single key plays a full 5-note chord (1-3-5-7-9) in the current key context — Learn song key, Studio project key, The Weeknd starter key, or the project key elsewhere. The same switch is mirrored by "คอร์ดนิ้วเดียว" inside Studio → Advanced.

### Always-on SMK-25 II replica (bottom dock)

- **25 interactive velocity keys** (`C3–C5`), cyan target keys, green collected keys in Wait Mode, and finger numbers for the current Learn chord. In The Weeknd mode the target keys turn neon pink for the playing starter chord.
- **8 backlit pads** switch context automatically:
  - ฝึกเล่น → chord triggers for the song's 8 bars
  - คลังเสียงซิน / ผู้ช่วย AI → eight audition chords (`Cmaj7`, `Am7`, `Fmaj7`, …)
  - ทำเพลง → drum kit (กระเดื่อง, สแนร์, แคลป, ฉาบปิด, ฉาบเปิด, ขอบกลอง, ทอม, แครช)
  - 🔥 โหมด The Weeknd → กระเดื่อง, **สแนร์ 80s (LinnDrum)**, ฉาบปิด, แคลป 80s, **แผ่นเสียงแตก (Vinyl Crackle)**, **เสียงไต่ระดับ (Dark Riser)**, **เสียงร้องช็อป (Vocal Chop)**, **ซินธ์กระแทก (XO Synth Stab)** — all synthesised in real time.
- **8 draggable encoders**:
  - Normal rooms → 8 Easy-Tweak macros (ความอุ่น, ความสว่าง, ความก้อง, วินเทจ, กระแทก, ประกาย, ความดัง, ความดุ).
  - The Weeknd mode → the 8 Thai XO knobs below.
- **พิทช์ / ม็อด touch strips**, **OCT − / OCT +**, clickable range display, and a pulsing OCT cue when a song needs another octave.
- **MIDI status** in the header and dock; click either to open the connection panel.

---

## 1. ฝึกเล่น (Learn & Play)

- Six built-in Thai song templates with original chord loops and Thai tips: ฝนเที่ยงคืน, ขอบฟ้านีออน, กาแฟวันอาทิตย์, เครื่องบินกระดาษ, ชั่วโมงทอง, แสงอาทิตย์อัสดง.
- **Song importer & generator**: import `.mid` / `.midi` files (built-in Standard MIDI File parser), or type a Thai/English idea, chord symbols like `Am F C G`, or a YouTube link into **AI / ลิงก์** to sketch an 8-chord Thai lesson on-device (links are treated as text prompts; no audio is downloaded).
- **Synthesia-style falling-note canvas** (Thai labels "ตอนนี้ ·", "เส้นกดคีย์"), chord teaching card with Thai finger names (นิ้วโป้ง … นิ้วก้อย), chord progressions strip (ลำดับคอร์ด) and Auto-Fit to 25 keys ("พอดี 25 คีย์").
- **Advanced drawer**: tempo 50–100% and A–B loop (ตั้งจุดเริ่ม / ตั้งจุดจบ / ล้างค่า).
- **โหมดรอให้กดถูก (Wait Mode)**: the song waits until every glowing key is pressed; wrong keys only nudge.

## 2. คลังเสียงซิน (Sound Lab)

- **11 curated presets** with Thai names plus any AI-designed presets, searchable from the library.
- **Real polyphonic Web Audio engine** (dual oscillators + sub + shimmer, per-voice envelope/vibrato, shared resonant filter, tanh drive, dual chorus, feedback delay, convolution reverb, compressor, shelves).
- **AI ออกแบบเสียง** — describe a sound in Thai or English (e.g. "ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd"); it is designed on-device, named in Thai, saved to the library and loaded.
- 8 Thai macro knobs, mirrored live with the hardware encoders.

## 3. ทำเพลง (Studio)

- Colorful **6-track loop grid** (กลอง, เบส, คอร์ด, ทำนอง, แพด, พลัค) with optional เอฟเฟกต์ and เสียงร้อง layers, 16 bars.
- Click empty bars to add clips, click a colored clip to remove that bar; click a track name to choose where your keys record.
- **Advanced drawer**: tempo (BPM ±), Thai key selector, 16-bar loop, ล็อกคีย์ (Scale Lock), คอร์ดนิ้วเดียว, จัดจังหวะอัตโนมัติ (Auto-Quantize), one-click grooves (ซินธ์เวฟ / ป็อป / ฮิปฮอป / โลไฟล์) and extra layers.
- **Recording**: arm อัดเสียง, play pads/keys, stop — the take is quantized (if enabled) and placed as "ท่อนของคุณ".
- **Export**: WAV (offline-rendered 16-bit/44.1 kHz stereo), MP3 (192 kbps via `@breezystack/lamejs`) and Standard MIDI File, all rendered locally in the browser.

## 4. 🔥 โหมด The Weeknd (XO / The Weeknd Sound Vault)

A dedicated 5th tab with a dark-red & neon-purple theme. All sounds are **original Web Audio recreations inspired by each era** — no recorded audio from any song is used.

### Era-based presets (8)

1. **After Hours / Dawn FM** — ซินธ์เวฟยุค 80s และเรโทร
   - `"Blinding Lights" Lead` — bright, punchy Juno-style 80s analog brass/synth lead.
   - `"Is There Someone Else?" Pluck/Pad` — dreamy detuned analog synth with lush chorus and tape wobble.
   - `"Take My Breath" Bass` — driving, arpeggiated dark disco bass.
   - `"Save Your Tears" Keys` — warm, sparkling 80s FM electric piano + synth pad.
2. **Starboy** — ป๊อปมืดและกลิ่นอาย Daft Punk
   - `"Starboy" Dark Piano & Sub` — moody, heavy-reverb piano layered with deep sub-bass.
   - `"I Feel It Coming" Vocoder/Talkbox Synth` — warm, funky retro-futuristic chord pad.
3. **Beauty Behind the Madness / Trilogy** — อาร์แอนด์บีมืดขรึม
   - `"The Hills" Distorted Bass` — massive, gritty sub-bass drop.
   - `"Wicked Games" Moody Pad` — dark, slow-attack ambient pad with heavy reverb.

### Auto-mapped SMK-25 II controls

- **8 pads**: กระเดื่อง (Punchy Kick), สแนร์ 80s (LinnDrum Snare with gated tail), ฉาบปิด (Closed Hat), แคลป 80s, แผ่นเสียงแตก (Vinyl Crackle), เสียงไต่ระดับ (Dark Riser), เสียงร้องช็อป (Vocal Chop), ซินธ์กระแทก (XO Synth Stab).
- **8 knobs** (also driven by physical CC 30–37):
  1. ความอุ่นยุค 80s (Analog Warmth), 2. เสียงสั่นเทปเก่า (Tape Wobble), 3. ความก้องอวกาศ (Space Reverb), 4. ความพุ่งของซิน (Synth Cutoff), 5. เสียงประสานหนา (Chorus), 6. เบสกระแทก (Sub Punch), 7. เสียงแตก (Dark Grit), 8. ความดัง (Volume).
  Each knob changes both the tone chain and the synth voicing (e.g. wobble adds slow wow + flutter pitch LFO, sub punch boosts the sub oscillator and compressor).

### Quick-play song starters (4)

ท่อนเริ่มต้นเล่นตาม with Thai key guides, chord chips and bassline guides:

| Starter | Style | Preset | Key / BPM | Chords |
| --- | --- | --- | --- | --- |
| ซินธ์เวฟกลางค่ำ | Blinding Lights | blinding-lights | Fm · 160 | `Fm Cm Eb Bb` ×2 |
| หยาดน้ำตากลางแสงนีออน | Save Your Tears | save-your-tears | Cm · 118 | `Cm Ab Eb Bb` ×2 |
| ป๊อปมืดกลางดึก | Starboy | starboy | Cm · 90 | `Cm Ab Fm G7` ×2 |
| เบสกระแทกจังหวะหนัก | The Hills | the-hills | Gm · 113 | `Gm Eb Bb F` ×2 |

Selecting a starter (or its matching preset) loads the preset and key context. The big green **เริ่มเล่นเลย (Start)** button (or "เล่นท่อนนี้เลย" on a card) plays the chord progression, eighth-note bassline, kick/snare/hat groove live through the XO engine, highlights the current bar and lights the chord's keys on the dock.

## 5. ผู้ช่วย AI (AI Coach + MCP hub)

- **นอวา (Nova)** chats in Thai and executes actions: "ทำไมเพลงนี้ฟังดูเศร้า?", "ขอไลน์เบสหน่อย", "ทำให้เสียงวินเทจขึ้น", "ตอนนี้ฉันกำลังเล่นอะไร?", "ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd", "เปิดโหมด The Weeknd เล่นสไตล์ Blinding Lights", plus English phrasings.
- **MCP hub** lives in ผู้ช่วย AI → **ตั้งค่าเพิ่มเติม (Advanced)**: connects to the local bridge with a real MCP handshake, long-polls commands and applies them to live app state. Provider cards for Claude, ChatGPT, Gemini and a local LLM.

---

## MCP bridge (server + client)

```bash
npm run mcp            # http://localhost:8787/mcp  (Streamable HTTP / JSON-RPC 2.0)
npm run mcp:stdio      # optional stdio proxy for desktop MCP clients
```

Open Keywave → **ผู้ช่วย AI** → **ตั้งค่าเพิ่มเติม (Advanced)** → **เชื่อมต่อ**. Then external AIs can call `POST /mcp`.

### Exposed tools (14)

| Tool | What it does |
| --- | --- |
| `generate_progression` | Generate 8 chords from a prompt/mood/style/key and load them into ฝึกเล่น. |
| `load_into_learn` | Load a described song, title and/or explicit chord array into Learn. |
| `tweak_synth` | Set Sound Lab macros (`warmth`, `brightness`, `space`, `retro`, `punch`, `shimmer`, `volume`, `wildness`) or send a Thai/English `request`. |
| `create_preset` | Design and load a new preset from a prompt. |
| `add_bassline` | Add a matching 16-bar bassline to ทำเพลง. |
| `set_groove` | Switch the drum kit: `synthwave`, `pop`, `hip-hop`, `lo-fi`. |
| `analyze_playing` | Inspect live held/recent MIDI notes; returns notes, chord symbol, plain name and Thai explanation. |
| `get_state` | Report tab, `oneFingerChord`, Learn song/step, Sound Lab preset/macros, Studio state and the `weeknd` snapshot (preset, knobs, starter, jamming). |
| `open_tab` | Switch tabs: `learn`, `lab`, `studio`, `xo`, `coach` (aliases such as `weeknd` map to `xo`). |
| `control_transport` | `play` / `stop` the active room (including the Weeknd starter jam). |
| `set_one_finger_chord` | Turn **โหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)** on/off. |
| `set_weeknd_preset` | Load any of the 8 Weeknd presets by id or keyword; optionally switch to the The Weeknd tab. |
| `set_weeknd_knobs` | Set the 8 Thai-labelled knobs by id/number (`warmth80`, `wobble`, `reverb`, `cutoff`, `chorus`, `subPunch`, `grit`, `volume`) or with a Thai/English `request`. |
| `play_song_starter` | Load a starter (`starter-blinding`, `starter-tears`, `starter-starboy`, `starter-hills`) and start/stop its chord + bassline jam. |

Try it with curl (keep the app tab open and connected):

```bash
curl -s http://localhost:8787/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"set_weeknd_preset","arguments":{"preset":"The Hills"}}}'

curl -s http://localhost:8787/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"set_weeknd_knobs","arguments":{"grit":88,"reverb":70}}}'

curl -s http://localhost:8787/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"play_song_starter","arguments":{"starter":"starboy","play":true}}}'

curl -s http://localhost:8787/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"set_one_finger_chord","arguments":{"enabled":true}}}'
```

- `GET /health` returns service status, connected clients and tool count.
- `POST /mcp` accepts single JSON-RPC messages or batches; notifications return `202`.
- Optional env: `PORT` (default `8787`), `HOST` (default `127.0.0.1`), `COMMAND_TIMEOUT_MS` (default `15000`).
- To use the stdio proxy with Claude Desktop/Cursor, run `npm run mcp` first and register `node C:/path/to/app/server/mcp-server.mjs --stdio`.

---

## SMK-25 II hardware integration

Uses the **Web MIDI API** (best in Chrome or Edge; works in Electron too). The virtual controls match the community SMK-25 II mapping:

| Control | MIDI mapping | Behaviour |
| --- | --- | --- |
| 25 keys | Channel 1 notes (auto-aligned to C3–C5) | Play notes; targets, Wait Mode, Scale Lock / 1-Finger Chord. |
| 8 pads | **Channel 10** · notes **40–43** (first row) and **48–51** (second row) | Velocity-sensitive; drums in Studio, 80s drums + vinyl + riser + vocal chop + synth stab in The Weeknd mode, chords elsewhere. |
| 8 encoders | **CC 30–37** on channel 1 | Absolute or Relative mode (in MIDI → Advanced); nudges the 8 Sound Lab macros, or the 8 Weeknd knobs while in 🔥 โหมด The Weeknd. |
| Mod strip | **CC 1** | Adds vibrato and opens the tone filter. |
| Pitch strip | Pitch Bend | Up to ±200 cents; springs back on release. |
| OCT −/+ | Physical buttons | The app follows the resulting note range; on-screen OCT buttons shift the virtual keyboard. |

- Device names containing `SMK-25`, `SMK25`, `M-VAVE` or `Sinco` are auto-detected. Other MIDI keyboards work too.
- If lights sit an octave off, open MIDI settings → ตั้งค่าเพิ่มเติม (Advanced) → choose `C3–C5` or `C4–C6`.
- Without hardware everything remains playable with mouse/touch; status reads **โหมดเดโม**.

---

## Project structure

```
app/
├─ package.json, next.config.mjs, tsconfig.json, postcss.config.mjs
├─ electron/main.cjs              # desktop shell + --screenshot mode
├─ scripts/
│  ├─ screenshot.mjs              # static server + browser screenshot helper
│  ├─ qa.mjs                      # headless UI checks (65)
│  └─ test-mcp.mjs                # headless MCP bridge checks (37)
├─ server/mcp-server.mjs          # zero-dependency MCP bridge (14 tools, HTTP + stdio)
└─ src/
   ├─ app/
   │  ├─ layout.tsx               # Thai metadata, Kanit + Noto Sans Thai + JetBrains Mono
   │  └─ globals.css              # theme tokens, hardware styles, Beginner Mode + XO theme
   ├─ components/
   │  ├─ studio-app.tsx, header.tsx (5 tabs), overlays.tsx (MIDI modal, toasts, Thai tour), ui.tsx (incl. AdvancedSection), icons.tsx
   │  ├─ controller-dock.tsx      # SMK-25 II replica + 1-Finger Chord toggle + XO knobs/pads
   │  ├─ learn/ learn-view.tsx, falling-notes.tsx
   │  ├─ lab/ sound-lab-view.tsx, sound-visualizer.tsx
   │  ├─ studio/ studio-view.tsx
   │  ├─ xo/ xo-view.tsx          # 🔥 โหมด The Weeknd
   │  └─ coach/ coach-view.tsx, mcp-hub.tsx
   └─ lib/
      ├─ store.tsx                # state, MIDI parsing, XO jam scheduler, Thai coach intents, MCP client, executor
      ├─ weeknd.ts                # eras, 8 presets, 8 knobs, 8 pads, 4 starters, key guides
      ├─ audio-engine.ts          # Web Audio synth + drums + XO voicing & XO pad synthesis
      ├─ music.ts, songs.ts, presets.ts, grooves.ts, project.ts
      ├─ studio-audio.ts, midi-file.ts, export.ts, mcp-bridge.ts, types.ts, utils.ts
```

- **Framework**: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/postcss`), `next/font/google`.
- **Static export**: `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true`; no API routes or dynamic server routes. Everything runs locally in the browser/desktop window.

---

## Honest notes and limitations

- **Audio**: all presets, pads and Weeknd recreations are synthesised live with Web Audio — original sound designs, not samples of the named songs; lyrics/melodies of the real recordings are not reproduced.
- **Built-in AI**: song sketch, sound design and Nova are deterministic on-device heuristics (no model download, no API key). External LLMs connect via the MCP bridge.
- **Verification**: `node scripts/qa.mjs` (65 UI/audio/export checks) and `node scripts/test-mcp.mjs` (37 MCP bridge checks) pass after `npm run build`. I could not test on a physical SMK-25 II or judge the audio by ear.
- **Persistence**: only the guided-tour flag lives in `localStorage`; custom presets, Studio edits and recordings last for the current session unless exported.
- **Mobile**: below 1024px the layout becomes a scrollable page with a fixed dock; Studio grids and the keybed scroll horizontally.
