export type TabId = 'learn' | 'lab' | 'studio' | 'xo' | 'coach';

export type XoMacroId =
  | 'warmth80'
  | 'wobble'
  | 'reverb'
  | 'cutoff'
  | 'chorus'
  | 'subPunch'
  | 'grit'
  | 'volume';

export type XoMacroValues = Record<XoMacroId, number>;

export interface XoMacroDef {
  id: XoMacroId;
  label: string;
  dockLabel: string;
  en: string;
  description: string;
  color: string;
  icon: string;
}

export type XoPadKind = 'kick' | 'linnSnare' | 'hat' | 'clap80' | 'crackle' | 'riser' | 'chop' | 'stab';

export interface XoPadDef {
  kind: XoPadKind;
  label: string;
  en: string;
  hint: string;
  color: string;
}

export type MacroId =
  | 'warmth'
  | 'brightness'
  | 'space'
  | 'retro'
  | 'punch'
  | 'shimmer'
  | 'volume'
  | 'wildness';

export type MacroValues = Record<MacroId, number>;

export interface MacroDef {
  id: MacroId;
  label: string;
  dockLabel: string;
  description: string;
  color: string;
  icon: string;
}

export interface SynthPatch {
  wave1: OscillatorType;
  wave2: OscillatorType;
  mix1: number;
  mix2: number;
  detune: number;
  sub: number;
  shimmer: number;
  shimmerOctave: number;
  lfoRate: number;
  lfoDepth: number;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  cutoff: number;
  q: number;
  reverb: number;
  delay: number;
  chorus: number;
  delayTime: number;
}

export interface Preset {
  id: string;
  name: string;
  inspiredBy: string;
  category: string;
  tags: string[];
  color: string;
  vibe: string;
  macros: MacroValues;
  patch: SynthPatch;
  custom?: boolean;
}

export interface SongStep {
  chord: string;
  /** Playable notes, already folded into C3–C5 (48–72). */
  notes: number[];
  /** Original notes before auto-fit. */
  rawNotes: number[];
  durationBeats: number;
  tip: string;
}

export interface Song {
  id: string;
  title: string;
  subtitle: string;
  vibe: string;
  genre: string;
  bpm: number;
  difficulty: 1 | 2 | 3;
  keyName: string;
  color: string;
  description: string;
  moodNote: string;
  steps: SongStep[];
  source: 'template' | 'import' | 'ai';
}

export interface StepLayout {
  actualNotes: number[];
  virtualNotes: number[];
  cue: { direction: 'up' | 'down'; count: number } | null;
  folded: boolean;
  offKeyboard: boolean;
}

export type DrumInstrument =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hat'
  | 'openhat'
  | 'rim'
  | 'tom'
  | 'crash';

export interface Groove {
  id: string;
  name: string;
  blurb: string;
  accent: string;
  swing: number;
  steps: Record<DrumInstrument, number[]>;
}

export type TrackKind = 'drums' | 'bass' | 'chords' | 'lead' | 'pad' | 'pluck' | 'fx' | 'vox';

export interface RecordedNote {
  note: number;
  startStep: number;
  lengthSteps: number;
  velocity: number;
}

export interface RecordedDrum {
  instrument: DrumInstrument;
  step: number;
  velocity: number;
}

export interface Clip {
  id: string;
  label: string;
  kind: TrackKind;
  startBar: number;
  lengthBars: number;
  variant?: 'a' | 'b';
  takeNotes?: RecordedNote[];
  takeDrums?: RecordedDrum[];
}

export interface Track {
  id: string;
  kind: TrackKind;
  name: string;
  color: string;
  icon: string;
  muted: boolean;
  volume: number;
  clips: Clip[];
}

export interface Project {
  title: string;
  bpm: number;
  keyName: string;
  rootPc: number;
  mode: 'major' | 'minor';
  bars: number;
  grooveId: string;
  chords: string[];
  scaleLock: boolean;
  autoQuantize: boolean;
  tracks: Track[];
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: number;
  action?: {
    title: string;
    detail: string;
    tab?: TabId;
    chips?: string[];
  };
  pending?: boolean;
}

export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
}

export type MidiStatus = 'demo' | 'requesting' | 'connected' | 'unsupported' | 'denied';

export interface MidiState {
  status: MidiStatus;
  deviceName: string | null;
  deviceId: string | null;
  inputs: MidiDeviceInfo[];
  error: string | null;
  knobMode: 'absolute' | 'relative';
  keyRange: 'auto' | 'c3' | 'c4';
  lastMessage: string | null;
  octaveCalibration: number;
}

export interface McpToolInfo {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpBridgeState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  endpoint: string;
  serverName: string | null;
  protocolVersion: string | null;
  tools: McpToolInfo[];
  error: string | null;
}

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone?: 'default' | 'success' | 'info' | 'warn';
}

export type StudioExportFormat = 'wav' | 'mp3' | 'midi';
