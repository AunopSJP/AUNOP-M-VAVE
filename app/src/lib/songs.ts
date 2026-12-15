import type { Song, SongStep } from './types';
import {
  buildSongStep,
  canonicalChordSymbol,
  parseChord,
  transposeChord,
} from './music';
import { hashString } from './utils';

function createTemplate(
  config: Omit<Song, 'steps' | 'source'> & { chords: string[]; customTips?: Record<number, string> },
): Song {
  const { chords, customTips, ...rest } = config;
  const steps: SongStep[] = chords.map((chord, index) => buildSongStep(chord, 4, customTips?.[index]));
  return { ...rest, steps, source: 'template' };
}

export const SONG_TEMPLATES: Song[] = [
  createTemplate({
    id: 'midnight-rain',
    title: 'ฝนเที่ยงคืน',
    subtitle: 'บัลลาดเศร้า · 8 คอร์ด',
    vibe: 'หน้าต่างยามฝนตก',
    genre: 'บัลลาดเศร้า',
    bpm: 74,
    difficulty: 1,
    keyName: 'A minor',
    color: '#FF8577',
    description: 'เพลงช้า ๆ อบอุ่นแบบคืนฝนตก กดแต่ละคอร์ดค้างไว้หนึ่งห้อง แล้วฟังคอร์ดสุดท้ายที่โน้มกลับบ้าน',
    moodNote: 'ที่ฟังดูเศร้าซึ้งเพราะ A ไมเนอร์กับ D ไมเนอร์มีโน้ตตัวที่สามต่ำลงครึ่งเสียง และ E7 ดึงหูให้กลับไปหา A',
    chords: ['Am7', 'Fmaj7', 'Cmaj7', 'G', 'Am7', 'Fmaj7', 'Dm7', 'E7'],
    customTips: {
      0: 'เริ่มจากนิ้วโป้งที่ A ค่อย ๆ เพิ่ม C, E และ G ทีละตัว ไม่ต้องรีบ',
      1: 'F เมเจอร์ 7 ให้เสียงเรือง ๆ ฝัน ๆ สังเกตว่ามือแค่เลื่อนไปทางซ้ายหนึ่งคีย์',
      3: 'G คือจุดพักที่สว่างสดใส ก่อนลูปจะเริ่มใหม่',
      7: 'E7 ตั้งใจให้รู้สึกกระสับกระส่าย มันชี้หูกลับไปที่คอร์ดแรกเลย',
    },
  }),
  createTemplate({
    id: 'neon-horizon',
    title: 'ขอบฟ้านีออน',
    subtitle: 'ซินธ์เวฟ · 8 คอร์ด',
    vibe: 'ขับรถกลางคืน',
    genre: 'ซินธ์เวฟ',
    bpm: 104,
    difficulty: 1,
    keyName: 'A minor',
    color: '#77E8FF',
    description: 'สี่คอร์ด สองรอบ พลังขับรถกลางคืนไม่รู้จบ ลูปแรกที่สมบูรณ์แบบสำหรับ SMK-25 II ของคุณ',
    moodNote: 'คอร์ดไมเนอร์ให้ความรู้สึกเท่ ๆ แบบหนัง ส่วน C กับ G เพิ่มประกายนีออนเป็นระยะ',
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
    customTips: {
      0: 'นิ้วโป้งที่ A นิ้วกลางที่ C นิ้วก้อยที่ E จำท่ามือนี้ไว้แล้วเลื่อนลงไปสำหรับ F',
      2: 'C เมเจอร์สว่างและมั่นคง เหมือนยกขึ้นเล็กน้อยหลังจาก F',
      3: 'G สร้างแรงส่ง ให้มันพาคุณกลับไปที่ A ไมเนอร์',
    },
  }),
  createTemplate({
    id: 'sunday-coffee',
    title: 'กาแฟวันอาทิตย์',
    subtitle: 'โลไฟล์ชิล ๆ · 8 คอร์ด',
    vibe: 'เช้าช้า ๆ',
    genre: 'โลไฟล์ชิล ๆ',
    bpm: 82,
    difficulty: 1,
    keyName: 'C major',
    color: '#FFC56B',
    description: 'คอร์ดเซเว่นแนวจ๊าซอบอุ่น ฟังเหมือนแสงแดดส่องเข้ามาทางหน้าต่างครัว',
    moodNote: 'ที่ฟังดูอบอุ่นผ่อนคลายเพราะคอร์ดเมเจอร์ 7 และไมเนอร์ 7 ทำให้ขอบเสียงนุ่มเบลอ ไม่มีอะไรเร่งรีบ',
    chords: ['Dm7', 'G7', 'Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Cmaj9'],
    customTips: {
      0: 'D ไมเนอร์ 7: นิ้วโป้งที่ D จากนั้น F, A และ C กดนุ่ม ๆ สม่ำเสมอจะดีมาก',
      1: 'G7 ค่อนข้างกระสับกระส่าย ทำให้ Cmaj7 ฟังเหมือนได้กลับบ้าน',
      6: 'สังเกตว่า Cmaj7 ฟังดูนิ่งสบาย หายใจลึก ๆ ก่อนเสียงประกายสุดท้าย',
    },
  }),
  createTemplate({
    id: 'paper-planes',
    title: 'เครื่องบินกระดาษ',
    subtitle: 'ป็อปสดใส · 8 คอร์ด',
    vibe: 'บ่ายแดดจ้า',
    genre: 'ป็อปสดใส',
    bpm: 100,
    difficulty: 1,
    keyName: 'C major',
    color: '#D6FF63',
    description: 'สี่คอร์ดที่อยู่เบื้องหลังเพลงป็อปฮิตนับไม่ถ้วน เสิร์ฟมาแบบสดใสรับแดด',
    moodNote: 'คอร์ดเมเจอร์ทำให้เพลงสนุกและโปร่ง และการไล่ F → G ช่วงท้ายให้ความรู้สึกเหมือนกำลังทะยานขึ้น',
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
    customTips: {
      0: 'C เมเจอร์ใช้สามคีย์ง่าย ๆ: C, E และ G นิ้วโป้ง นิ้วกลาง นิ้วก้อย',
      1: 'G ใช้ท่ามือเดิม แค่เลื่อนไปทางขวานิดหน่อย',
      6: 'F → G คือจังหวะยกขึ้นสุดคลาสสิก ลองกดแรงขึ้นอีกนิดได้เลย',
    },
  }),
  createTemplate({
    id: 'golden-hour',
    title: 'ชั่วโมงทอง',
    subtitle: 'ฟีลกู๊ด · 8 คอร์ด',
    vibe: 'แสงอุ่น ๆ',
    genre: 'ฟีลกู๊ด',
    bpm: 112,
    difficulty: 2,
    keyName: 'G major',
    color: '#FFAE72',
    description: 'ความก้าวหน้าที่กว้างและอบอุ่น เติมคอร์ดเซเว่นเข้ามาให้นิ้วได้ฝึกแบบนุ่ม ๆ',
    moodNote: 'เริ่มที่ G ให้ความรู้สึกเหมือนฐานที่มั่น ส่วน Em7 เพิ่มเงา bittersweet ก่อน C จะเปิดท้องฟ้าให้สว่างอีกครั้ง',
    chords: ['G', 'D', 'Em7', 'C', 'G', 'D', 'Cadd9', 'D'],
    customTips: {
      2: 'Em7: นิ้วโป้งที่ E จากนั้น G, B และ D ทำให้เสียงลื่นไหลต่อเนื่อง',
      6: 'Cadd9 เพิ่มประกายเล็ก ๆ ด้านบน ลองฟังเสียง D สูง ๆ',
    },
  }),
  createTemplate({
    id: 'afterglow',
    title: 'แสงอาทิตย์อัสดง',
    subtitle: 'ดรีมป็อป · 8 คอร์ด',
    vibe: 'เมฆบาง ๆ สงบ ๆ',
    genre: 'ดรีมป็อป',
    bpm: 88,
    difficulty: 2,
    keyName: 'C major',
    color: '#B8A1FF',
    description: 'คอร์ดเซเว่นนุ่ม ๆ ลอย ๆ โค้งผ่าน E ไมเนอร์อย่างอ่อนโยน กดค้างยาว ๆ แล้วปล่อยให้เสียงเบลอรวมกัน',
    moodNote: 'คอร์ดเมเจอร์ 7 เป็นประกาย และ A ไมเนอร์ 7 เติมความ bittersweet ทำให้ฝัน ๆ มากกว่าแค่ความสุขล้วน ๆ',
    chords: ['Cmaj7', 'Am7', 'Fmaj7', 'G', 'Cmaj7', 'Em7', 'Fmaj7', 'G'],
    customTips: {
      0: 'Cmaj7: C, E, G และ B ตัว B ด้านบนคือส่วนผสมที่ทำให้ฝัน ๆ',
      4: 'กลับมาที่คอร์ดฝัน ๆ อีกครั้ง คราวนี้ลองกดเบาลงอีกนิด',
    },
  }),
];

export function getSongById(id: string): Song {
  return SONG_TEMPLATES.find((song) => song.id === id) ?? SONG_TEMPLATES[0];
}

const GENRE_MAP: Array<{
  id: string;
  keywords: string[];
  genre: string;
  label: string;
  bpm: number;
  color: string;
  noun: string;
}> = [
  { id: 'synthwave', keywords: ['synthwave', '80s', 'eighties', 'retro wave', 'electro', 'arcade', 'ซินธ์เวฟ', 'เรโทร', 'ยุค 80'], genre: 'ซินธ์เวฟ', label: 'ซินธ์เวฟ', bpm: 104, color: '#77E8FF', noun: 'ไนต์ไดรฟ์' },
  { id: 'lofi', keywords: ['lo-fi', 'lofi', 'chill', 'study', 'cozy', 'cosy', 'jazz', 'coffee', 'โลไฟล์', 'ชิล', 'กาแฟ', 'อ่านหนังสือ'], genre: 'โลไฟล์ชิล ๆ', label: 'โลไฟล์ชิล ๆ', bpm: 82, color: '#FFC56B', noun: 'วันอาทิตย์' },
  { id: 'sad', keywords: ['sad', 'heartbreak', 'melancholy', 'lonely', 'ballad', 'cry', 'bittersweet', 'rainy', 'เศร้า', 'เหงา', 'อกหัก', 'ฝน', 'ช้า'], genre: 'บัลลาดเศร้า', label: 'บัลลาดเศร้า', bpm: 74, color: '#FF8577', noun: 'บัลลาด' },
  { id: 'trap', keywords: ['trap', '808', 'hip hop', 'hip-hop', 'drill', 'ทรป'], genre: 'ทรปโซล', label: 'ทรปโซล', bpm: 136, color: '#FF8B7B', noun: 'หลังเที่ยงคืน' },
  { id: 'house', keywords: ['house', 'dance', 'club', 'edm', 'rave', 'techno', 'เฮาส์', 'เต้น', 'คลับ'], genre: 'เฮาส์', label: 'เฮาส์', bpm: 122, color: '#B8A1FF', noun: 'แสงคลับ' },
  { id: 'dream', keywords: ['dream', 'dreamy', 'ambient', 'pad', 'ethereal', 'floating', 'space', 'after hours', 'ฝัน', 'แอมเบียนต์', 'แพด', 'ลอย'], genre: 'ดรีมป็อป', label: 'ดรีมป็อป', bpm: 88, color: '#B8A1FF', noun: 'คลาวด์ไนน์' },
  { id: 'rock', keywords: ['rock', 'indie', 'guitar', 'garage', 'band', 'ร็อก', 'อินดี้', 'กีตาร์'], genre: 'อินดี้ร็อก', label: 'อินดี้ร็อก', bpm: 118, color: '#FFC56B', noun: 'ถนนโล่ง' },
  { id: 'pop', keywords: ['pop', 'happy', 'sunny', 'summer', 'bright', 'upbeat', 'danceable', 'feel good', 'ป็อป', 'สดใส', 'สนุก', 'มีความสุข'], genre: 'ป็อปสดใส', label: 'ป็อปสดใส', bpm: 100, color: '#D6FF63', noun: 'ท้องฟ้ากระดาษ' },
];

const MINOR_POOLS = [
  ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
  ['Am7', 'Fmaj7', 'Cmaj7', 'G', 'Am7', 'Fmaj7', 'Dm7', 'E7'],
  ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'B7'],
  ['Dm7', 'G7', 'Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'E7'],
];

const MAJOR_POOLS = [
  ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
  ['G', 'D', 'Em7', 'C', 'G', 'D', 'Cadd9', 'D'],
  ['Cmaj7', 'Am7', 'Fmaj7', 'G', 'Cmaj7', 'Em7', 'Fmaj7', 'G'],
  ['F', 'C', 'G', 'Am', 'F', 'C', 'G', 'G'],
];

const DESCRIPTOR_WORDS: Array<{ keywords: string[]; word: string }> = [
  { keywords: ['dreamy', 'dream', 'ethereal', 'ambient', 'ฝัน', 'แอมเบียนต์'], word: 'ฝัน ๆ' },
  { keywords: ['sad', 'heartbreak', 'melancholy', 'lonely', 'rainy', 'เศร้า', 'เหงา', 'ฝน'], word: 'ยามฝนตก' },
  { keywords: ['night', 'midnight', 'late', 'dark', 'moody', 'คืน', 'มืด', 'กลางคืน'], word: 'ยามค่ำคืน' },
  { keywords: ['sunny', 'summer', 'happy', 'bright', 'สดใส', 'สนุก', 'แดด'], word: 'แดดจ้า' },
  { keywords: ['retro', '80s', 'vintage', 'synthwave', 'เรโทร', 'ซินธ์เวฟ'], word: 'นีออน' },
  { keywords: ['cosy', 'cozy', 'warm', 'soft', 'อบอุ่น', 'นุ่ม'], word: 'อบอุ่น' },
  { keywords: ['epic', 'cinematic', 'big', 'ยิ่งใหญ่'], word: 'ภาพยนตร์' },
  { keywords: ['funky', 'groovy', 'dance', 'ฟังก์', 'เต้น'], word: 'ไฟฟ้า' },
];

function extractProgression(prompt: string): string[] {
  const cleaned = prompt.replace(/https?:\/\/\S+/g, ' ').replace(/[()[\]{}"']/g, ' ');
  const tokens = cleaned
    .split(/[\s,;|/→>-]+/)
    .map((token) => token.replace(/^[.:]+|[.:!?]+$/g, ''))
    .filter(Boolean);
  const chordRegex = /^[A-G][#b]?(?:maj7|maj9|m7|m9|add9|madd9|sus4|sus2|dim|aug|m6|m|7sus4|7|6|5)?(?:\/[A-G][#b]?)?$/;
  let current: string[] = [];
  let best: string[] = [];
  for (const token of tokens) {
    const fixed = token.charAt(0).toUpperCase() + token.slice(1);
    if (chordRegex.test(fixed)) {
      current.push(fixed);
      if (current.length > best.length) best = [...current];
    } else {
      current = [];
    }
  }
  if (best.length < 2) return [];
  return best.map((chord) => canonicalChordSymbol(chord));
}

function cleanPlainTitle(prompt: string): string {
  const stripped = prompt
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^(make|create|generate|play|give me|write|compose|สร้าง|แต่ง|เล่น)\s*/i, '')
    .replace(/\b(song|track|tune|melody|chord progression|progression)\b/gi, '')
    .replace(/เพลง|ทำนอง|คอร์ด/g, '')
    .replace(/\b(in the style of|like|inspired by)\b/gi, '')
    .replace(/แบบ|เหมือน|สไตล์/g, '')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped) return '';
  return stripped.split(' ').slice(0, 5).join(' ');
}

export function generateSongFromPrompt(prompt: string): Song {
  const text = prompt.trim();
  const lower = text.toLowerCase();
  const isUrl = /^https?:\/\//i.test(text) || /youtube\.com|youtu\.be/i.test(text);
  const hash = hashString(text || 'keywave');

  const genreHit =
    GENRE_MAP.find((item) => item.keywords.some((keyword) => lower.includes(keyword))) ??
    GENRE_MAP[hash % GENRE_MAP.length];

  const sadWords = ['sad', 'heartbreak', 'melancholy', 'lonely', 'cry', 'bittersweet', 'dark', 'moody', 'minor', 'rain', 'after hours', 'night', 'เศร้า', 'เหง้า', 'อกหัก', 'มืด', 'ฝน', 'คืน'];
  const explicitMinor = /\bminor\b|\bmin\b|\bm\b|ไมเนอร์/.test(lower);
  const explicitMajor = /\bmajor\b|\bmaj\b|เมเจอร์/.test(lower);
  let minor = explicitMinor || (!explicitMajor && (sadWords.some((word) => lower.includes(word)) || ['sad', 'trap', 'rock'].includes(genreHit.id) || (hash % 2 === 1 && !['pop'].includes(genreHit.id))));

  // If someone writes "in C major" or "in D minor", respect the explicit mode.
  const keyMatch = /\bin\s+[A-G][#b]?\s+(major|minor)\b|คีย์\s*[A-G][#b]?\s*(major|minor|เมเจอร์|ไมเนอร์)?/i.exec(text);
  if (keyMatch) {
    const modeWord = (keyMatch[1] ?? keyMatch[2] ?? '').toLowerCase();
    if (modeWord) minor = modeWord === 'minor' || modeWord === 'ไมเนอร์';
  }
  if (explicitMajor && !explicitMinor) minor = false;

  const promptChords = extractProgression(text);
  const keyRoot = /\bin\s+([A-G][#b]?)\s+(?:major|minor)\b|คีย์\s*([A-G][#b]?)/i.exec(text);
  let chords: string[];
  if (promptChords.length >= 2) {
    chords = [...promptChords];
    while (chords.length < 8) chords.push(...promptChords);
    chords = chords.slice(0, 8);
  } else if (keyRoot) {
    // Respect an explicit key: build a diatonic-flavoured loop on that tonic and transpose it.
    const targetPc = parseChord(keyRoot[1] ?? keyRoot[2]).rootPc;
    const base = minor
      ? ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E7']
      : ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'];
    const diff = ((targetPc - parseChord(base[0]).rootPc) % 12 + 12) % 12;
    chords = base.map((chord) => transposeChord(chord, diff));
  } else {
    const pool = minor ? MINOR_POOLS : MAJOR_POOLS;
    chords = [...pool[hash % pool.length]];
  }

  // If the user supplied chord symbols, let the first chord decide the mood when no mode was stated.
  if (promptChords.length >= 2 && !explicitMajor && !explicitMinor) {
    minor = ['minor', 'm7', 'm9', 'm6', 'madd9', 'dim'].includes(parseChord(chords[0]).quality.key);
  }

  let title = '';
  const descriptor = DESCRIPTOR_WORDS.find((item) => item.keywords.some((keyword) => lower.includes(keyword)))?.word;
  if (isUrl) {
    title = `${descriptor ?? genreHit.label} สเก็ตช์`;
  } else if (promptChords.length >= 2) {
    title = 'ไอเดียคอร์ดของฉัน';
  } else if (descriptor && text.length <= 42) {
    title = `${genreHit.noun}${descriptor}`;
  } else if (lower.includes('like') || lower.includes('style') || lower.includes('inspired') || lower.includes('แบบ') || lower.includes('สไตล์')) {
    title = `${genreHit.noun} สเก็ตช์`;
  } else {
    const plain = cleanPlainTitle(text);
    title = plain && plain.split(' ').length <= 5 && text.length <= 42 ? plain : `${genreHit.label} สเก็ตช์`;
  }

  const tonicName = parseChord(chords[0]).rootName;
  const keyName = `${tonicName} ${minor ? 'minor' : 'major'}`;
  const steps = chords.map((chord) => buildSongStep(chord, 4));
  return {
    id: `ai-${hash.toString(36)}`,
    title,
    subtitle: `AI สเก็ตช์ · ${genreHit.label} · 8 คอร์ด`,
    vibe: minor ? 'ขรึม ๆ แบบหนัง' : 'สดใสมีชีวิตชีวา',
    genre: genreHit.label,
    bpm: genreHit.bpm,
    difficulty: steps.some((step) => step.notes.length > 3) ? 2 : 1,
    keyName,
    color: genreHit.color,
    description: 'โน้ตและคอร์ด 8 ท่อนที่สร้างจากไอเดียของคุณ ทุกคอร์ดพอดีกับคีย์บอร์ด 25 คีย์ พร้อมฝึกได้ทันที',
    moodNote: minor
      ? 'ที่ฟังดูเศร้าซึ้งเพราะคอร์ดวนกลับมาที่คอร์ดหลักไมเนอร์ โน้ตตัวกลางที่ต่ำลงทำให้รู้สึกเจ็บ ๆ หวาน ๆ'
      : 'ที่ฟังดูสดใสเพราะคอร์ดคลี่คลายเข้าหาเมเจอร์ที่สว่างและเปิดกว้าง ฟังแล้วอยากฮัมตาม',
    steps,
    source: 'ai',
  };
}

export const SONG_LIBRARY_COPY = {
  eyebrow: 'ฝึกเล่น',
  imports: ['ไฟล์ MIDI', 'ชื่อเพลง', 'ลิงก์ YouTube'],
} as const;
