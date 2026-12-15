import type {
  Clip,
  DrumInstrument,
  MacroValues,
  Project,
  SynthPatch,
  TrackKind,
} from './types';
import type { Timbre } from './audio-engine';
import { SoundEngineCore } from './audio-engine';
import { getGroove } from './grooves';
import { makeChordNotes, rootNoteForBass } from './music';

export interface StudioEvent {
  trackId: string;
  trackKind: TrackKind;
  instrument?: DrumInstrument;
  note?: number;
  startSteps: number;
  lengthSteps: number;
  velocity: number;
  timbre?: Timbre;
}

export const DRUM_MIDI_NOTES: Record<DrumInstrument, number> = {
  kick: 36,
  snare: 38,
  clap: 39,
  hat: 42,
  openhat: 46,
  rim: 37,
  tom: 45,
  crash: 49,
};

export const DRUM_VELOCITIES: Record<DrumInstrument, number> = {
  kick: 0.92,
  snare: 0.82,
  clap: 0.72,
  hat: 0.52,
  openhat: 0.52,
  rim: 0.58,
  tom: 0.74,
  crash: 0.58,
};

interface BassStep {
  step: number;
  semitones: number;
  len: number;
}

const BASS_PATTERNS: Record<string, BassStep[]> = {
  synthwave: [
    { step: 0, semitones: 0, len: 2 },
    { step: 2, semitones: 0, len: 1 },
    { step: 4, semitones: 0, len: 2 },
    { step: 6, semitones: 12, len: 1 },
    { step: 8, semitones: 0, len: 2 },
    { step: 10, semitones: 0, len: 1 },
    { step: 12, semitones: 0, len: 2 },
    { step: 14, semitones: 12, len: 1 },
  ],
  pop: [
    { step: 0, semitones: 0, len: 3 },
    { step: 4, semitones: 0, len: 2 },
    { step: 6, semitones: 0, len: 1 },
    { step: 8, semitones: 0, len: 2 },
    { step: 10, semitones: 12, len: 1 },
    { step: 12, semitones: 0, len: 2 },
    { step: 14, semitones: 7, len: 1 },
  ],
  hiphop: [
    { step: 0, semitones: 0, len: 4 },
    { step: 3, semitones: 0, len: 2 },
    { step: 6, semitones: 0, len: 3 },
    { step: 10, semitones: 0, len: 3 },
    { step: 14, semitones: 12, len: 2 },
  ],
  lofi: [
    { step: 0, semitones: 0, len: 3 },
    { step: 4, semitones: 0, len: 2 },
    { step: 7, semitones: 7, len: 2 },
    { step: 10, semitones: 0, len: 3 },
    { step: 14, semitones: 12, len: 2 },
  ],
};

const CHORD_HITS: Record<string, number[]> = {
  synthwave: [0, 8],
  pop: [0, 8],
  hiphop: [0, 10],
  lofi: [0, 8],
};

interface MelodyStep {
  step: number;
  index: number;
  len: number;
}

const LEAD_PATTERNS: Record<'a' | 'b', MelodyStep[]> = {
  a: [
    { step: 0, index: 0, len: 2 },
    { step: 2, index: 1, len: 1 },
    { step: 3, index: 2, len: 2 },
    { step: 6, index: 3, len: 2 },
    { step: 8, index: 2, len: 2 },
    { step: 10, index: 1, len: 1 },
    { step: 11, index: 2, len: 2 },
    { step: 14, index: 3, len: 2 },
  ],
  b: [
    { step: 0, index: 2, len: 2 },
    { step: 2, index: 3, len: 1 },
    { step: 4, index: 4, len: 2 },
    { step: 6, index: 3, len: 2 },
    { step: 8, index: 2, len: 1 },
    { step: 10, index: 1, len: 2 },
    { step: 12, index: 0, len: 1 },
    { step: 14, index: 1, len: 2 },
  ],
};

const PLUCK_PATTERN = [0, 1, 2, 3, 2, 1, 0, 2];

function isLastBarOfClip(clip: Clip, bar: number): boolean {
  return bar === clip.startBar + clip.lengthBars - 1;
}

function clipAt(track: Project['tracks'][number], bar: number): Clip | null {
  return track.clips.find((clip) => bar >= clip.startBar && bar < clip.startBar + clip.lengthBars) ?? null;
}

/**
 * Produces every musical event in one bar of the Quick Studio arrangement.
 * The same events feed live playback, WAV/MP3 rendering and MIDI export.
 */
export function getBarEvents(project: Project, bar: number): StudioEvent[] {
  const events: StudioEvent[] = [];
  const groove = getGroove(project.grooveId);
  const chordSymbol = project.chords[bar % project.chords.length] ?? project.chords[0] ?? 'C';
  const chordNotes = makeChordNotes(chordSymbol, 3);
  const leadPool = [
    ...chordNotes.map((note) => note + 12),
    chordNotes[0] + 24,
    (chordNotes[1] ?? chordNotes[0] + 4) + 24,
    (chordNotes[2] ?? chordNotes[0] + 7) + 24,
  ];
  const pluckPool = chordNotes.map((note) => note + 12);

  for (const track of project.tracks) {
    if (track.muted) continue;
    const clip = clipAt(track, bar);
    if (!clip) continue;
    const localBar = bar - clip.startBar;
    const isLast = isLastBarOfClip(clip, bar);

    // A recorded take owns the whole clip: play back exactly what was captured.
    if (clip.takeDrums && clip.takeDrums.length > 0 && track.kind === 'drums') {
      for (const hit of clip.takeDrums) {
        const hitBar = Math.floor(hit.step / 16);
        if (hitBar !== localBar) continue;
        events.push({
          trackId: track.id,
          trackKind: track.kind,
          instrument: hit.instrument,
          startSteps: hit.step % 16,
          lengthSteps: 1,
          velocity: hit.velocity,
        });
      }
      continue;
    }
    if (clip.takeNotes && clip.takeNotes.length > 0) {
      for (const note of clip.takeNotes) {
        const noteBar = Math.floor(note.startStep / 16);
        if (noteBar !== localBar) continue;
        events.push({
          trackId: track.id,
          trackKind: track.kind,
          note: note.note,
          startSteps: note.startStep % 16,
          lengthSteps: Math.max(0.5, note.lengthSteps),
          velocity: note.velocity,
          timbre: track.kind === 'bass' ? 'bass' : track.kind === 'chords' || track.kind === 'pad' || track.kind === 'vox' ? 'pad' : 'current',
        });
      }
      continue;
    }

    switch (track.kind) {
      case 'drums': {
        (Object.keys(groove.steps) as DrumInstrument[]).forEach((instrument) => {
          for (const step of groove.steps[instrument]) {
            events.push({
              trackId: track.id,
              trackKind: track.kind,
              instrument,
              startSteps: step,
              lengthSteps: 1,
              velocity: DRUM_VELOCITIES[instrument],
            });
          }
        });
        if (clip.variant === 'b' && isLast) {
          events.push(
            { trackId: track.id, trackKind: track.kind, instrument: 'tom', startSteps: 13, lengthSteps: 1, velocity: 0.62 },
            { trackId: track.id, trackKind: track.kind, instrument: 'tom', startSteps: 14, lengthSteps: 1, velocity: 0.7 },
            { trackId: track.id, trackKind: track.kind, instrument: 'tom', startSteps: 15, lengthSteps: 1, velocity: 0.8 },
            { trackId: track.id, trackKind: track.kind, instrument: 'crash', startSteps: 0, lengthSteps: 1, velocity: 0.36 },
          );
        }
        break;
      }
      case 'bass': {
        const pattern = BASS_PATTERNS[project.grooveId] ?? BASS_PATTERNS.synthwave;
        const root = rootNoteForBass(chordSymbol, 2);
        pattern.forEach((item, index) => {
          const lift = clip.variant === 'b' && index === pattern.length - 1 ? 5 : 0;
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            note: root + item.semitones + lift,
            startSteps: item.step,
            lengthSteps: item.len,
            velocity: 0.8,
            timbre: 'bass',
          });
        });
        break;
      }
      case 'chords': {
        const hits = CHORD_HITS[project.grooveId] ?? CHORD_HITS.synthwave;
        hits.forEach((step, hitIndex) => {
          chordNotes.forEach((note, noteIndex) => {
            const top = noteIndex === chordNotes.length - 1 && clip.variant === 'b' ? note + 12 : note;
            events.push({
              trackId: track.id,
              trackKind: track.kind,
              note: top,
              startSteps: step + noteIndex * 0.03,
              lengthSteps: 6.7,
              velocity: 0.58,
              timbre: 'pad',
            });
          });
          if (hitIndex === hits.length - 1 && clip.variant === 'b' && isLast) {
            chordNotes.forEach((note) => {
              events.push({
                trackId: track.id,
                trackKind: track.kind,
                note: note + 12,
                startSteps: 14,
                lengthSteps: 1.6,
                velocity: 0.42,
                timbre: 'pad',
              });
            });
          }
        });
        break;
      }
      case 'pad': {
        [...chordNotes, chordNotes[0] + 12].slice(0, 5).forEach((note, noteIndex) => {
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            note,
            startSteps: 0,
            lengthSteps: 15.4,
            velocity: 0.46,
            timbre: 'pad',
          });
          if (noteIndex === 0) {
            events.push({
              trackId: track.id,
              trackKind: track.kind,
              note: note + 12,
              startSteps: 0,
              lengthSteps: 15.4,
              velocity: 0.32,
              timbre: 'pad',
            });
          }
        });
        break;
      }
      case 'lead': {
        const pattern = LEAD_PATTERNS[clip.variant === 'b' ? 'b' : 'a'];
        pattern.forEach((item) => {
          const note = leadPool[item.index % leadPool.length];
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            note,
            startSteps: item.step,
            lengthSteps: item.len,
            velocity: 0.62,
            timbre: 'current',
          });
        });
        break;
      }
      case 'pluck': {
        PLUCK_PATTERN.forEach((poolIndex, index) => {
          const note = pluckPool[poolIndex % pluckPool.length];
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            note,
            startSteps: index * 2,
            lengthSteps: 1.5,
            velocity: 0.44,
            timbre: 'current',
          });
        });
        break;
      }
      case 'fx': {
        if (localBar % 4 === 0) {
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            instrument: 'crash',
            startSteps: 0,
            lengthSteps: 1,
            velocity: 0.48,
          });
        }
        if (localBar % 4 === 3) {
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            instrument: 'tom',
            startSteps: 12,
            lengthSteps: 1,
            velocity: 0.45,
          });
        }
        break;
      }
      case 'vox': {
        const top = (chordNotes[chordNotes.length - 1] ?? chordNotes[0]) + 12;
        events.push({
          trackId: track.id,
          trackKind: track.kind,
          note: top,
          startSteps: 0,
          lengthSteps: 15,
          velocity: 0.42,
          timbre: 'pad',
        });
        if (clip.variant === 'b') {
          events.push({
            trackId: track.id,
            trackKind: track.kind,
            note: top + 7,
            startSteps: 8,
            lengthSteps: 7,
            velocity: 0.34,
            timbre: 'pad',
          });
        }
        break;
      }
      default:
        break;
    }
  }
  return events;
}

export function barDurationSeconds(project: Project): number {
  return (60 / project.bpm) * 4;
}

/** Schedules one bar of the arrangement on a live or offline engine core. */
export function scheduleStudioBar(
  core: SoundEngineCore,
  project: Project,
  bar: number,
  startTime: number,
  barDur: number,
): void {
  const stepDur = barDur / 16;
  const groove = getGroove(project.grooveId);
  const events = getBarEvents(project, bar);
  for (const event of events) {
    const swing = event.startSteps % 2 === 1 ? groove.swing * stepDur * 0.28 : 0;
    const time = startTime + event.startSteps * stepDur + swing;
    if (event.instrument) {
      core.triggerDrum(event.instrument, event.velocity, time);
    } else if (typeof event.note === 'number') {
      const duration = Math.max(0.05, event.lengthSteps * stepDur * 0.94);
      core.playNote(event.note, event.velocity, time, duration, event.timbre ?? 'current');
    }
  }
}

/**
 * Renders the entire 16-bar Quick Studio arrangement offline. Used for WAV and MP3 export.
 */
export async function renderProjectToBuffer(
  project: Project,
  patch: SynthPatch,
  macros: MacroValues,
): Promise<AudioBuffer> {
  const sampleRate = 44100;
  const barDur = barDurationSeconds(project);
  const leadIn = 0.06;
  const tail = 2.6;
  const totalDuration = leadIn + barDur * project.bars + tail;
  const OfflineCtor: typeof OfflineAudioContext =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext ??
    OfflineAudioContext;
  const ctx = new OfflineCtor(2, Math.ceil(totalDuration * sampleRate), sampleRate);
  const core = new SoundEngineCore(ctx, ctx.destination, patch, macros, false);
  for (let bar = 0; bar < project.bars; bar += 1) {
    scheduleStudioBar(core, project, bar, leadIn + bar * barDur, barDur);
  }
  return ctx.startRendering();
}

/** Auditions a single recorded or selected track event list for previews. */
export function midiNoteForDrum(instrument: DrumInstrument): number {
  return DRUM_MIDI_NOTES[instrument];
}
