import type { DrumInstrument, Groove } from './types';

export interface DrumPadDef {
  instrument: DrumInstrument;
  label: string;
  color: string;
  midiNote: number;
}

/** Matches the SMK-25 II pads as used by the community Mixxx mapping (notes 40–43 / 48–51). */
export const DRUM_PAD_DEFS: DrumPadDef[] = [
  { instrument: 'kick', label: 'กระเดื่อง', color: '#FF7D6B', midiNote: 40 },
  { instrument: 'snare', label: 'สแนร์', color: '#FFB56B', midiNote: 41 },
  { instrument: 'clap', label: 'แคลป', color: '#FF8FB8', midiNote: 42 },
  { instrument: 'hat', label: 'ฉาบปิด', color: '#77E8FF', midiNote: 43 },
  { instrument: 'openhat', label: 'ฉาบเปิด', color: '#D6FF63', midiNote: 48 },
  { instrument: 'rim', label: 'ขอบกลอง', color: '#7BF0C8', midiNote: 49 },
  { instrument: 'tom', label: 'ทอม', color: '#B8A1FF', midiNote: 50 },
  { instrument: 'crash', label: 'แครช', color: '#F2F5EC', midiNote: 51 },
];

export const PAD_COLORS = ['#FF8577', '#FFC56B', '#D6FF63', '#7BF0C8', '#77E8FF', '#B8A1FF', '#FF8FB8', '#F2F5EC'];

export const GROOVES: Groove[] = [
  {
    id: 'synthwave',
    name: 'ซินธ์เวฟ',
    blurb: 'กระเดื่องทุบทุกจังหวะ สแนร์ก้องแบบเกต และเสียงชีพจรนีออน',
    accent: '#77E8FF',
    swing: 0,
    steps: {
      kick: [0, 4, 8, 12],
      snare: [4, 12],
      clap: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openhat: [2, 6, 10, 14],
      rim: [],
      tom: [14, 15],
      crash: [0],
    },
  },
  {
    id: 'pop',
    name: 'ป็อป',
    blurb: 'กระเดื่องเด้งใส ๆ พร้อมจังหวะหลังตรงสะอาด',
    accent: '#D6FF63',
    swing: 0,
    steps: {
      kick: [0, 3, 8, 10],
      snare: [4, 12],
      clap: [12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openhat: [6, 14],
      rim: [7],
      tom: [15],
      crash: [0],
    },
  },
  {
    id: 'hiphop',
    name: 'ฮิปฮอป',
    blurb: 'กระเดื่องโยกช้า ๆ พร้อมฉาบสิบหกชมพูคมกริบ',
    accent: '#FF8577',
    swing: 0.14,
    steps: {
      kick: [0, 7, 10],
      snare: [4, 12],
      clap: [4, 12],
      hat: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15],
      openhat: [14],
      rim: [9],
      tom: [],
      crash: [0],
    },
  },
  {
    id: 'lofi',
    name: 'โลไฟล์',
    blurb: 'กลองนุ่ม ๆ โยก ๆ เหมือนเปิดแผ่นเสียงเก่า',
    accent: '#FFC56B',
    swing: 0.22,
    steps: {
      kick: [0, 6, 8],
      snare: [4, 12],
      clap: [],
      hat: [2, 6, 10, 14],
      openhat: [11],
      rim: [7, 15],
      tom: [],
      crash: [],
    },
  },
];

export function getGroove(id: string): Groove {
  return GROOVES.find((groove) => groove.id === id) ?? GROOVES[0];
}

export function padIndexFromMidi(note: number): number | null {
  const direct = DRUM_PAD_DEFS.findIndex((def) => def.midiNote === note);
  if (direct >= 0) return direct;
  if (note >= 36 && note <= 39) return note - 36;
  if (note >= 44 && note <= 47) return note - 44 + 4;
  return null;
}
