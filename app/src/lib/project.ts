import type { Clip, Project, Track, TrackKind } from './types';
import { NOTE_NAMES } from './music';

export interface TrackMeta {
  name: string;
  color: string;
  icon: string;
  description: string;
}

export const TRACK_META: Record<TrackKind, TrackMeta> = {
  drums: { name: 'กลอง', color: '#FF7D6B', icon: 'drums', description: 'กระเดื่อง สแนร์ ฉาบ และแคลป แพดทั้ง 8 ของคุณเล่นชุดกลองนี้' },
  bass: { name: 'เบส', color: '#D6FF63', icon: 'bass', description: 'โน้ตเสียงต่ำที่เดินตามรากของแต่ละคอร์ด' },
  chords: { name: 'คอร์ด', color: '#77E8FF', icon: 'chords', description: 'คอร์ดอุ่น ๆ ที่คอยประสานเสียงให้แน่นขึ้น' },
  lead: { name: 'ทำนอง', color: '#B8A1FF', icon: 'lead', description: 'ท่อนไตเติ้ลที่ฮัมตามได้ กดคีย์ขณะอัดเสียงเพื่อเพิ่มทำนองของคุณเอง' },
  pad: { name: 'แพด', color: '#FFC56B', icon: 'pad', description: 'คอร์ดยาวนุ่ม ๆ ที่เติมพื้นหลังให้เต็ม' },
  pluck: { name: 'พลัค', color: '#7BF0C8', icon: 'pluck', description: 'โน้ตสั้นเด้ง ๆ เป็นอาร์เพจจิโอพร้อมเสียงเอคโค่' },
  fx: { name: 'เอฟเฟกต์', color: '#FF8FB8', icon: 'sparkle', description: 'เสียงแครชและจังหวะเน้นที่บอกว่ากำลังจะเข้าท่อนใหม่' },
  vox: { name: 'เสียงร้อง', color: '#F2F5EC', icon: 'mic', description: 'ชั้นเสียงสูงนุ่ม ๆ ที่ลอยอยู่เหนือคอร์ด' },
};

export function clipId(): string {
  return `clip_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-2)}`;
}

export function createClip(
  kind: TrackKind,
  startBar: number,
  lengthBars: number,
  label: string,
  variant: 'a' | 'b' = 'a',
  extra?: Partial<Clip>,
): Clip {
  return { id: clipId(), label, kind, startBar, lengthBars, variant, ...extra };
}

export function progressionForKey(rootPc: number, mode: 'major' | 'minor'): string[] {
  const major = (pc: number) => NOTE_NAMES[((pc % 12) + 12) % 12];
  const minor = (pc: number) => `${NOTE_NAMES[((pc % 12) + 12) % 12]}m`;
  if (mode === 'minor') {
    return [minor(rootPc), major(rootPc + 8), major(rootPc + 3), major(rootPc + 10)];
  }
  return [major(rootPc), major(rootPc + 7), minor(rootPc + 9), major(rootPc + 5)];
}

export function repeatChords(chords: string[], bars = 16): string[] {
  if (chords.length === 0) return ['C'];
  return Array.from({ length: bars }, (_, bar) => chords[bar % chords.length]);
}

export function defaultClipLabel(kind: TrackKind, bar: number): string {
  switch (kind) {
    case 'drums':
      return bar < 8 ? 'จังหวะ A' : 'จังหวะ B';
    case 'bass':
      return 'เบสจังหวะหลัก';
    case 'chords':
      return 'คอร์ดนีออน';
    case 'lead':
      return 'ทำนองใหม่';
    case 'pad':
      return 'แพดอุ่น ๆ';
    case 'pluck':
      return 'พลัคเอคโค่';
    case 'fx':
      return 'ประกาย';
    case 'vox':
      return 'เสียงอาห์';
    default:
      return 'คลิป';
  }
}

function createTrack(kind: TrackKind, clips: Clip[]): Track {
  const meta = TRACK_META[kind];
  return {
    id: kind,
    kind,
    name: meta.name,
    color: meta.color,
    icon: meta.icon,
    muted: false,
    volume: 0.8,
    clips,
  };
}

export function createDemoProject(): Project {
  const chords = progressionForKey(9, 'minor'); // A minor: Am F C G
  const tracks: Track[] = [
    createTrack('drums', [
      createClip('drums', 0, 4, 'จังหวะ A', 'a'),
      createClip('drums', 4, 4, 'จังหวะ A', 'a'),
      createClip('drums', 8, 4, 'จังหวะ B', 'b'),
      createClip('drums', 12, 4, 'จังหวะ B', 'b'),
    ]),
    createTrack('bass', [
      createClip('bass', 0, 4, 'เบสจังหวะหลัก', 'a'),
      createClip('bass', 4, 4, 'เบสจังหวะหลัก', 'a'),
      createClip('bass', 8, 4, 'เบสอ็อกเทฟ', 'b'),
      createClip('bass', 12, 4, 'เบสอ็อกเทฟ', 'b'),
    ]),
    createTrack('chords', [
      createClip('chords', 4, 4, 'คอร์ดนีออน', 'a'),
      createClip('chords', 8, 4, 'คอร์ดนีออน', 'a'),
      createClip('chords', 12, 4, 'ยกขึ้นแล้วพลิก', 'b'),
    ]),
    createTrack('lead', [
      createClip('lead', 8, 4, 'ทำนอง A', 'a'),
      createClip('lead', 12, 4, 'ทำนอง B', 'b'),
    ]),
    createTrack('pad', [
      createClip('pad', 0, 4, 'แพดอุ่น ๆ', 'a'),
      createClip('pad', 4, 4, 'แพดอุ่น ๆ', 'a'),
    ]),
    createTrack('pluck', [
      createClip('pluck', 4, 4, 'พลัคเอคโค่', 'a'),
      createClip('pluck', 12, 4, 'พลัคเอคโค่', 'a'),
    ]),
  ];
  return {
    title: 'ไนต์ไดรฟ์ — ไอเดีย 01',
    bpm: 104,
    keyName: 'A minor',
    rootPc: 9,
    mode: 'minor',
    bars: 16,
    grooveId: 'synthwave',
    chords: repeatChords(chords, 16),
    scaleLock: true,
    autoQuantize: true,
    tracks,
  };
}

export function getTrack(project: Project, trackId: string): Track | undefined {
  return project.tracks.find((track) => track.id === trackId);
}

/** Toggles one bar of a track on or off while keeping neighbouring bars grouped into clips. */
export function toggleProjectCell(project: Project, trackId: string, bar: number): Project {
  const tracks = project.tracks.map((track) => {
    if (track.id !== trackId) return track;
    const covering = track.clips.find((clip) => bar >= clip.startBar && bar < clip.startBar + clip.lengthBars);
    if (!covering) {
      const label = track.kind === 'drums' ? (bar < 8 ? 'จังหวะ A' : 'จังหวะ B') : defaultClipLabel(track.kind, bar);
      const variant: 'a' | 'b' = track.kind === 'drums' && bar >= 8 ? 'b' : 'a';
      return {
        ...track,
        clips: [...track.clips, createClip(track.kind, bar, 1, label, variant)].sort((a, b) => a.startBar - b.startBar),
      };
    }
    const end = covering.startBar + covering.lengthBars;
    const nextClips: Clip[] = [];
    for (const clip of track.clips) {
      if (clip.id !== covering.id) {
        nextClips.push(clip);
        continue;
      }
      if (clip.startBar === bar && end - 1 === bar) continue; // remove a one-bar clip
      if (clip.startBar === bar) {
        nextClips.push({ ...clip, id: clipId(), startBar: bar + 1, lengthBars: clip.lengthBars - 1 });
      } else if (end - 1 === bar) {
        nextClips.push({ ...clip, lengthBars: clip.lengthBars - 1 });
      } else {
        nextClips.push({ ...clip, lengthBars: bar - clip.startBar });
        nextClips.push({ ...clip, id: clipId(), label: `${clip.label} B`, startBar: bar + 1, lengthBars: end - bar - 1 });
      }
    }
    return { ...track, clips: nextClips.sort((a, b) => a.startBar - b.startBar) };
  });
  return { ...project, tracks };
}

/** Replaces whatever is in a bar range with a single clip (used by recording and AI helpers). */
export function placeClipInRange(project: Project, trackId: string, newClip: Clip): Project {
  const rangeStart = newClip.startBar;
  const rangeEnd = newClip.startBar + newClip.lengthBars;
  const tracks = project.tracks.map((track) => {
    if (track.id !== trackId) return track;
    const remaining: Clip[] = [];
    for (const clip of track.clips) {
      const start = clip.startBar;
      const end = clip.startBar + clip.lengthBars;
      if (end <= rangeStart || start >= rangeEnd) {
        remaining.push(clip);
        continue;
      }
      if (start < rangeStart) remaining.push({ ...clip, id: clipId(), lengthBars: rangeStart - start });
      if (end > rangeEnd) remaining.push({ ...clip, id: clipId(), startBar: rangeEnd, lengthBars: end - rangeEnd });
    }
    return { ...track, clips: [...remaining, newClip].sort((a, b) => a.startBar - b.startBar) };
  });
  return { ...project, tracks };
}

export function ensureBasslineClips(project: Project): Project {
  const tracks = project.tracks.map((track) => {
    if (track.kind !== 'bass') return track;
    return {
      ...track,
      muted: false,
      clips: [
        createClip('bass', 0, 4, 'เบสจังหวะหลัก', 'a'),
        createClip('bass', 4, 4, 'เบสจังหวะหลัก', 'a'),
        createClip('bass', 8, 4, 'เบสอ็อกเทฟ', 'b'),
        createClip('bass', 12, 4, 'เบสอ็อกเทฟ', 'b'),
      ],
    };
  });
  return { ...project, tracks };
}

export function ensureDrumFill(project: Project): Project {
  const tracks = project.tracks.map((track) => {
    if (track.kind !== 'drums') return track;
    if (track.clips.length === 0) {
      return {
        ...track,
        clips: [createClip('drums', 0, 12, 'จังหวะ A', 'a'), createClip('drums', 12, 4, 'ท่อนเติม', 'b')],
      };
    }
    return {
      ...track,
      clips: track.clips.map((clip) => ({
        ...clip,
        variant: clip.startBar + clip.lengthBars >= 12 ? 'b' : clip.variant,
      })),
    };
  });
  // If the last four bars had no clips at all, add a Fill clip.
  const drums = tracks.find((track) => track.kind === 'drums');
  if (drums && !drums.clips.some((clip) => clip.startBar + clip.lengthBars >= 12)) {
    return {
      ...project,
      tracks: tracks.map((track) =>
        track.kind === 'drums'
          ? { ...track, clips: [...track.clips, createClip('drums', 12, 4, 'ท่อนเติม', 'b')].sort((a, b) => a.startBar - b.startBar) }
          : track,
      ),
    };
  }
  return { ...project, tracks };
}

export function addOptionalTrack(project: Project, kind: TrackKind): Project {
  if (project.tracks.some((track) => track.kind === kind) || project.tracks.length >= 8) return project;
  return { ...project, tracks: [...project.tracks, createTrack(kind, [])] };
}

export function removeOptionalTrack(project: Project, trackId: string): Project {
  return { ...project, tracks: project.tracks.filter((track) => !(track.id === trackId && (track.kind === 'fx' || track.kind === 'vox'))) };
}
