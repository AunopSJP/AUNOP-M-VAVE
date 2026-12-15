import type {
  MacroValues,
  SynthPatch,
  XoMacroDef,
  XoMacroId,
  XoMacroValues,
  XoPadDef,
} from './types';
import { parseChord } from './music';
import { clamp } from './utils';

/**
 * "XO / The Weeknd Sound Vault" — original synth recreations inspired by the
 * signature sounds of each era (no sampled audio from any recording is used).
 */

export interface WeekndEra {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  color2: string;
}

export interface WeekndPreset {
  id: string;
  name: string;
  thaiLabel: string;
  eraId: string;
  color: string;
  color2: string;
  description: string;
  tags: string[];
  shimmerBase: number;
  patch: SynthPatch;
  knobs: XoMacroValues;
}

export const XO_MACRO_DEFS: XoMacroDef[] = [
  {
    id: 'warmth80',
    label: 'ความอุ่นยุค 80s (Analog Warmth)',
    dockLabel: 'อุ่นยุค 80s',
    en: 'Analog Warmth',
    description: 'เพิ่มความอบอุ่นและเนื้อเสียงย่านต่ำแบบเครื่องซินธ์อนาล็อกยุค 80s',
    color: '#FF6B4A',
    icon: 'flame',
  },
  {
    id: 'wobble',
    label: 'เสียงสั่นเทปเก่า (Tape Wobble)',
    dockLabel: 'สั่นเทปเก่า',
    en: 'Tape Wobble',
    description: 'ใส่เสียงสั่นขึ้นลงเหมือนเทปคาสเซ็ตต์เก่า ๆ ให้ฟีลย้อนยุค',
    color: '#FFB86B',
    icon: 'cassette',
  },
  {
    id: 'reverb',
    label: 'ความก้องอวกาศ (Space Reverb)',
    dockLabel: 'ก้องอวกาศ',
    en: 'Space Reverb',
    description: 'เพิ่มความก้องกว้าง ๆ เหมือนเล่นอยู่ในห้องใหญ่ ๆ หรือกลางอวกาศ',
    color: '#C77DFF',
    icon: 'orbit',
  },
  {
    id: 'cutoff',
    label: 'ความพุ่งของซิน (Synth Cutoff)',
    dockLabel: 'พุ่งของซิน',
    en: 'Synth Cutoff',
    description: 'เปิดความสว่างของเสียงซินธ์ ยิ่งสูงยิ่งพุ่งคม ยิ่งต่ำยิ่งทึบมืด',
    color: '#FF4D8D',
    icon: 'sun',
  },
  {
    id: 'chorus',
    label: 'เสียงประสานหนา (Chorus)',
    dockLabel: 'ประสานหนา',
    en: 'Chorus',
    description: 'ทำให้เสียงกว้างและหนาขึ้นเหมือนมีซินธ์หลายตัวเล่นพร้อมกัน',
    color: '#9B7BFF',
    icon: 'waves',
  },
  {
    id: 'subPunch',
    label: 'เบสกระแทก (Sub Punch)',
    dockLabel: 'เบสกระแทก',
    en: 'Sub Punch',
    description: 'เพิ่มแรงกระแทกของซับเบสและการบีบอัดให้เสียงแน่นขึ้น',
    color: '#FF3B5C',
    icon: 'bolt',
  },
  {
    id: 'grit',
    label: 'เสียงแตก (Dark Grit)',
    dockLabel: 'เสียงแตก',
    en: 'Dark Grit',
    description: 'ใส่ความกร้าวและเสียงแตกดาร์ก ๆ แบบเบสหรือลีดในเพลงมืด ๆ',
    color: '#E0E0FF',
    icon: 'sparkle',
  },
  {
    id: 'volume',
    label: 'ความดัง (Volume)',
    dockLabel: 'ความดัง',
    en: 'Volume',
    description: 'ปรับความดังสุดท้ายของเสียงที่ออกมา',
    color: '#FF8FB8',
    icon: 'volume',
  },
];

export const XO_MACRO_IDS = XO_MACRO_DEFS.map((def) => def.id) as XoMacroId[];

export const XO_PAD_DEFS: XoPadDef[] = [
  {
    kind: 'kick',
    label: 'กระเดื่อง',
    en: 'Punchy Kick',
    hint: 'เสียงกระเดื่องกระแทกแน่น ๆ แบบเพลงป๊อปยุคใหม่',
    color: '#FF3B5C',
  },
  {
    kind: 'linnSnare',
    label: 'สแนร์ 80s',
    en: 'LinnDrum Snare',
    hint: 'สแนร์กลอง LinnDrum ยุค 80s พร้อมหางเสียงก้องแบบเก่า',
    color: '#FF6B4A',
  },
  {
    kind: 'hat',
    label: 'ฉาบปิด',
    en: 'Closed Hat',
    hint: 'เสียงฉาบปิดสั้น ๆ สำหรับตีจังหวะ',
    color: '#FFC56B',
  },
  {
    kind: 'clap80',
    label: 'แคลป 80s',
    en: '80s Clap',
    hint: 'เสียงปรบมือยุค 80s หนา ๆ',
    color: '#FF4D8D',
  },
  {
    kind: 'crackle',
    label: 'แผ่นเสียงแตก',
    en: 'Vinyl Crackle',
    hint: 'เสียงแผ่นเสียงไวนิลแตก ๆ ให้ความรู้สึกอบอุ่นย้อนยุค',
    color: '#C77DFF',
  },
  {
    kind: 'riser',
    label: 'เสียงไต่ระดับ',
    en: 'Dark Riser',
    hint: 'เสียงไต่ระดับมืด ๆ ก่อนเข้าท่อนกระแทก',
    color: '#9B7BFF',
  },
  {
    kind: 'chop',
    label: 'เสียงร้องช็อป',
    en: 'Vocal Chop',
    hint: 'เสียงร้อง "อา" แบบช็อปสั้น ๆ สไตล์ป๊อปมืด',
    color: '#E0E0FF',
  },
  {
    kind: 'stab',
    label: 'ซินธ์กระแทก',
    en: 'XO Synth Stab',
    hint: 'เสียงคอร์ดซินธ์มืด ๆ กระแทกสั้น ๆ ปิดท้ายจังหวะ',
    color: '#FF8FB8',
  },
];

export const XO_ERAS: WeekndEra[] = [
  {
    id: 'after-hours',
    title: 'After Hours / Dawn FM',
    subtitle: 'ซินธ์เวฟยุค 80s และเรโทร',
    color: '#FF3B5C',
    color2: '#C026D3',
  },
  {
    id: 'starboy',
    title: 'Starboy',
    subtitle: 'ป๊อปมืดและกลิ่นอาย Daft Punk',
    color: '#B026FF',
    color2: '#FF4D6D',
  },
  {
    id: 'madness-trilogy',
    title: 'Beauty Behind the Madness / Trilogy',
    subtitle: 'อาร์แอนด์บีมืดขรึม',
    color: '#7C3AED',
    color2: '#E11D48',
  },
];

const WEEKND_PRESETS_RAW: Array<Omit<WeekndPreset, 'patch'> & { patch: Omit<SynthPatch, 'delayTime'> & { delayTime?: number } }> = [
  {
    id: 'blinding-lights',
    name: '"Blinding Lights" Lead',
    thaiLabel: 'ลีดซินธ์อะนาล็อกยุค 80s แบบจูนโน่',
    eraId: 'after-hours',
    color: '#FF3B5C',
    color2: '#FF8A5B',
    description:
      'ลีดซินธ์อะนาล็อกสไตล์จูนโน่ยุค 80s เสียงสว่าง คม กระแทกแน่น เหมาะกับริฟฟ์เร็ว ๆ แบบซินธ์เวฟ',
    tags: ['ลีด', 'ซินธ์เวฟ 80s', 'สว่างคม'],
    shimmerBase: 26,
    knobs: { warmth80: 62, wobble: 22, reverb: 38, cutoff: 82, chorus: 66, subPunch: 56, grit: 42, volume: 78 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'square',
      mix1: 0.56,
      mix2: 0.34,
      detune: 13,
      sub: 0.34,
      shimmer: 0.22,
      shimmerOctave: 2,
      lfoRate: 5.4,
      lfoDepth: 7,
      attack: 0.008,
      decay: 0.24,
      sustain: 0.74,
      release: 0.3,
      cutoff: 1.24,
      q: 0.78,
      reverb: 0.82,
      delay: 0.72,
      chorus: 1.05,
      delayTime: 0.3,
    },
  },
  {
    id: 'is-there-someone-else',
    name: '"Is There Someone Else?" Pluck/Pad',
    thaiLabel: 'พลัคและแพดซินธ์ดีจูนด์สุดฝัน',
    eraId: 'after-hours',
    color: '#C77DFF',
    color2: '#FF6B9D',
    description:
      'พลัคและแพดซินธ์อะนาล็อกแบบดีจูนด์ ฟังฝัน ๆ มีคอรัสหนาและเสียงสั่นเหมือนเทปเก่า',
    tags: ['พลัค/แพด', 'ฝัน ๆ', 'เทปวอบเบิล'],
    shimmerBase: 34,
    knobs: { warmth80: 72, wobble: 68, reverb: 68, cutoff: 58, chorus: 88, subPunch: 30, grit: 26, volume: 74 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'triangle',
      mix1: 0.46,
      mix2: 0.44,
      detune: 17,
      sub: 0.22,
      shimmer: 0.34,
      shimmerOctave: 2,
      lfoRate: 3.8,
      lfoDepth: 8,
      attack: 0.11,
      decay: 0.42,
      sustain: 0.8,
      release: 0.85,
      cutoff: 0.86,
      q: 0.62,
      reverb: 1.12,
      delay: 1.02,
      chorus: 1.42,
      delayTime: 0.42,
    },
  },
  {
    id: 'take-my-breath',
    name: '"Take My Breath" Bass',
    thaiLabel: 'เบสดาร์กดิสโก้ไล่อาร์เพจจิโอ',
    eraId: 'after-hours',
    color: '#FF4D8D',
    color2: '#9B7BFF',
    description:
      'เบสดาร์กดิสโก้ที่ไล่เสียงเป็นอาร์เพจจิโอ ขับเคลื่อนตลอดทั้งท่อน ให้จังหวะแบบดิสโก้ยุค 80s',
    tags: ['เบส', 'ดาร์กดิสโก้', 'อาร์เพจจิโอ'],
    shimmerBase: 6,
    knobs: { warmth80: 58, wobble: 18, reverb: 22, cutoff: 60, chorus: 32, subPunch: 82, grit: 54, volume: 82 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'square',
      mix1: 0.5,
      mix2: 0.34,
      detune: 7,
      sub: 0.78,
      shimmer: 0.05,
      shimmerOctave: 2,
      lfoRate: 5.8,
      lfoDepth: 3,
      attack: 0.006,
      decay: 0.2,
      sustain: 0.46,
      release: 0.16,
      cutoff: 0.74,
      q: 1.02,
      reverb: 0.34,
      delay: 0.3,
      chorus: 0.42,
      delayTime: 0.22,
    },
  },
  {
    id: 'save-your-tears',
    name: '"Save Your Tears" Keys',
    thaiLabel: 'คีย์บอร์ด FM ไฟฟ้าอุ่นแวววาว',
    eraId: 'after-hours',
    color: '#FFB86B',
    color2: '#FF5C8A',
    description:
      'คีย์บอร์ด FM ไฟฟ้าอุ่น ๆ แวววาวแบบยุค 80s ซ้อนด้วยแพดซินธ์นุ่ม ๆ ให้เสียงฟังอบอุ่นและเป็นประกาย',
    tags: ['คีย์บอร์ด', 'FM ไฟฟ้า', 'แวววาว'],
    shimmerBase: 52,
    knobs: { warmth80: 68, wobble: 30, reverb: 52, cutoff: 72, chorus: 74, subPunch: 42, grit: 22, volume: 76 },
    patch: {
      wave1: 'triangle',
      wave2: 'sine',
      mix1: 0.56,
      mix2: 0.26,
      detune: 6,
      sub: 0.26,
      shimmer: 0.52,
      shimmerOctave: 2,
      lfoRate: 4.6,
      lfoDepth: 4,
      attack: 0.012,
      decay: 0.52,
      sustain: 0.52,
      release: 0.58,
      cutoff: 1.0,
      q: 0.6,
      reverb: 0.92,
      delay: 0.86,
      chorus: 1.12,
      delayTime: 0.36,
    },
  },
  {
    id: 'starboy',
    name: '"Starboy" Dark Piano & Sub',
    thaiLabel: 'เปียโนมืด + ซับเบสหนัก',
    eraId: 'starboy',
    color: '#B026FF',
    color2: '#FF3B5C',
    description:
      'เปียโนมืดขรึมเสียงก้องหนัก ซ้อนด้วยซับเบสลึก ๆ แบบป๊อปมืด',
    tags: ['เปียโน+ซับ', 'ป๊อปมืด', 'ก้องหนัก'],
    shimmerBase: 10,
    knobs: { warmth80: 66, wobble: 26, reverb: 74, cutoff: 46, chorus: 36, subPunch: 84, grit: 38, volume: 80 },
    patch: {
      wave1: 'triangle',
      wave2: 'sawtooth',
      mix1: 0.6,
      mix2: 0.2,
      detune: 5,
      sub: 0.82,
      shimmer: 0.1,
      shimmerOctave: 2,
      lfoRate: 3.4,
      lfoDepth: 3,
      attack: 0.008,
      decay: 0.72,
      sustain: 0.34,
      release: 0.95,
      cutoff: 0.64,
      q: 0.56,
      reverb: 1.38,
      delay: 0.5,
      chorus: 0.5,
      delayTime: 0.38,
    },
  },
  {
    id: 'i-feel-it-coming',
    name: '"I Feel It Coming" Vocoder/Talkbox Synth',
    thaiLabel: 'แพดคอร์ดวินเทจฟังก์แบบโวโคเดอร์',
    eraId: 'starboy',
    color: '#9B7BFF',
    color2: '#FF8FB8',
    description:
      'แพดคอร์ดวินเทจฟังก์ ๆ ให้ความรู้สึกย้อนยุคแต่อนาคต เหมือนเสียงโวโคเดอร์หรือ talkbox อุ่น ๆ',
    tags: ['แพดคอร์ด', 'ฟังก์', 'โวโคเดอร์'],
    shimmerBase: 28,
    knobs: { warmth80: 74, wobble: 34, reverb: 54, cutoff: 66, chorus: 82, subPunch: 58, grit: 34, volume: 78 },
    patch: {
      wave1: 'square',
      wave2: 'sawtooth',
      mix1: 0.48,
      mix2: 0.34,
      detune: 12,
      sub: 0.4,
      shimmer: 0.24,
      shimmerOctave: 2,
      lfoRate: 5.2,
      lfoDepth: 7,
      attack: 0.028,
      decay: 0.36,
      sustain: 0.72,
      release: 0.55,
      cutoff: 0.96,
      q: 0.7,
      reverb: 0.84,
      delay: 0.7,
      chorus: 1.18,
      delayTime: 0.32,
    },
  },
  {
    id: 'the-hills',
    name: '"The Hills" Distorted Bass',
    thaiLabel: 'ซับเบสหนักเสียงแตกกระแทก',
    eraId: 'madness-trilogy',
    color: '#FF3B5C',
    color2: '#7C3AED',
    description:
      'ซับเบสหนักแน่นเสียงแตกกร้าว กระแทกเหมือนเบสดรอปในเพลงมืด ๆ',
    tags: ['เบสแตก', 'หนักแน่น', 'ดรอป'],
    shimmerBase: 2,
    knobs: { warmth80: 78, wobble: 12, reverb: 26, cutoff: 50, chorus: 24, subPunch: 92, grit: 84, volume: 84 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'square',
      mix1: 0.54,
      mix2: 0.36,
      detune: 15,
      sub: 0.94,
      shimmer: 0.02,
      shimmerOctave: 2,
      lfoRate: 4.1,
      lfoDepth: 4,
      attack: 0.005,
      decay: 0.3,
      sustain: 0.8,
      release: 0.3,
      cutoff: 0.62,
      q: 1.08,
      reverb: 0.42,
      delay: 0.25,
      chorus: 0.3,
      delayTime: 0.24,
    },
  },
  {
    id: 'wicked-games',
    name: '"Wicked Games" Moody Pad',
    thaiLabel: 'แพดแอมเบียนต์มืดค่อย ๆ ก่อตัว',
    eraId: 'madness-trilogy',
    color: '#7C3AED',
    color2: '#FF4D6D',
    description:
      'แพดแอมเบียนต์มืด ๆ ค่อย ๆ ก่อตัวช้า ๆ พร้อมรีเวิร์บหนัก ให้ความรู้สึกล่องลอยและขรึม',
    tags: ['แพดมืด', 'ช้าก่อตัว', 'รีเวิร์บหนัก'],
    shimmerBase: 36,
    knobs: { warmth80: 80, wobble: 46, reverb: 88, cutoff: 44, chorus: 70, subPunch: 22, grit: 32, volume: 72 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'triangle',
      mix1: 0.44,
      mix2: 0.46,
      detune: 19,
      sub: 0.3,
      shimmer: 0.36,
      shimmerOctave: 2,
      lfoRate: 2.8,
      lfoDepth: 8,
      attack: 0.62,
      decay: 0.5,
      sustain: 0.9,
      release: 1.45,
      cutoff: 0.7,
      q: 0.58,
      reverb: 1.62,
      delay: 1.08,
      chorus: 1.1,
      delayTime: 0.48,
    },
  },
];

export const WEEKND_PRESETS: WeekndPreset[] = WEEKND_PRESETS_RAW.map((raw) => ({
  ...raw,
  patch: { ...raw.patch, delayTime: raw.patch.delayTime ?? 0.34 } as SynthPatch,
}));

export function getWeekndPreset(id: string): WeekndPreset {
  return WEEKND_PRESETS.find((preset) => preset.id === id) ?? WEEKND_PRESETS[0];
}

export function xoToEngineMacros(knobs: XoMacroValues, preset?: WeekndPreset | null): MacroValues {
  return {
    warmth: clamp(knobs.warmth80, 0, 100),
    brightness: clamp(knobs.cutoff, 0, 100),
    space: clamp(knobs.reverb, 0, 100),
    retro: clamp((knobs.wobble + knobs.chorus) / 2, 0, 100),
    punch: clamp(knobs.subPunch, 0, 100),
    shimmer: clamp(preset?.shimmerBase ?? 30, 0, 100),
    volume: clamp(knobs.volume, 0, 100),
    wildness: clamp(knobs.grit, 0, 100),
  };
}

// ---------------------------------------------------------------------------
// Quick-play song starters (original chord loops & basslines in each era's style)
// ---------------------------------------------------------------------------

export interface WeekndStarter {
  id: string;
  title: string;
  styleHint: string;
  presetId: string;
  bpm: number;
  keyName: string;
  rootPc: number;
  mode: 'major' | 'minor';
  color: string;
  color2: string;
  era: string;
  chords: string[];
  /** Eighth-note grid (steps 0–7) per bar, semitones relative to the chord root. */
  bassPattern: Array<{ step: number; semitones: number; len: number }>;
  bassGuide: string;
  tip: string;
}

export const WEEKND_STARTERS: WeekndStarter[] = [
  {
    id: 'starter-blinding',
    title: 'ซินธ์เวฟกลางค่ำ',
    styleHint: 'สไตล์ "Blinding Lights"',
    presetId: 'blinding-lights',
    bpm: 160,
    keyName: 'ฟาไมเนอร์ (Fm)',
    rootPc: 5,
    mode: 'minor',
    color: '#FF3B5C',
    color2: '#FF8A5B',
    era: 'After Hours / Dawn FM',
    chords: ['Fm', 'Cm', 'Eb', 'Bb', 'Fm', 'Cm', 'Eb', 'Bb'],
    bassPattern: [
      { step: 0, semitones: 0, len: 2 },
      { step: 2, semitones: 0, len: 1 },
      { step: 3, semitones: 12, len: 1 },
      { step: 4, semitones: 0, len: 2 },
      { step: 6, semitones: 7, len: 1 },
      { step: 7, semitones: 12, len: 1 },
    ],
    bassGuide: 'ตีเบสตัวหลักของคอร์ดเป็นจังหวะที่ 1 และ 3 แล้วแทรกอ็อกเทฟสูงกับเสียงที่ 5 ปิดท้าย',
    tip: 'เปิด "โหมดกดนิ้วเดียวเป็นคอร์ด" ด้านล่าง แล้วกดคีย์ F ค้างไว้เพียงนิ้วเดียว ก็ได้คอร์ด Fm7 ครบชุด!',
  },
  {
    id: 'starter-tears',
    title: 'หยาดน้ำตากลางแสงนีออน',
    styleHint: 'สไตล์ "Save Your Tears"',
    presetId: 'save-your-tears',
    bpm: 118,
    keyName: 'โดไมเนอร์ (Cm)',
    rootPc: 0,
    mode: 'minor',
    color: '#FFB86B',
    color2: '#FF5C8A',
    era: 'After Hours / Dawn FM',
    chords: ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Ab', 'Eb', 'Bb'],
    bassPattern: [
      { step: 0, semitones: 0, len: 3 },
      { step: 3, semitones: 0, len: 1 },
      { step: 4, semitones: 7, len: 2 },
      { step: 6, semitones: 12, len: 2 },
    ],
    bassGuide: 'เบสตัวหลักค้างยาวตอนต้นห้อง แล้วกระโดดขึ้นเสียงที่ 5 และอ็อกเทฟสูงในช่วงท้ายห้อง',
    tip: 'ลองเล่นคอร์ดช้า ๆ แล้วปล่อยให้เสียงก้องและคอรัสล้อมรอบ เหมือนนั่งฟังเพลงในรถตอนกลางคืน',
  },
  {
    id: 'starter-starboy',
    title: 'ป๊อปมืดกลางดึก',
    styleHint: 'สไตล์ "Starboy"',
    presetId: 'starboy',
    bpm: 90,
    keyName: 'โดไมเนอร์ (Cm)',
    rootPc: 0,
    mode: 'minor',
    color: '#B026FF',
    color2: '#FF3B5C',
    era: 'Starboy',
    chords: ['Cm', 'Ab', 'Fm', 'G7', 'Cm', 'Ab', 'Fm', 'G7'],
    bassPattern: [
      { step: 0, semitones: 0, len: 4 },
      { step: 4, semitones: 0, len: 2 },
      { step: 6, semitones: 12, len: 2 },
    ],
    bassGuide: 'ซับเบสตัวหลักค้างยาวครึ่งห้อง แล้วเติมอ็อกเทฟสูงปิดท้าย ให้ความรู้สึกหนักแน่นช้า ๆ',
    tip: 'คอร์ด G7 จะทำให้อยากกลับไปหา Cm เสมอ ลองกดคีย์ G ค้างไว้แล้วฟังเสียงซับเบสด้านล่าง',
  },
  {
    id: 'starter-hills',
    title: 'เบสกระแทกจังหวะหนัก',
    styleHint: 'สไตล์ "The Hills"',
    presetId: 'the-hills',
    bpm: 113,
    keyName: 'ซอลไมเนอร์ (Gm)',
    rootPc: 7,
    mode: 'minor',
    color: '#7C3AED',
    color2: '#FF3B5C',
    era: 'Beauty Behind the Madness / Trilogy',
    chords: ['Gm', 'Eb', 'Bb', 'F', 'Gm', 'Eb', 'Bb', 'F'],
    bassPattern: [
      { step: 0, semitones: 0, len: 2 },
      { step: 2, semitones: 0, len: 1 },
      { step: 3, semitones: 0, len: 1 },
      { step: 4, semitones: 0, len: 2 },
      { step: 6, semitones: 12, len: 1 },
      { step: 7, semitones: 10, len: 1 },
    ],
    bassGuide: 'ตีเบสตัวหลักถี่ ๆ สลับอ็อกเทฟสูงและเสียงที่ 7 ต่ำลงเล็กน้อยในจังหวะสุดท้าย',
    tip: 'ลองหมุนปุ่ม "เสียงแตก (Dark Grit)" กับ "เบสกระแทก (Sub Punch)" ขึ้นเพื่อเพิ่มความดุของเบส',
  },
];

export function getWeekndStarter(id: string | null): WeekndStarter | null {
  if (!id) return null;
  return WEEKND_STARTERS.find((starter) => starter.id === id) ?? null;
}

const FLAT_NOTE_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export function flatNoteName(pc: number): string {
  return FLAT_NOTE_NAMES[((pc % 12) + 12) % 12];
}

/** Thai-friendly "which keys to press" guide for a chord, e.g. Fm → "F · A♭ · C". */
export function chordKeyGuide(symbol: string): string {
  const parsed = parseChord(symbol);
  const pcs = parsed.quality.intervals.map((interval) => (parsed.rootPc + interval) % 12);
  const names: string[] = [];
  pcs.forEach((pc) => {
    const name = flatNoteName(pc);
    if (!names.includes(name)) names.push(name);
  });
  return names.join(' · ');
}
