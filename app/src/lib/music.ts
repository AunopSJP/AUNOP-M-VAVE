import type { SongStep, StepLayout } from './types';

export const BASE_LOW = 48; // C3
export const BASE_HIGH = 72; // C5
export const KEY_COUNT = 25;

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const WHITE_KEY_NOTES = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
export const WHITE_KEY_INDEX: Record<number, number> = WHITE_KEY_NOTES.reduce<Record<number, number>>(
  (acc, note, index) => {
    acc[note] = index;
    return acc;
  },
  {},
);

export const BLACK_KEYS = [
  { note: 49, afterWhite: 0 },
  { note: 51, afterWhite: 1 },
  { note: 54, afterWhite: 3 },
  { note: 56, afterWhite: 4 },
  { note: 58, afterWhite: 5 },
  { note: 61, afterWhite: 7 },
  { note: 63, afterWhite: 8 },
  { note: 66, afterWhite: 10 },
  { note: 68, afterWhite: 11 },
  { note: 70, afterWhite: 12 },
];

export function midiToPitchClass(note: number): number {
  return ((note % 12) + 12) % 12;
}

export function noteName(note: number): string {
  return NOTE_NAMES[midiToPitchClass(note)];
}

export function noteNameWithOctave(note: number): string {
  const octave = Math.floor(note / 12) - 1;
  return `${NOTE_NAMES[midiToPitchClass(note)]}${octave}`;
}

export function isBlackKey(note: number): boolean {
  return [1, 3, 6, 8, 10].includes(midiToPitchClass(note));
}

export interface ChordQuality {
  key: string;
  suffix: string;
  plain: string;
  intervals: number[];
}

export const CHORD_QUALITIES: ChordQuality[] = [
  { key: 'major', suffix: '', plain: 'เมเจอร์', intervals: [0, 4, 7] },
  { key: 'minor', suffix: 'm', plain: 'ไมเนอร์', intervals: [0, 3, 7] },
  { key: 'maj7', suffix: 'maj7', plain: 'เมเจอร์ 7', intervals: [0, 4, 7, 11] },
  { key: 'm7', suffix: 'm7', plain: 'ไมเนอร์ 7', intervals: [0, 3, 7, 10] },
  { key: 'dom7', suffix: '7', plain: 'เซเว่น', intervals: [0, 4, 7, 10] },
  { key: 'maj9', suffix: 'maj9', plain: 'เมเจอร์ 9', intervals: [0, 4, 7, 11, 14] },
  { key: 'm9', suffix: 'm9', plain: 'ไมเนอร์ 9', intervals: [0, 3, 7, 10, 14] },
  { key: 'add9', suffix: 'add9', plain: 'แอด 9', intervals: [0, 4, 7, 14] },
  { key: 'madd9', suffix: 'madd9', plain: 'ไมเนอร์ แอด 9', intervals: [0, 3, 7, 14] },
  { key: 'sus2', suffix: 'sus2', plain: 'ซัสเพนเด็ด 2', intervals: [0, 2, 7] },
  { key: 'sus4', suffix: 'sus4', plain: 'ซัสเพนเด็ด 4', intervals: [0, 5, 7] },
  { key: '7sus4', suffix: '7sus4', plain: 'เซเว่น ซัส 4', intervals: [0, 5, 7, 10] },
  { key: 'dim', suffix: 'dim', plain: 'ดิมินิชด์', intervals: [0, 3, 6] },
  { key: 'aug', suffix: 'aug', plain: 'ออกเมนเต็ด', intervals: [0, 4, 8] },
  { key: 'six', suffix: '6', plain: 'ซิกซ์', intervals: [0, 4, 7, 9] },
  { key: 'm6', suffix: 'm6', plain: 'ไมเนอร์ 6', intervals: [0, 3, 7, 9] },
  { key: 'five', suffix: '5', plain: 'พาวเวอร์คอร์ด', intervals: [0, 7] },
];

const SUFFIX_ALIASES: Record<string, string> = {
  '': 'major',
  m: 'minor',
  min: 'minor',
  '-': 'minor',
  maj: 'major',
  M: 'major',
  maj7: 'maj7',
  '△7': 'maj7',
  m7: 'm7',
  min7: 'm7',
  '-7': 'm7',
  '7': 'dom7',
  dom7: 'dom7',
  maj9: 'maj9',
  m9: 'm9',
  min9: 'm9',
  add9: 'add9',
  madd9: 'madd9',
  sus2: 'sus2',
  sus4: 'sus4',
  sus: 'sus4',
  '7sus4': '7sus4',
  dim: 'dim',
  '°': 'dim',
  aug: 'aug',
  '+': 'aug',
  '6': 'six',
  m6: 'm6',
  '5': 'five',
};

export interface ParsedChord {
  symbol: string;
  rootPc: number;
  rootName: string;
  quality: ChordQuality;
  bassPc: number | null;
}

export function parseChord(symbol: string): ParsedChord {
  const cleaned = symbol.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  const [main, bassPart] = cleaned.split('/');
  const match = /^([A-Ga-g])([#b]?)(.*)$/.exec(main);
  if (!match) {
    return {
      symbol: cleaned || 'C',
      rootPc: 0,
      rootName: 'C',
      quality: CHORD_QUALITIES[0],
      bassPc: null,
    };
  }
  const letter = match[1].toUpperCase();
  const accidental = match[2] ?? '';
  const suffixRaw = (match[3] ?? '').trim();
  const naturalPc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] ?? 0;
  const rootPc = (naturalPc + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + 12) % 12;
  let qualityKey = SUFFIX_ALIASES[suffixRaw] ?? SUFFIX_ALIASES[suffixRaw.toLowerCase()] ?? 'major';
  if (suffixRaw === 'M7') qualityKey = 'maj7';
  if (suffixRaw === 'M9') qualityKey = 'maj9';
  const quality = CHORD_QUALITIES.find((item) => item.key === qualityKey) ?? CHORD_QUALITIES[0];
  let bassPc: number | null = null;
  if (bassPart) {
    const bassMatch = /^([A-Ga-g])([#b]?)/.exec(bassPart);
    if (bassMatch) {
      const bLetter = bassMatch[1].toUpperCase();
      const bAcc = bassMatch[2] ?? '';
      const bNatural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[bLetter] ?? 0;
      bassPc = (bNatural + (bAcc === '#' ? 1 : bAcc === 'b' ? -1 : 0) + 12) % 12;
    }
  }
  const suffix = quality.key === 'major' && suffixRaw && suffixRaw !== 'maj' ? '' : quality.suffix;
  const rootName = NOTE_NAMES[rootPc];
  return {
    symbol: `${rootName}${quality.key === 'major' ? '' : quality.suffix}${bassPart ? `/${NOTE_NAMES[bassPc ?? rootPc]}` : ''}`,
    rootPc,
    rootName,
    quality: { ...quality, suffix },
    bassPc,
  };
}

export function canonicalChordSymbol(symbol: string): string {
  const parsed = parseChord(symbol);
  const bass = parsed.bassPc !== null ? `/${NOTE_NAMES[parsed.bassPc]}` : '';
  return `${parsed.rootName}${parsed.quality.key === 'major' ? '' : parsed.quality.suffix}${bass}`;
}

export function transposeChord(symbol: string, semitones: number): string {
  const parsed = parseChord(symbol);
  const rootPc = (((parsed.rootPc + semitones) % 12) + 12) % 12;
  const bass = parsed.bassPc !== null ? `/${NOTE_NAMES[(((parsed.bassPc + semitones) % 12) + 12) % 12]}` : '';
  return `${NOTE_NAMES[rootPc]}${parsed.quality.key === 'major' ? '' : parsed.quality.suffix}${bass}`;
}

export function makeChordNotes(symbol: string, baseOctave = 3): number[] {
  const parsed = parseChord(symbol);
  const base = 12 * (baseOctave + 1) + parsed.rootPc;
  const notes = parsed.quality.intervals.map((interval) => base + interval);
  if (parsed.bassPc !== null && parsed.bassPc !== parsed.rootPc) {
    let bass = 12 * (baseOctave + 1) + parsed.bassPc;
    if (bass >= base) bass -= 12;
    notes.unshift(bass);
  }
  return notes;
}

export function chordPlainName(symbol: string): string {
  const parsed = parseChord(symbol);
  return `${parsed.rootName} ${parsed.quality.plain}`;
}

export function chordFeel(symbol: string): string {
  const parsed = parseChord(symbol);
  const key = parsed.quality.key;
  if (['minor', 'm7', 'm9', 'm6', 'madd9'].includes(key)) {
    return 'เศร้าซึ้งและอ่อนโยน — คอร์ดไมเนอร์มีโน้ตกลางต่ำลงครึ่งเสียง ทำให้รู้สึกเจ็บ ๆ หวาน ๆ';
  }
  if (['maj7', 'maj9', 'add9', 'six', 'sus2', 'sus4'].includes(key)) {
    return 'ฝัน ๆ โปร่ง ๆ และอบอุ่น — โน้ตที่เพิ่มเข้ามาทำให้เสียงเรือง ๆ แต่กดไม่ยากเลย';
  }
  if (key === 'dom7') {
    return 'กระสับกระส่ายและมีกลิ่นบลูส์นิด ๆ — มันโน้มไปข้างหน้าเหมือนอยากไปคอร์ดถัดไป';
  }
  if (key === 'dim') return 'ตึงเครียดและลึกลับ — เหมาะกับการหยุดพักดราม่า ๆ';
  if (key === 'aug') return 'ล่องลอยและชวนสงสัย — ฟังเหมือนยังไม่นิ่งสักที';
  return 'สว่างและมั่นคง — จุดพักคลาสสิกที่ฟังแล้วรู้สึกมีความสุข';
}

export function defaultTipForChord(symbol: string): string {
  const parsed = parseChord(symbol);
  if (parsed.quality.key === 'minor' || parsed.quality.key === 'm7') {
    return `ผ่อนมือให้สบาย วางนิ้วโป้งที่ ${parsed.rootName} แล้วค่อย ๆ กดคีย์ที่สว่างทีละตัวจนครบ`;
  }
  if (parsed.quality.key === 'maj7') {
    return 'กดคีย์ที่สว่างพร้อมกันแล้วค้างไว้ทั้งห้อง — ลองฟังโน้ตพิเศษที่ทำให้เสียงฝัน ๆ';
  }
  if (parsed.quality.key === 'dom7') {
    return 'ปล่อยให้คอร์ดนี้โน้มไปข้างหน้า กดค้างทั้งห้องแล้วรอฟังมันคลี่คลายเข้าสู่คอร์ดถัดไป';
  }
  return 'ข้อมือผ่อนคลาย กดคีย์ที่สว่างพร้อมกันในจังหวะเดียว แค่นั้นก็พอ';
}

export function buildSongStep(symbol: string, durationBeats = 4, tip?: string): SongStep {
  const notes = foldIntoRange(makeChordNotes(symbol, 3));
  return {
    chord: canonicalChordSymbol(symbol),
    notes,
    rawNotes: [...notes],
    durationBeats,
    tip: tip ?? defaultTipForChord(symbol),
  };
}

export function foldIntoRange(notes: number[], low = BASE_LOW, high = BASE_HIGH): number[] {
  const folded = notes.map((note) => {
    let next = note;
    while (next < low) next += 12;
    while (next > high) next -= 12;
    return next;
  });
  return Array.from(new Set(folded)).sort((a, b) => a - b);
}

/** Pick the best octave shift that fits the most notes into the 25-key range. */
export function bestFitNotes(
  notes: number[],
  low = BASE_LOW,
  high = BASE_HIGH,
): { notes: number[]; shift: number; folded: boolean } {
  if (notes.length === 0) return { notes: [], shift: 0, folded: false };
  let bestShift = 0;
  let bestInside = -1;
  let bestDistance = Number.MAX_SAFE_INTEGER;
  for (let shift = -4; shift <= 4; shift += 1) {
    const shifted = notes.map((note) => note + shift * 12);
    const inside = shifted.filter((note) => note >= low && note <= high).length;
    if (inside > bestInside || (inside === bestInside && Math.abs(shift) < bestDistance)) {
      bestInside = inside;
      bestShift = shift;
      bestDistance = Math.abs(shift);
    }
  }
  const shifted = notes.map((note) => note + bestShift * 12);
  const fitted = foldIntoRange(shifted, low, high);
  const folded = shifted.some((note) => note < low || note > high) || fitted.length < new Set(notes).size;
  return { notes: fitted, shift: bestShift, folded };
}

export function getOctaveWindow(octaveOffset: number): { low: number; high: number } {
  const low = BASE_LOW + octaveOffset * 12;
  return { low, high: low + 24 };
}

/**
 * Works out which keys to light on the virtual SMK-25 II and whether the
 * player should press its OCT− / OCT+ buttons first.
 */
export function getStepLayout(step: SongStep, autoFit: boolean, octaveOffset: number): StepLayout {
  const windowLow = BASE_LOW + octaveOffset * 12;
  const windowHigh = windowLow + 24;
  const actualNotes = autoFit ? step.notes : step.rawNotes;
  const directVirtual = actualNotes
    .map((note) => note - octaveOffset * 12)
    .filter((note) => note >= BASE_LOW && note <= BASE_HIGH);
  const directVirtualSet = Array.from(new Set(directVirtual)).sort((a, b) => a - b);

  if (autoFit) {
    const offKeyboard = directVirtualSet.length < new Set(actualNotes).size;
    let cue: StepLayout['cue'] = null;
    if (offKeyboard && octaveOffset !== 0) {
      cue = { direction: octaveOffset > 0 ? 'down' : 'up', count: Math.abs(octaveOffset) };
    }
    return {
      actualNotes,
      virtualNotes: directVirtualSet,
      cue,
      folded: step.notes.join('-') !== foldIntoRange(step.rawNotes).join('-'),
      offKeyboard,
    };
  }

  const fitsSome = actualNotes.some((note) => note >= windowLow && note <= windowHigh);
  let cue: StepLayout['cue'] = null;
  if (!fitsSome) {
    const median = [...actualNotes].sort((a, b) => a - b)[Math.floor(actualNotes.length / 2)] ?? 60;
    const needed = Math.max(-3, Math.min(3, Math.round((median - 60) / 12)));
    const diff = needed - octaveOffset;
    if (diff !== 0) cue = { direction: diff > 0 ? 'up' : 'down', count: Math.abs(diff) };
  }
  return {
    actualNotes,
    virtualNotes: directVirtualSet,
    cue,
    folded: false,
    offKeyboard: directVirtualSet.length === 0,
  };
}

/**
 * Maps a physical MIDI key number onto one of the 25 virtual keys.
 * hardwareOffset is 12 when the controller's lowest key sends C4 (60) rather than C3 (48).
 */
export function normalizeMidiToVirtual(note: number, octaveOffset: number, hardwareOffset = 0): number | null {
  let current = note - hardwareOffset - octaveOffset * 12;
  while (current < BASE_LOW) current += 12;
  while (current > BASE_HIGH) current -= 12;
  if (current < BASE_LOW || current > BASE_HIGH) return null;
  return current;
}

export function getFingerNumbers(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [1];
  if (count === 2) return [1, 5];
  if (count === 3) return [1, 3, 5];
  if (count === 4) return [1, 2, 3, 5];
  return [1, 2, 3, 4, 5].slice(0, count);
}

export const FINGER_NAMES = ['', 'นิ้วโป้ง', 'นิ้วชี้', 'นิ้วกลาง', 'นิ้วนาง', 'นิ้วก้อย'];

export function fingerHintForNotes(notes: number[]): {
  numbers: number[];
  labels: string[];
  sentence: string;
} {
  const numbers = getFingerNumbers(notes.length);
  const labels = notes.map((note, index) => `${numbers[index] ?? index + 1} · ${noteName(note)}`);
  const sentence = notes
    .map((note, index) => `${FINGER_NAMES[numbers[index] ?? 1]} ที่ ${noteName(note)}`)
    .join('  ·  ');
  return { numbers, labels, sentence };
}

const IDENTIFY_ORDER = ['major', 'minor', 'dom7', 'm7', 'maj7', 'm9', 'maj9', 'add9', 'sus4', 'sus2', 'dim', 'six', 'm6', 'five', 'aug'];

export function identifyChord(notes: number[]): { symbol: string; plain: string } {
  if (notes.length === 0) return { symbol: '—', plain: 'ยังไม่มีโน้ต' };
  const unique = Array.from(new Set(notes.map(midiToPitchClass)));
  const bassPc = midiToPitchClass(Math.min(...notes));
  if (unique.length === 1) {
    return { symbol: NOTE_NAMES[unique[0]], plain: `โน้ต ${NOTE_NAMES[unique[0]]}` };
  }
  // Prefer a root matching the lowest note first.
  const roots = [bassPc, ...Array.from({ length: 12 }, (_, i) => i).filter((pc) => pc !== bassPc)];
  for (const root of roots) {
    for (const key of IDENTIFY_ORDER) {
      const quality = CHORD_QUALITIES.find((item) => item.key === key);
      if (!quality) continue;
      const pcs = quality.intervals.map((interval) => (root + interval) % 12);
      const wanted = new Set(pcs);
      const same = wanted.size === unique.length && unique.every((pc) => wanted.has(pc));
      if (same) {
        const symbol = `${NOTE_NAMES[root]}${quality.key === 'major' ? '' : quality.suffix}`;
        return { symbol, plain: `${NOTE_NAMES[root]} ${quality.plain}` };
      }
    }
  }
  const fallback = `${NOTE_NAMES[bassPc]}${unique.length >= 3 ? 'sus' : '5'}`;
  return { symbol: fallback, plain: `สีเสียง ${NOTE_NAMES[bassPc]}` };
}

export const SCALE_MODES: Record<'major' | 'minor', number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export function scaleNotes(rootPc: number, mode: 'major' | 'minor', low = 36, high = 96): number[] {
  const intervals = SCALE_MODES[mode];
  const output: number[] = [];
  for (let note = low; note <= high; note += 1) {
    const rel = (((note - rootPc) % 12) + 12) % 12;
    if (intervals.includes(rel)) output.push(note);
  }
  return output;
}

export function snapToScale(note: number, rootPc: number, mode: 'major' | 'minor'): number {
  const intervals = SCALE_MODES[mode];
  const rel = (((note - rootPc) % 12) + 12) % 12;
  if (intervals.includes(rel)) return note;
  for (let distance = 1; distance <= 6; distance += 1) {
    const down = ((rel - distance) % 12 + 12) % 12;
    if (intervals.includes(down)) return note - distance;
    const up = (rel + distance) % 12;
    if (intervals.includes(up)) return note + distance;
  }
  return note;
}

export function rootNoteForBass(chordSymbol: string, octave = 2): number {
  const parsed = parseChord(chordSymbol);
  const pc = parsed.bassPc ?? parsed.rootPc;
  return 12 * (octave + 1) + pc;
}

export function extractChordSymbols(text: string): string[] {
  const tokens = text.match(/\b[A-G][#b]?(?:maj7|maj9|m7|m9|add9|madd9|sus4|sus2|dim|aug|m6|m|7sus4|7|6|5)?(?:\/[A-G][#b]?)?\b/g) ?? [];
  const musical = tokens.filter((token) => {
    // Avoid English words that happen to start with A–G, such as "A", "Be", "Dad", "Edge", "Fade".
    if (token.length === 1) return false;
    return /^[A-G][#b]?(?:maj7|maj9|m7|m9|add9|madd9|sus4|sus2|dim|aug|m6|m|7sus4|7|6|5)?(?:\/[A-G][#b]?)?$/.test(token);
  });
  return musical.map((token) => canonicalChordSymbol(token));
}

export function getKeyRootPc(keyName: string): number {
  const match = /^([A-G][#b]?)/.exec(keyName.trim());
  if (!match) return 0;
  const letter = match[1][0];
  const acc = match[1][1] ?? '';
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter as 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'] ?? 0;
  return (natural + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;
}

export function keyLabel(keyName: string): string {
  return keyName;
}

/** Thai display name for a key, e.g. "A minor" → "ลา ไมเนอร์ (Am)". */
export function keyNameThai(keyName: string): string {
  const option = KEY_OPTIONS.find((item) => item.name === keyName);
  if (option) return option.label;
  return keyName.replace(/\bminor\b/gi, 'ไมเนอร์').replace(/\bmajor\b/gi, 'เมเจอร์');
}

export const KEY_OPTIONS: Array<{ name: string; label: string; rootPc: number; mode: 'major' | 'minor' }> = [
  { name: 'A minor', label: 'ลา ไมเนอร์ (Am)', rootPc: 9, mode: 'minor' },
  { name: 'C major', label: 'โด เมเจอร์ (C)', rootPc: 0, mode: 'major' },
  { name: 'G major', label: 'ซอล เมเจอร์ (G)', rootPc: 7, mode: 'major' },
  { name: 'D major', label: 'เร เมเจอร์ (D)', rootPc: 2, mode: 'major' },
  { name: 'F major', label: 'ฟา เมเจอร์ (F)', rootPc: 5, mode: 'major' },
  { name: 'E minor', label: 'มี ไมเนอร์ (Em)', rootPc: 4, mode: 'minor' },
  { name: 'D minor', label: 'เร ไมเนอร์ (Dm)', rootPc: 2, mode: 'minor' },
  { name: 'B minor', label: 'ที ไมเนอร์ (Bm)', rootPc: 11, mode: 'minor' },
];
