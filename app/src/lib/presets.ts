import type { MacroDef, MacroId, MacroValues, Preset, SynthPatch } from './types';
import { clamp, deepClone, hashString } from './utils';

export const MACRO_DEFS: MacroDef[] = [
  {
    id: 'warmth',
    label: 'ความอุ่น',
    dockLabel: 'ความอุ่น',
    description: 'เพิ่มเนื้อเสียงและความอบอุ่นย่านต่ำ เหมือนผ้าห่มนุ่ม ๆ ห่อเสียงของคุณ',
    color: '#FF8A6B',
    icon: 'flame',
  },
  {
    id: 'brightness',
    label: 'ความสว่าง',
    dockLabel: 'ความสว่าง',
    description: 'เปิดประกายเสียงด้านบน เลื่อนขึ้นให้สว่างใส เลื่อนลงให้อมตะวัน',
    color: '#FFC56B',
    icon: 'sun',
  },
  {
    id: 'space',
    label: 'ความก้อง (รีเวิร์บ)',
    dockLabel: 'ความก้อง',
    description: 'ปริมาณเสียงสะท้อนและรีเวิร์บที่ล้อมรอบแต่ละโน้ต',
    color: '#D6FF63',
    icon: 'orbit',
  },
  {
    id: 'retro',
    label: 'กลิ่นวินเทจ',
    dockLabel: 'วินเทจ',
    description: 'ใส่เสียงคอรัสสั่น ๆ แบบยุค 80s และความกร้าวแบบเทปเก่า',
    color: '#7BF0C8',
    icon: 'cassette',
  },
  {
    id: 'punch',
    label: 'ความกระแทก',
    dockLabel: 'กระแทก',
    description: 'กระชับหัวเสียงให้คมขึ้นและดันโน้ตออกมาข้างหน้า',
    color: '#77E8FF',
    icon: 'bolt',
  },
  {
    id: 'shimmer',
    label: 'ประกายระยิบ',
    dockLabel: 'ประกาย',
    description: 'เพิ่มเสียงประกายสูงขึ้นหนึ่งอ็อกเทฟให้โปร่งเบา',
    color: '#B8A1FF',
    icon: 'sparkle',
  },
  {
    id: 'volume',
    label: 'ความดัง',
    dockLabel: 'ความดัง',
    description: 'ความดังสุดท้ายของเครื่องดนตรี',
    color: '#FF8FB8',
    icon: 'volume',
  },
  {
    id: 'wildness',
    label: 'ความดุ',
    dockLabel: 'ความดุ',
    description: 'เพิ่มความกร้าว เสียงแตก และความคาดเดาไม่ถูก',
    color: '#F2F5EC',
    icon: 'waves',
  },
];

export const MACRO_IDS = MACRO_DEFS.map((def) => def.id) as MacroId[];

export const DEFAULT_MACROS: MacroValues = {
  warmth: 64,
  brightness: 68,
  space: 48,
  retro: 54,
  punch: 54,
  shimmer: 36,
  volume: 76,
  wildness: 38,
};

const BASE_PATCH: SynthPatch = {
  wave1: 'sawtooth',
  wave2: 'triangle',
  mix1: 0.52,
  mix2: 0.36,
  detune: 8,
  sub: 0.3,
  shimmer: 0.22,
  shimmerOctave: 2,
  lfoRate: 5,
  lfoDepth: 5,
  attack: 0.02,
  decay: 0.3,
  sustain: 0.65,
  release: 0.4,
  cutoff: 1,
  q: 0.75,
  reverb: 1,
  delay: 0.9,
  chorus: 0.9,
  delayTime: 0.34,
};

function makePreset(
  preset: Omit<Preset, 'patch'> & { patch?: Partial<SynthPatch> },
): Preset {
  return {
    ...preset,
    patch: { ...BASE_PATCH, ...(preset.patch ?? {}) },
  };
}

export const PRESET_CATEGORIES = ['ทั้งหมด', 'ลีด', 'คีย์บอร์ด', 'แพด', 'เบส', 'พลัค'];

export const ICONIC_PRESETS: Preset[] = [
  makePreset({
    id: 'weeknd-lead',
    name: 'ลีดซินธ์อะนาล็อกยุค 80s',
    inspiredBy: 'แรงบันดาลใจจาก The Weeknd · “Is There Someone Else?”',
    category: 'ลีด',
    tags: ['80s', 'ระดับตำนาน', 'เรโทร'],
    color: '#D6FF63',
    vibe: 'ลีดสุดนีออนพร้อมความอุ่นแบบอะนาล็อก',
    macros: { warmth: 64, brightness: 74, space: 48, retro: 76, punch: 56, shimmer: 36, volume: 78, wildness: 44 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'square',
      mix1: 0.55,
      mix2: 0.34,
      detune: 9,
      sub: 0.35,
      shimmer: 0.2,
      shimmerOctave: 2,
      lfoRate: 5.2,
      lfoDepth: 6,
      attack: 0.012,
      decay: 0.28,
      sustain: 0.72,
      release: 0.38,
      cutoff: 1,
      q: 0.7,
      reverb: 0.9,
      delay: 1,
      chorus: 0.9,
      delayTime: 0.34,
    },
  }),
  makePreset({
    id: 'lofi-keys',
    name: 'คีย์บอร์ดไฟฟ้าโลไฟล์',
    inspiredBy: 'แรงบันดาลใจจากวันฝนตกกับเสียงคีย์เทปอุ่น ๆ',
    category: 'คีย์บอร์ด',
    tags: ['โลไฟล์', 'ชิล ๆ', 'อบอุ่น'],
    color: '#FFC56B',
    vibe: 'คีย์นุ่ม ๆ ฟุ้ง ๆ สำหรับบ่ายช้า ๆ',
    macros: { warmth: 84, brightness: 36, space: 56, retro: 64, punch: 30, shimmer: 20, volume: 74, wildness: 26 },
    patch: {
      wave1: 'triangle',
      wave2: 'sine',
      mix1: 0.55,
      mix2: 0.42,
      detune: 4,
      sub: 0.3,
      shimmer: 0.12,
      shimmerOctave: 2,
      lfoRate: 4.1,
      lfoDepth: 3,
      attack: 0.02,
      decay: 0.65,
      sustain: 0.55,
      release: 0.58,
      cutoff: 0.7,
      q: 0.5,
      reverb: 1,
      delay: 0.7,
      chorus: 0.8,
      delayTime: 0.42,
    },
  }),
  makePreset({
    id: 'trap-808',
    name: 'ทรป 808 สมัยใหม่',
    inspiredBy: 'แรงบันดาลใจจากดนตรีทรปกลางคืนและฟิวเจอร์เบส',
    category: 'เบส',
    tags: ['ทรป', '808', 'หนักแน่น'],
    color: '#FF8B7B',
    vibe: 'ซับเบสลึกพร้อมเสียงกระแทกคม ๆ',
    macros: { warmth: 88, brightness: 28, space: 16, retro: 22, punch: 78, shimmer: 6, volume: 86, wildness: 54 },
    patch: {
      wave1: 'sine',
      wave2: 'triangle',
      mix1: 0.72,
      mix2: 0.24,
      detune: 2,
      sub: 0.85,
      shimmer: 0.05,
      shimmerOctave: 2,
      lfoRate: 3.1,
      lfoDepth: 2,
      attack: 0.006,
      decay: 0.5,
      sustain: 0.88,
      release: 0.62,
      cutoff: 0.55,
      q: 0.6,
      reverb: 0.35,
      delay: 0.2,
      chorus: 0.3,
      delayTime: 0.3,
    },
  }),
  makePreset({
    id: 'dream-pad',
    name: 'แพดซินธ์ในฝัน',
    inspiredBy: 'แรงบันดาลใจจาก The Weeknd · “After Hours”',
    category: 'แพด',
    tags: ['ฝัน ๆ', 'แพด', 'กว้างไกล'],
    color: '#B8A1FF',
    vibe: 'กว้าง ช้า และล่องลอยอยู่ในอวกาศ',
    macros: { warmth: 78, brightness: 52, space: 86, retro: 56, punch: 14, shimmer: 64, volume: 70, wildness: 32 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'triangle',
      mix1: 0.44,
      mix2: 0.45,
      detune: 12,
      sub: 0.25,
      shimmer: 0.5,
      shimmerOctave: 4,
      lfoRate: 3.4,
      lfoDepth: 7,
      attack: 0.45,
      decay: 0.4,
      sustain: 0.85,
      release: 1.1,
      cutoff: 0.85,
      q: 0.55,
      reverb: 1.3,
      delay: 0.9,
      chorus: 1,
      delayTime: 0.46,
    },
  }),
  makePreset({
    id: 'neon-arp',
    name: 'พลัคอาร์ปนีออน',
    inspiredBy: 'แรงบันดาลใจจากคืนตู้เกมยุค 80s และซินธ์เวฟ',
    category: 'พลัค',
    tags: ['ซินธ์เวฟ', 'พลัค', 'สว่าง'],
    color: '#77E8FF',
    vibe: 'พลัคสั้น ๆ เด้งดึ๋งพร้อมเสียงเอคโค่',
    macros: { warmth: 42, brightness: 82, space: 60, retro: 62, punch: 72, shimmer: 44, volume: 76, wildness: 40 },
    patch: {
      wave1: 'square',
      wave2: 'sawtooth',
      mix1: 0.5,
      mix2: 0.3,
      detune: 7,
      sub: 0.2,
      shimmer: 0.25,
      shimmerOctave: 2,
      lfoRate: 6.2,
      lfoDepth: 4,
      attack: 0.006,
      decay: 0.16,
      sustain: 0.18,
      release: 0.24,
      cutoff: 1.05,
      q: 0.8,
      reverb: 1,
      delay: 1.3,
      chorus: 0.8,
      delayTime: 0.28,
    },
  }),
  makePreset({
    id: 'cinematic-strings',
    name: 'สตริงส์หนังใหญ่',
    inspiredBy: 'แรงบันดาลใจจากเพลงประกอบหนังที่ค่อย ๆ ก่อตัว',
    category: 'แพด',
    tags: ['สตริงส์', 'ยิ่งใหญ่', 'กว้าง'],
    color: '#F6A7C1',
    vibe: 'สตริงส์ค่อย ๆ ก่อตัวสำหรับความรู้สึกแบบหนังจอใหญ่',
    macros: { warmth: 70, brightness: 60, space: 82, retro: 40, punch: 24, shimmer: 48, volume: 70, wildness: 22 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'sawtooth',
      mix1: 0.46,
      mix2: 0.4,
      detune: 14,
      sub: 0.28,
      shimmer: 0.3,
      shimmerOctave: 2,
      lfoRate: 4.4,
      lfoDepth: 6,
      attack: 0.55,
      decay: 0.5,
      sustain: 0.9,
      release: 1.25,
      cutoff: 0.85,
      q: 0.5,
      reverb: 1.35,
      delay: 0.8,
      chorus: 1.1,
      delayTime: 0.5,
    },
  }),
  makePreset({
    id: 'funky-bass',
    name: 'เบสฟังก์ยางยืด',
    inspiredBy: 'แรงบันดาลใจจากグルーヴยุค 70s ที่ชวนกระดิกนิ้ว',
    category: 'เบส',
    tags: ['ฟังก์', 'เด้ง', 'กลม'],
    color: '#D6FF63',
    vibe: 'กลม เด้ง เหมาะกับการโยกหัวตามจังหวะ',
    macros: { warmth: 66, brightness: 58, space: 22, retro: 50, punch: 76, shimmer: 8, volume: 82, wildness: 52 },
    patch: {
      wave1: 'square',
      wave2: 'sawtooth',
      mix1: 0.52,
      mix2: 0.28,
      detune: 5,
      sub: 0.55,
      shimmer: 0.06,
      shimmerOctave: 2,
      lfoRate: 5.8,
      lfoDepth: 3,
      attack: 0.008,
      decay: 0.24,
      sustain: 0.45,
      release: 0.18,
      cutoff: 0.8,
      q: 0.85,
      reverb: 0.4,
      delay: 0.25,
      chorus: 0.5,
      delayTime: 0.24,
    },
  }),
  makePreset({
    id: 'glass-bells',
    name: 'กระดิ่งแก้วยามเช้า',
    inspiredBy: 'แรงบันดาลใจจากเช้าวันใส ๆ และเพลย์ลิสต์แอมเบียนต์',
    category: 'คีย์บอร์ด',
    tags: ['กระดิ่ง', 'สว่าง', 'โปร่ง'],
    color: '#9EEBD8',
    vibe: 'เสียงกระดิ่งใสเป็นประกายและลอยละล่อง',
    macros: { warmth: 50, brightness: 84, space: 74, retro: 34, punch: 44, shimmer: 82, volume: 72, wildness: 28 },
    patch: {
      wave1: 'sine',
      wave2: 'sine',
      mix1: 0.55,
      mix2: 0.32,
      detune: 6,
      sub: 0.16,
      shimmer: 0.8,
      shimmerOctave: 4,
      lfoRate: 5.5,
      lfoDepth: 4,
      attack: 0.005,
      decay: 0.9,
      sustain: 0.25,
      release: 0.95,
      cutoff: 1.1,
      q: 0.6,
      reverb: 1.3,
      delay: 1.1,
      chorus: 0.7,
      delayTime: 0.4,
    },
  }),
  makePreset({
    id: 'acid-rave',
    name: 'ลีดเอซิดเรฟ',
    inspiredBy: 'แรงบันดาลใจจากคืนเต้นในโกดังแสงสโตรบ์',
    category: 'ลีด',
    tags: ['เอซิด', 'ดุ', 'เรฟ'],
    color: '#F2F56B',
    vibe: 'บิดเบี้ยว ซ่าดุ และขบถนิด ๆ',
    macros: { warmth: 38, brightness: 88, space: 34, retro: 44, punch: 78, shimmer: 26, volume: 78, wildness: 92 },
    patch: {
      wave1: 'sawtooth',
      wave2: 'square',
      mix1: 0.58,
      mix2: 0.3,
      detune: 5,
      sub: 0.16,
      shimmer: 0.18,
      shimmerOctave: 2,
      lfoRate: 6.8,
      lfoDepth: 12,
      attack: 0.007,
      decay: 0.14,
      sustain: 0.25,
      release: 0.16,
      cutoff: 1,
      q: 1.2,
      reverb: 0.55,
      delay: 0.8,
      chorus: 0.5,
      delayTime: 0.26,
    },
  }),
  makePreset({
    id: 'future-keys',
    name: 'คีย์บอร์ดฟิวเจอร์เบส',
    inspiredBy: 'แรงบันดาลใจจากดรอปเทศกาลสีสันสดใส',
    category: 'คีย์บอร์ด',
    tags: ['ฟิวเจอร์', 'ป็อป', 'สว่าง'],
    color: '#FFA8C8',
    vibe: 'คีย์สว่างกว้างพร้อมประกายหวาน ๆ',
    macros: { warmth: 68, brightness: 76, space: 66, retro: 52, punch: 54, shimmer: 70, volume: 74, wildness: 46 },
    patch: {
      wave1: 'triangle',
      wave2: 'sawtooth',
      mix1: 0.5,
      mix2: 0.32,
      detune: 11,
      sub: 0.3,
      shimmer: 0.55,
      shimmerOctave: 2,
      lfoRate: 5,
      lfoDepth: 6,
      attack: 0.03,
      decay: 0.4,
      sustain: 0.6,
      release: 0.6,
      cutoff: 0.95,
      q: 0.7,
      reverb: 1,
      delay: 1,
      chorus: 1,
      delayTime: 0.38,
    },
  }),
  makePreset({
    id: 'electric-dream',
    name: 'เปียโนไฟฟ้าในฝัน',
    inspiredBy: 'แรงบันดาลใจจากห้องบอลรูมกำมะหยี่และวิทยุตอนดึก',
    category: 'คีย์บอร์ด',
    tags: ['ฝัน ๆ', 'คีย์บอร์ด', 'คลาสสิก'],
    color: '#FFC56B',
    vibe: 'เปียโนไฟฟ้านุ่ม ๆ ขอบเสียงเรือง ๆ',
    macros: { warmth: 74, brightness: 54, space: 58, retro: 66, punch: 48, shimmer: 38, volume: 74, wildness: 30 },
    patch: {
      wave1: 'triangle',
      wave2: 'sawtooth',
      mix1: 0.56,
      mix2: 0.22,
      detune: 6,
      sub: 0.28,
      shimmer: 0.24,
      shimmerOctave: 2,
      lfoRate: 4.7,
      lfoDepth: 4,
      attack: 0.018,
      decay: 0.55,
      sustain: 0.5,
      release: 0.55,
      cutoff: 0.85,
      q: 0.65,
      reverb: 1,
      delay: 0.8,
      chorus: 0.9,
      delayTime: 0.36,
    },
  }),
];

export function getPresetById(presetId: string, customPresets: Preset[] = []): Preset {
  return (
    [...customPresets, ...ICONIC_PRESETS].find((preset) => preset.id === presetId) ??
    ICONIC_PRESETS[0]
  );
}

export function clonePreset(preset: Preset): Preset {
  return deepClone(preset);
}

const DESIGN_BASES: Array<{
  keywords: string[];
  baseId: string;
  noun: string;
  adjective: string;
  category: string;
}> = [
  { keywords: ['808', 'trap', 'sub bass', 'bassline', 'bass', 'drill', 'hip hop', 'hip-hop', 'ทรป', 'เบส'], baseId: 'trap-808', noun: 'เบส 808', adjective: 'หนักแน่น', category: 'เบส' },
  { keywords: ['funk', 'funky', 'slap', 'groove', 'ฟังก์'], baseId: 'funky-bass', noun: 'เบสยางยืด', adjective: 'ฟังก์', category: 'เบส' },
  { keywords: ['acid', 'rave', 'squelch', 'aggressive', 'wild', 'dirty', 'distorted', 'เอซิด', 'เรฟ', 'ดุ'], baseId: 'acid-rave', noun: 'ลีดเอซิด', adjective: 'ดุ', category: 'ลีด' },
  { keywords: ['strings', 'orchestra', 'cinematic', 'epic', 'film', 'สตริงส์', 'หนัง'], baseId: 'cinematic-strings', noun: 'สตริงส์', adjective: 'ยิ่งใหญ่', category: 'แพด' },
  { keywords: ['pad', 'ambient', 'ethereal', 'dreamy', 'dream', 'floating', 'space', 'lush', 'cloud', 'แพด', 'ฝัน', 'แอมเบียนต์'], baseId: 'dream-pad', noun: 'แพดซินธ์', adjective: 'ฝัน ๆ', category: 'แพด' },
  { keywords: ['bell', 'glass', 'crystal', 'sparkle', 'twinkle', 'กระดิ่ง', 'แก้ว', 'ประกาย'], baseId: 'glass-bells', noun: 'กระดิ่งแก้ว', adjective: 'ใสวิบวับ', category: 'คีย์บอร์ด' },
  { keywords: ['pluck', 'arp', 'arpeggio', 'plucky', 'bouncy', 'พลัค', 'อาร์ป'], baseId: 'neon-arp', noun: 'พลัคอาร์ป', adjective: 'นีออน', category: 'พลัค' },
  { keywords: ['lo-fi', 'lofi', 'rainy', 'jazz', 'cozy', 'cosy', 'study', 'chill', 'vintage keys', 'โลไฟล์', 'ฝน', 'ชิล'], baseId: 'lofi-keys', noun: 'คีย์ไฟฟ้า', adjective: 'โลไฟล์', category: 'คีย์บอร์ด' },
  { keywords: ['future', 'colourful', 'colorful', 'candy', 'pop keys', 'festival', 'ฟิวเจอร์'], baseId: 'future-keys', noun: 'คีย์ฟิวเจอร์', adjective: 'สีสันสดใส', category: 'คีย์บอร์ด' },
  { keywords: ['lead', '80s', 'eighties', 'retro', 'synthwave', 'analog', 'analogue', 'neon', 'weeknd', 'ลีด', 'ซินธ์เวฟ', 'เรโทร', 'วินเทจ'], baseId: 'weeknd-lead', noun: 'ลีดอะนาล็อก', adjective: 'นีออน', category: 'ลีด' },
  { keywords: ['electric piano', 'keys', 'piano', 'rhodes', 'warm keys', 'soft keys', 'เปียโน', 'คีย์บอร์ด'], baseId: 'electric-dream', noun: 'เปียโนไฟฟ้า', adjective: 'กำมะหยี่', category: 'คีย์บอร์ด' },
];

const MODIFIERS: Array<{
  keywords: string[];
  deltas: Partial<MacroValues>;
  patch?: Partial<SynthPatch>;
}> = [
  { keywords: ['dreamy', 'dream', 'ethereal', 'floating', 'lush', 'ambient', 'cloud', 'ฝัน', 'แอมเบียนต์', 'ล่องลอย'], deltas: { space: 16, shimmer: 10, brightness: 2, punch: -8 } },
  { keywords: ['warm', 'cosy', 'cozy', 'soft', 'gentle', 'vintage', 'analog', 'analogue', 'อบอุ่น', 'นุ่ม', 'วินเทจ', 'อะนาล็อก'], deltas: { warmth: 12, brightness: -8, retro: 6, wildness: -6 } },
  { keywords: ['bright', 'sparkly', 'sparkle', 'airy', 'glass', 'crystal', 'sunny', 'สว่าง', 'ใส', 'ประกาย'], deltas: { brightness: 14, shimmer: 14, warmth: -4 } },
  { keywords: ['dark', 'moody', 'sad', 'midnight', 'night', 'mysterious', 'มืด', 'เศร้า', 'เหงา', 'กลางคืน'], deltas: { brightness: -16, warmth: 8, space: 10, retro: 4 } },
  { keywords: ['80s', 'retro', 'synthwave', 'vintage', 'weeknd', 'chorus', 'ซินธ์เวฟ', 'เรโทร'], deltas: { retro: 16, brightness: 2 }, patch: { detune: 12, chorus: 1.1 } },
  { keywords: ['punchy', 'punch', 'pluck', 'snappy', 'tight', 'staccato', 'กระแทก', 'คม'], deltas: { punch: 16, brightness: 6 }, patch: { attack: 0.006, decay: 0.2, release: 0.22 } },
  { keywords: ['wild', 'aggressive', 'acid', 'dirty', 'gritty', 'rave', 'hard', 'ดุ', 'แตก', 'เอซิด'], deltas: { wildness: 20, punch: 8, brightness: 4 } },
  { keywords: ['big', 'huge', 'wide', 'epic', 'cinematic', 'ใหญ่', 'กว้าง'], deltas: { space: 14, shimmer: 8, volume: 2 } },
  { keywords: ['slow', 'evolving', 'padlike', 'ช้า'], deltas: { punch: -10, space: 10 }, patch: { attack: 0.4, release: 1 } },
  { keywords: ['bass', 'deep', 'sub', '808', 'heavy', 'เบส', 'ลึก', 'หนัก'], deltas: { warmth: 10, brightness: -10, punch: 8 }, patch: { sub: 0.65 } },
];

export function designSoundFromPrompt(prompt: string): { preset: Preset; summary: string } {
  const text = prompt.trim();
  const lower = text.toLowerCase();
  const hash = hashString(text || 'custom-sound');
  const baseHit =
    DESIGN_BASES.find((item) => item.keywords.some((keyword) => lower.includes(keyword))) ??
    DESIGN_BASES[hash % DESIGN_BASES.length];
  const base = ICONIC_PRESETS.find((preset) => preset.id === baseHit.baseId) ?? ICONIC_PRESETS[0];
  const preset = clonePreset(base);
  const macros: MacroValues = { ...base.macros };
  const patch: SynthPatch = { ...base.patch };
  let touched = 0;

  for (const modifier of MODIFIERS) {
    if (!modifier.keywords.some((keyword) => lower.includes(keyword))) continue;
    touched += 1;
    for (const macro of MACRO_IDS) {
      const delta = modifier.deltas[macro];
      if (typeof delta === 'number') macros[macro] = clamp(macros[macro] + delta, 0, 100);
    }
    if (modifier.patch) Object.assign(patch, modifier.patch);
  }

  if (/weeknd|after hours|is there someone|เดอะวีกเอนด์/.test(lower)) {
    macros.retro = Math.max(macros.retro, 72);
    macros.space = Math.max(macros.space, lower.includes('pad') || lower.includes('dream') || lower.includes('แพด') || lower.includes('ฝัน') ? 82 : 58);
    macros.shimmer = Math.max(macros.shimmer, 48);
    patch.detune = Math.max(patch.detune, 10);
    patch.lfoDepth = Math.max(patch.lfoDepth, 6);
  }
  if (/lofi|lo-fi|rainy|โลไฟล์|ฝน/.test(lower)) {
    macros.warmth = Math.max(macros.warmth, 80);
    macros.brightness = Math.min(macros.brightness, 48);
    macros.punch = Math.min(macros.punch, 40);
  }
  if (/bass|808|เบส/.test(lower) && !/lead|pad|keys|ลีด|แพด|คีย์/.test(lower)) {
    macros.warmth = Math.max(macros.warmth, 82);
    macros.brightness = Math.min(macros.brightness, 44);
  }

  const prefix =
    (['dreamy', 'ethereal', 'lush', 'ฝัน'].some((word) => lower.includes(word)) && 'ฝัน ๆ') ||
    (['warm', 'cosy', 'cozy', 'อบอุ่น'].some((word) => lower.includes(word)) && 'อบอุ่น') ||
    (['dark', 'moody', 'midnight', 'night', 'มืด', 'กลางคืน'].some((word) => lower.includes(word)) && 'ยามค่ำคืน') ||
    (['bright', 'glass', 'crystal', 'sparkle', 'สว่าง', 'ประกาย'].some((word) => lower.includes(word)) && 'เป็นประกาย') ||
    (['retro', '80s', 'vintage', 'synthwave', 'เรโทร', 'วินเทจ'].some((word) => lower.includes(word)) && 'ย้อนยุค') ||
    (['wild', 'dirty', 'aggressive', 'rave', 'acid', 'ดุ', 'เอซิด'].some((word) => lower.includes(word)) && 'สุดดุ') ||
    (['epic', 'cinematic', 'big', 'ใหญ่'].some((word) => lower.includes(word)) && 'ยิ่งใหญ่') ||
    (['funky', 'groove', 'ฟังก์'].some((word) => lower.includes(word)) && 'ฟังก์') ||
    baseHit.adjective;

  const name = `${baseHit.noun}${prefix}`;
  preset.id = `ai-${hash.toString(36)}`;
  preset.name = name;
  preset.inspiredBy = `ออกแบบโดย AI ออกแบบเสียงของคุณ · “${text.length > 54 ? `${text.slice(0, 52)}…` : text}”`;
  preset.category = baseHit.category;
  preset.tags = ['AI ออกแบบ', baseHit.category, baseHit.adjective];
  preset.vibe = `เสียงใหม่ที่สร้างจากไอเดียของคุณ ${touched > 1 ? 'ปรับปุ่มหลายตัวเพื่อเพิ่มเอกลักษณ์' : 'ตั้งปุ่มทั้ง 8 ตัวเรียบร้อยแล้ว'}`;
  preset.macros = macros;
  preset.patch = patch;
  preset.custom = true;

  const summary = `โหลด “${name}” แล้ว · ความอุ่น ${Math.round(macros.warmth)} · ความสว่าง ${Math.round(macros.brightness)} · ความก้อง ${Math.round(macros.space)} · วินเทจ ${Math.round(macros.retro)}`;
  return { preset, summary };
}

export const AI_SOUND_SUGGESTIONS = [
  'ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd',
  'คีย์โลไฟล์อบอุ่นสำหรับวันฝนตก',
  'ลีดซินธ์เวฟยุค 80s คม ๆ',
  'เบส 808 หนักแน่นลึก ๆ',
  'กระดิ่งแก้วใสเป็นประกาย',
];
