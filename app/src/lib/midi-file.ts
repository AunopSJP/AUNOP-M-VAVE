import type { DrumInstrument, Project, Song, SongStep } from './types';
import {
  bestFitNotes,
  canonicalChordSymbol,
  defaultTipForChord,
  identifyChord,
  parseChord,
} from './music';
import { DRUM_MIDI_NOTES, getBarEvents } from './studio-audio';
import { clamp, hashString } from './utils';

interface RawNoteEvent {
  tick: number;
  note: number;
  velocity: number;
}

interface ParsedMidi {
  ticksPerBeat: number;
  bpm: number;
  trackName: string;
  notes: RawNoteEvent[];
}

function readUint32(view: DataView, offset: number): number {
  return view.getUint32(offset, false);
}

function readUint16(view: DataView, offset: number): number {
  return view.getUint16(offset, false);
}

function readVarLen(bytes: Uint8Array, start: number): { value: number; next: number } {
  let value = 0;
  let pos = start;
  for (let i = 0; i < 4; i += 1) {
    if (pos >= bytes.length) break;
    const byte = bytes[pos];
    pos += 1;
    value = (value << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) break;
  }
  return { value, next: pos };
}

function decodeText(bytes: Uint8Array, start: number, length: number): string {
  try {
    return new TextDecoder('utf-8').decode(bytes.slice(start, start + length)).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

export function parseStandardMidi(buffer: ArrayBuffer): ParsedMidi {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 14 || decodeText(bytes, 0, 4) !== 'MThd') {
    throw new Error('ไฟล์นี้ดูไม่เหมือนไฟล์ MIDI มาตรฐาน ลองเลือกไฟล์ .mid หรือ .midi อีกครั้ง');
  }
  const headerLength = readUint32(view, 4);
  const format = readUint16(view, 8);
  const trackCount = readUint16(view, 10);
  const division = readUint16(view, 12);
  const ticksPerBeat = division > 0 && (division & 0x8000) === 0 ? division : 480;

  let pos = 8 + headerLength;
  let bpm = 120;
  let tempoFound = false;
  let trackName = '';
  const notes: RawNoteEvent[] = [];

  for (let track = 0; track < trackCount && pos + 8 <= bytes.length; track += 1) {
    const chunkId = decodeText(bytes, pos, 4);
    const chunkLength = readUint32(view, pos + 4);
    const chunkStart = pos + 8;
    const chunkEnd = Math.min(bytes.length, chunkStart + chunkLength);
    pos = chunkStart + chunkLength;
    if (chunkId !== 'MTrk') continue;

    let cursor = chunkStart;
    let tick = 0;
    let runningStatus = 0;
    while (cursor < chunkEnd) {
      const delta = readVarLen(bytes, cursor);
      cursor = delta.next;
      tick += delta.value;
      if (cursor >= chunkEnd) break;
      let status = bytes[cursor];
      if (status < 0x80) {
        status = runningStatus;
      } else {
        cursor += 1;
        if (status < 0xf0) runningStatus = status;
      }
      if (status === 0xff) {
        if (cursor >= chunkEnd) break;
        const metaType = bytes[cursor];
        cursor += 1;
        const len = readVarLen(bytes, cursor);
        cursor = len.next;
        if (metaType === 0x51 && len.value >= 3 && cursor + 2 < bytes.length) {
          const micros = (bytes[cursor] << 16) | (bytes[cursor + 1] << 8) | bytes[cursor + 2];
          if (micros > 0 && (!tempoFound || track === 0)) {
            bpm = Math.round(60000000 / micros);
            tempoFound = true;
          }
        } else if (metaType === 0x03 && !trackName) {
          const text = decodeText(bytes, cursor, len.value);
          if (text && !/conductor/i.test(text)) trackName = text;
        }
        cursor += len.value;
        runningStatus = 0;
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        const len = readVarLen(bytes, cursor);
        cursor = len.next + len.value;
        runningStatus = 0;
        continue;
      }
      const type = status & 0xf0;
      const channel = status & 0x0f;
      const isShort = type === 0xc0 || type === 0xd0;
      if (cursor >= chunkEnd) break;
      const d1 = bytes[cursor];
      cursor += 1;
      let d2 = 0;
      if (!isShort) {
        if (cursor >= chunkEnd) break;
        d2 = bytes[cursor];
        cursor += 1;
      }
      if (type === 0x90 && d2 > 0 && channel !== 9) {
        notes.push({ tick, note: d1, velocity: d2 / 127 });
      }
    }
  }

  if (notes.length === 0) {
    throw new Error('ไม่พบโน้ตที่เล่นได้ในไฟล์นี้ (ไฟล์ที่มีแต่เสียงกลองยังไม่รองรับ)');
  }

  // A few malformed files put the tempo on a later track, so re-read the first
  // available tempo if nothing was found. Most files are already covered above.
  void format;
  return {
    ticksPerBeat,
    bpm: clamp(bpm || 120, 45, 190),
    trackName,
    notes,
  };
}

const IMPORT_COLORS = ['#77E8FF', '#FF8577', '#B8A1FF', '#FFC56B', '#D6FF63', '#7BF0C8'];

export function importMidiAsSong(buffer: ArrayBuffer, filename: string): Song {
  const parsed = parseStandardMidi(buffer);
  const beatsPerTick = 1 / parsed.ticksPerBeat;
  const grid = 0.25; // group notes that start on the same sixteenth-note
  const groups = new Map<number, RawNoteEvent[]>();
  for (const event of parsed.notes) {
    const beat = event.tick * beatsPerTick;
    const slot = Math.round(beat / grid) * grid;
    const list = groups.get(slot) ?? [];
    list.push(event);
    groups.set(slot, list);
  }
  const sorted = Array.from(groups.entries())
    .sort((a, b) => a[0] - b[0])
    .filter(([, events]) => events.length > 0);

  // Pick up to 16 groups. If the file is long, prefer the busiest section so
  // the learner gets interesting chords instead of a single-note intro.
  let chosen = sorted;
  if (sorted.length > 16) {
    let bestStart = 0;
    let bestScore = -1;
    const windowSize = 16;
    for (let start = 0; start <= sorted.length - windowSize; start += 2) {
      const slice = sorted.slice(start, start + windowSize);
      const score = slice.reduce((sum, [, events]) => sum + Math.min(4, events.length), 0);
      if (score > bestScore) {
        bestScore = score;
        bestStart = start;
      }
    }
    chosen = sorted.slice(bestStart, bestStart + windowSize);
  }

  let foldedCount = 0;
  const steps: SongStep[] = chosen.map(([, events]) => {
    const rawNotesAll = Array.from(new Set(events.map((event) => event.note))).sort((a, b) => a - b);
    // Keep clusters playable with one hand (at most five notes).
    const rawNotes =
      rawNotesAll.length <= 5
        ? rawNotesAll
        : rawNotesAll.slice(
            Math.max(0, Math.floor((rawNotesAll.length - 5) / 2)),
            Math.max(0, Math.floor((rawNotesAll.length - 5) / 2)) + 5,
          );
    const fitted = bestFitNotes(rawNotes);
    if (fitted.folded || fitted.shift !== 0) foldedCount += 1;
    const identified = identifyChord(rawNotes);
    const chord = canonicalChordSymbol(identified.symbol);
    const tip =
      fitted.shift !== 0 || fitted.folded
        ? `Auto-Fit moved these notes into your 25-key range. ${defaultTipForChord(chord)}`
        : defaultTipForChord(chord);
    return {
      chord,
      notes: fitted.notes,
      rawNotes,
      durationBeats: 4,
      tip,
    };
  });

  const baseName = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'เพลงที่นำเข้า';
  const title = baseName
    .split(/\s+/)
    .slice(0, 5)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  const displayTitle = parsed.trackName && parsed.trackName.length <= 38 ? parsed.trackName : title;
  const hash = hashString(`${displayTitle}-${steps.length}`);
  const firstChord = parseChord(steps[0]?.chord ?? 'Am');
  const minorish = ['minor', 'm7', 'm9', 'm6', 'dim'].includes(firstChord.quality.key);
  const maxNotes = steps.reduce((max, step) => Math.max(max, step.notes.length), 0);
  const difficulty: 1 | 2 | 3 = maxNotes >= 5 || steps.length > 12 ? 3 : maxNotes >= 4 || foldedCount > 4 ? 2 : 1;

  return {
    id: `import-${hash.toString(36)}`,
    title: displayTitle,
    subtitle: `MIDI ที่นำเข้า · ${steps.length} ขั้น`,
    vibe: 'จากไฟล์ของคุณ',
    genre: 'MIDI ที่นำเข้า',
    bpm: parsed.bpm,
    difficulty,
    keyName: `${firstChord.rootName} ${minorish ? 'minor' : 'major'}`,
    color: IMPORT_COLORS[hash % IMPORT_COLORS.length],
    description:
      foldedCount > 0
        ? `นำเข้าจาก ${filename} · มี ${foldedCount} กลุ่มโน้ตที่ระบบพอดี 25 คีย์จัดเข้าช่วงคีย์บอร์ดให้แล้ว`
        : `นำเข้าจาก ${filename} · ทุกโน้ตอยู่ในช่วง 25 คีย์ของคุณพอดี`,
    moodNote:
      'เพลงนี้มาจากไฟล์ MIDI ของคุณเอง ปิด Auto-Fit เพื่อฟังเสียงในระดับเดิม หรือเปิดไว้เพื่อให้ทุกโน้ตอยู่ใต้มือคุณเสมอ',
    steps,
    source: 'import',
  };
}

// ---------------------------------------------------------------------------
// MIDI writer (Standard MIDI File, format 1)
// ---------------------------------------------------------------------------

/** Standard MIDI variable-length quantity encoder. */
function writeVarLen(value: number): number[] {
  const safe = Math.max(0, Math.round(value));
  const bytes = [safe & 0x7f];
  let v = safe >> 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function buildTrackChunk(events: Array<{ tick: number; bytes: number[]; order: number }>): Uint8Array {
  const sorted = [...events].sort((a, b) => a.tick - b.tick || a.order - b.order);
  const body: number[] = [];
  let lastTick = 0;
  for (const event of sorted) {
    const delta = Math.max(0, Math.round(event.tick) - lastTick);
    lastTick = Math.round(event.tick);
    body.push(...writeVarLen(delta), ...event.bytes);
  }
  body.push(0x00, 0xff, 0x2f, 0x00);
  const header = [0x4d, 0x54, 0x72, 0x6b, (body.length >>> 24) & 0xff, (body.length >>> 16) & 0xff, (body.length >>> 8) & 0xff, body.length & 0xff];
  return new Uint8Array([...header, ...body]);
}

function textEvent(text: string, tick = 0): { tick: number; bytes: number[]; order: number } {
  const bytes = Array.from(new TextEncoder().encode(text.slice(0, 60)));
  return { tick, bytes: [0xff, 0x03, ...writeVarLen(bytes.length), ...bytes], order: -10 };
}

export function projectToMidiBytes(project: Project): Uint8Array {
  const ticksPerBeat = 480;
  const ticksPerStep = ticksPerBeat / 4; // sixteenth notes
  const totalBars = project.bars;
  const trackChunks: Uint8Array[] = [];

  // Conductor track.
  const micros = Math.round(60000000 / project.bpm);
  const conductorEvents: Array<{ tick: number; bytes: number[]; order: number }> = [
    textEvent(project.title || 'Keywave Studio Song'),
    { tick: 0, order: -5, bytes: [0xff, 0x51, 0x03, (micros >> 16) & 0xff, (micros >> 8) & 0xff, micros & 0xff] },
    { tick: 0, order: -4, bytes: [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08] },
  ];
  trackChunks.push(buildTrackChunk(conductorEvents));

  let melodicChannel = 0;
  for (const track of project.tracks) {
    const isDrums = track.kind === 'drums' || track.kind === 'fx';
    const channel = isDrums ? 9 : melodicChannel;
    if (!isDrums) melodicChannel = (melodicChannel + 1) % 9; // keep channel 9 for drums
    const events: Array<{ tick: number; bytes: number[]; order: number }> = [textEvent(track.name)];
    const noteOnOrder = channel === 9 ? 1 : 0;

    for (let bar = 0; bar < totalBars; bar += 1) {
      const barEvents = getBarEvents(project, bar).filter((event) => event.trackId === track.id);
      for (const event of barEvents) {
        const note = event.instrument ? DRUM_MIDI_NOTES[event.instrument] : event.note;
        if (typeof note !== 'number') continue;
        const startTick = (bar * 16 + event.startSteps) * ticksPerStep;
        const durationTicks = Math.max(ticksPerStep * 0.5, event.lengthSteps * ticksPerStep * 0.94);
        const velocity = Math.max(1, Math.min(127, Math.round(event.velocity * 127)));
        events.push({ tick: startTick, order: noteOnOrder, bytes: [0x90 | channel, note, velocity] });
        events.push({ tick: startTick + durationTicks, order: -1, bytes: [0x80 | channel, note, 0] });
      }
    }
    if (events.length > 1) trackChunks.push(buildTrackChunk(events));
  }

  const trackCount = trackChunks.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x01, // format 1
    (trackCount >> 8) & 0xff, trackCount & 0xff,
    (ticksPerBeat >> 8) & 0xff, ticksPerBeat & 0xff,
  ];
  const totalLength = 14 + trackChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Uint8Array(totalLength);
  output.set(header, 0);
  let offset = 14;
  for (const chunk of trackChunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

export type { DrumInstrument };
