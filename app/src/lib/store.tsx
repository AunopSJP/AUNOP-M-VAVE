'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  Clip,
  CoachMessage,
  DrumInstrument,
  MacroId,
  MacroValues,
  McpBridgeState,
  McpToolInfo,
  MidiState,
  Preset,
  Project,
  RecordedDrum,
  RecordedNote,
  Song,
  StepLayout,
  StudioExportFormat,
  TabId,
  ToastItem,
  TrackKind,
  XoMacroId,
  XoMacroValues,
} from './types';
import {
  BASE_HIGH,
  BASE_LOW,
  KEY_OPTIONS,
  NOTE_NAMES,
  chordPlainName,
  foldIntoRange,
  getKeyRootPc,
  getStepLayout,
  keyNameThai,
  identifyChord,
  makeChordNotes,
  midiToPitchClass,
  normalizeMidiToVirtual,
  noteName,
  noteNameWithOctave,
  rootNoteForBass,
  SCALE_MODES,
  snapToScale,
} from './music';
import { SONG_TEMPLATES, generateSongFromPrompt } from './songs';
import {
  ICONIC_PRESETS,
  MACRO_DEFS,
  MACRO_IDS,
  designSoundFromPrompt,
  getPresetById,
} from './presets';
import {
  WEEKND_PRESETS,
  WEEKND_STARTERS,
  XO_MACRO_DEFS,
  XO_MACRO_IDS,
  XO_PAD_DEFS,
  getWeekndPreset,
  getWeekndStarter,
  xoToEngineMacros,
} from './weeknd';
import {
  DRUM_PAD_DEFS,
  GROOVES,
  PAD_COLORS,
  getGroove,
  padIndexFromMidi,
} from './grooves';
import { soundEngine } from './audio-engine';
import { barDurationSeconds, scheduleStudioBar } from './studio-audio';
import { importMidiAsSong } from './midi-file';
import { exportProject } from './export';
import {
  addOptionalTrack,
  createClip,
  createDemoProject,
  ensureBasslineClips,
  ensureDrumFill,
  placeClipInRange,
  progressionForKey,
  removeOptionalTrack,
  repeatChords,
  toggleProjectCell,
} from './project';
import {
  mcpConnect,
  normalizeEndpoint,
  pollBridgeCommand,
  postBridgeResult,
} from './mcp-bridge';
import { clamp, sleep, uid } from './utils';

export interface PadConfig {
  label: string;
  color: string;
  hint: string;
  active: boolean;
}

export interface TourStepDef {
  tab: TabId;
  target: string;
  title: string;
  text: string;
}

export const TOUR_STEPS: TourStepDef[] = [
  {
    tab: 'learn',
    target: 'nav',
    title: 'ยินดีต้อนรับสู่ Keywave',
    text: 'มี 5 ห้องง่าย ๆ ให้เลือก: ฝึกเล่นเพลง, คลังเสียงซิน, ทำเพลง, โหมด The Weeknd และผู้ช่วย AI ทุกอย่างออกแบบมาให้เล่นได้โดยไม่ต้องรู้ทฤษฎีดนตรีเลย',
  },
  {
    tab: 'learn',
    target: 'learn-stage',
    title: 'กดตามคีย์ที่สว่าง',
    text: 'คอร์ดถัดไปจะรออยู่บนเวทีใหญ่ และคีย์ที่จะต้องกดจะสว่างขึ้นบน SMK-25 II จำลองด้านล่าง กดปุ่มเขียว "เริ่มเล่นเลย (Start)" แล้วทำตามไฟได้เลย',
  },
  {
    tab: 'learn',
    target: 'learn-practice',
    title: 'ฝึกตามจังหวะของคุณเอง',
    text: 'เปิด "โหมดรอให้กดถูก" เพื่อให้เพลงหยุดรอจนกว่าคุณจะกดคีย์ถูก ถ้าอยากปรับความเร็วหรือวนซ้ำช่วงใดช่วงหนึ่ง ให้กด "ตั้งค่าเพิ่มเติม (Advanced)"',
  },
  {
    tab: 'learn',
    target: 'dock',
    title: 'SMK-25 II ของคุณอยู่ตรงนี้',
    text: 'เล่น 25 คีย์ ตี 8 แพด และหมุน 8 ปุ่มด้วยเมาส์ หรือจะเสียบคีย์บอร์ดจริงแล้วให้ไฟบนจอขยับตามก็ได้ เปิด "โหมดกดนิ้วเดียวเป็นคอร์ด" เหนือคีย์บอร์ดเพื่อกดปุ่มเดียวได้คอร์ดเต็ม ๆ',
  },
  {
    tab: 'lab',
    target: 'lab-macros',
    title: 'ปรับเสียงได้ในไม่กี่วินาที',
    text: 'ไม่ต้องรู้ศัพท์เทคนิค แค่หมุน 8 ปุ่มภาษาไทย เช่น ความอุ่น ความก้อง และประกายระยิบ ก็เปลี่ยนเสียงทั้งเครื่องได้ทันที',
  },
  {
    tab: 'studio',
    target: 'studio-grid',
    title: 'แต่งเพลงได้โดยไม่ต้องรู้ทฤษฎี',
    text: 'คลิกช่องว่างเพื่อสร้างคลิปสีสัน ล็อกคีย์ช่วยให้ทุกโน้ตไม่หลุดคีย์ และจัดจังหวะอัตโนมัติช่วยเก็บจังหวะให้เนี๊ยบ',
  },
  {
    tab: 'xo',
    target: 'xo-vault',
    title: '🔥 โหมดพิเศษ The Weeknd',
    text: 'เลือกเสียงดังในตำนานจากแต่ละอัลบั้ม 8 แพดและ 8 ปุ่มหมุนจะถูกจัดให้อัตโนมัติ พร้อมลีดคอร์ดและไลน์เบสให้เล่นตามได้ทันที',
  },
  {
    tab: 'coach',
    target: 'coach-chat',
    title: 'ไม่เข้าใจตรงไหน? ถาม Nova ได้เลย',
    text: 'ผู้ช่วยในเครื่องอธิบายคอร์ด เพิ่มไลน์เบส ปรับเสียง หรือสร้างลำดับคอร์ดใหม่ให้ได้ทันที และถ้าอยากต่อ AI ภายนอกอย่าง Claude, ChatGPT หรือ Gemini ก็กด "ตั้งค่าเพิ่มเติม (Advanced)" เพื่อเชื่อมผ่าน MCP',
  },
];

const AUDITION_CHORDS = ['Cmaj7', 'Am7', 'Fmaj7', 'G', 'Dm7', 'Em7', 'Cadd9', 'G7'];

export function diatonicTriad(note: number, rootPc: number, mode: 'major' | 'minor'): number[] {
  const intervals = SCALE_MODES[mode];
  const rel = (((note - rootPc) % 12) + 12) % 12;
  let degree = intervals.indexOf(rel);
  if (degree < 0) degree = 0;
  const pick = (stepsUp: number) => {
    const octave = Math.floor((degree + stepsUp) / 7);
    const interval = intervals[(degree + stepsUp) % 7];
    return rootPc + octave * 12 + interval;
  };
  let base = note - rel;
  while (base + pick(4) > 86) base -= 12;
  return [base + pick(0), base + pick(2), base + pick(4)];
}

/**
 * 1-Finger Chord: turns any single pressed key into a full, rich 5-note chord
 * (root · 3rd · 5th · 7th · 9th) built from the current key's scale.
 */
export function diatonicRichChord(note: number, rootPc: number, mode: 'major' | 'minor'): number[] {
  const intervals = SCALE_MODES[mode];
  const rel = (((note - rootPc) % 12) + 12) % 12;
  let degree = intervals.indexOf(rel);
  if (degree < 0) degree = 0;
  const pick = (stepsUp: number) => {
    const octave = Math.floor((degree + stepsUp) / 7);
    const interval = intervals[(degree + stepsUp) % 7];
    return rootPc + octave * 12 + interval;
  };
  let base = note - rel;
  while (base + pick(8) > 88) base -= 12;
  while (base < 36) base += 12;
  return [0, 2, 4, 6, 8].map((stepsUp) => base + pick(stepsUp));
}

function initialMidiState(): MidiState {
  return {
    status: 'demo',
    deviceName: null,
    deviceId: null,
    inputs: [],
    error: null,
    knobMode: 'absolute',
    keyRange: 'auto',
    lastMessage: null,
    octaveCalibration: 0,
  };
}

function initialMcpState(): McpBridgeState {
  return {
    status: 'disconnected',
    endpoint: 'http://localhost:8787',
    serverName: null,
    protocolVersion: null,
    tools: [],
    error: null,
  };
}

interface RecordSession {
  startPerf: number;
  startBar: number;
  startRawBar: number;
  offsetSteps: number;
  targetTrackId: string;
  activeNotes: Map<number, { startStepRaw: number; startStep: number; pitches: number[]; velocity: number }>;
  notes: RecordedNote[];
  drums: RecordedDrum[];
}

export interface AppContextValue {
  // Shell
  tab: TabId;
  setTab: (tab: TabId) => void;
  toasts: ToastItem[];
  toast: (title: string, detail?: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  tourStep: number | null;
  startTour: () => void;
  nextTour: () => void;
  skipTour: () => void;
  oneFingerChord: boolean;
  setOneFingerChord: (value: boolean) => void;

  // XO / The Weeknd Sound Vault
  weekndPresetId: string;
  weekndPreset: (typeof WEEKND_PRESETS)[number];
  weekndMacros: XoMacroValues;
  selectWeekndPreset: (presetId: string, silent?: boolean) => void;
  setWeekndMacro: (id: XoMacroId, value: number) => void;
  weekndStarterId: string | null;
  selectWeekndStarter: (starterId: string) => void;
  xoJamming: boolean;
  xoJamStep: number;
  toggleXoJam: () => void;
  stopXoJam: () => void;

  // Sound Lab / audio
  presetId: string;
  preset: Preset;
  customPresets: Preset[];
  macros: MacroValues;
  activeKnobIndex: number | null;
  selectPreset: (presetId: string) => void;
  setMacroValue: (id: MacroId, value: number) => void;
  setMacrosPartial: (partial: Partial<MacroValues>) => void;
  nudgeMacro: (index: number, delta: number) => void;
  applyAiSound: (prompt: string, overrideName?: string) => Preset;
  applySoundTweak: (text: string) => { changed: string[]; message: string };

  // Keyboard & pads
  pressedKeys: number[];
  recentNotes: number[];
  octaveOffset: number;
  changeOctave: (delta: number) => void;
  resetOctave: () => void;
  pitchBend: number;
  modWheel: number;
  setPitchBendValue: (value: number) => void;
  setModWheelValue: (value: number) => void;
  pressVirtualKey: (virtualNote: number, velocity?: number) => void;
  releaseVirtualKey: (virtualNote: number) => void;
  activePad: number | null;
  padConfigs: PadConfig[];
  triggerPad: (index: number, velocity?: number, source?: 'ui' | 'midi') => void;

  // MIDI
  midi: MidiState;
  connectMidi: () => Promise<void>;
  refreshMidi: () => void;
  selectMidiInput: (id: string) => void;
  setKnobMode: (mode: 'absolute' | 'relative') => void;
  setMidiKeyRange: (mode: 'auto' | 'c3' | 'c4') => void;
  disconnectMidi: () => void;
  simulateMidiMessage: (data: number[]) => void;
  midiModalOpen: boolean;
  setMidiModalOpen: (open: boolean) => void;

  // Learn
  songs: Song[];
  song: Song;
  selectSong: (songId: string) => void;
  loadSong: (song: Song) => void;
  importMidiFile: (file: File) => Promise<boolean>;
  generateAiSong: (prompt: string) => Song;
  learnStep: number;
  learnProgress: number;
  learnPlaying: boolean;
  learnWaitMode: boolean;
  learnAutoFit: boolean;
  learnSpeed: number;
  loopA: number | null;
  loopB: number | null;
  learnCompleted: boolean[];
  learnCollected: number[];
  learnMessage: string | null;
  learnFinished: boolean;
  stepLayout: StepLayout;
  toggleLearnPlay: () => void;
  stopLearn: () => void;
  restartLearn: () => void;
  jumpToStep: (index: number) => void;
  setLearnWaitMode: (value: boolean) => void;
  toggleAutoFit: () => void;
  setLearnSpeedValue: (value: number) => void;
  setLoopA: () => void;
  setLoopB: () => void;
  clearLoop: () => void;

  // Studio
  project: Project;
  selectedTrackId: string;
  setSelectedTrackId: (id: string) => void;
  studioPlaying: boolean;
  studioPlayhead: number;
  studioBar: number;
  studioLoop: boolean;
  recording: boolean;
  exporting: StudioExportFormat | null;
  toggleStudioPlay: () => void;
  stopStudio: () => void;
  toggleStudioLoop: () => void;
  toggleCell: (trackId: string, bar: number) => void;
  toggleMute: (trackId: string) => void;
  setProjectTitle: (title: string) => void;
  setProjectBpm: (bpm: number) => void;
  setProjectKey: (keyName: string) => void;
  setGroove: (grooveId: string, silent?: boolean) => void;
  setScaleLock: (value: boolean) => void;
  setEasyChord: (value: boolean) => void;
  setAutoQuantize: (value: boolean) => void;
  addTrack: (kind: TrackKind) => void;
  removeTrack: (trackId: string) => void;
  toggleRecord: () => void;
  exportStudio: (format: StudioExportFormat) => Promise<void>;

  // Coach & MCP
  messages: CoachMessage[];
  coachThinking: boolean;
  askCoach: (text: string) => Promise<void>;
  mcp: McpBridgeState;
  mcpConnectTo: (endpoint: string) => Promise<void>;
  mcpDisconnect: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  // ---------------------------------------------------------------------------
  // Shell, toasts and tour
  // ---------------------------------------------------------------------------
  const [tab, setTabState] = useState<TabId>('learn');
  const tabRef = useRef<TabId>('learn');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [oneFingerChord, setOneFingerChordState] = useState(false);
  const oneFingerChordRef = useRef(false);
  const setOneFingerChord = useCallback((value: boolean) => {
    oneFingerChordRef.current = value;
    setOneFingerChordState(value);
  }, []);

  const toast = useCallback((title: string, detail?: string, tone: ToastItem['tone'] = 'default') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const forceOff = params.get('tour') === '0' || params.get('tour') === 'off';
      const seen = window.localStorage.getItem('keywave.tour.v1') === 'done';
      if (!forceOff && !seen) setTourStep(0);
      const hash = params.get('tab');
      if (hash && ['learn', 'lab', 'studio', 'xo', 'coach'].includes(hash)) {
        tabRef.current = hash as TabId;
        setTabState(hash as TabId);
      }
    } catch {
      // Local storage can be unavailable in private windows — the app still works.
    }
  }, []);

  const startTour = useCallback(() => {
    tabRef.current = 'learn';
    setTabState('learn');
    setTourStep(0);
  }, []);

  const skipTour = useCallback(() => {
    setTourStep(null);
    try {
      window.localStorage.setItem('keywave.tour.v1', 'done');
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const nextTour = useCallback(() => {
    setTourStep((prev) => {
      if (prev === null) return null;
      if (prev >= TOUR_STEPS.length - 1) {
        try {
          window.localStorage.setItem('keywave.tour.v1', 'done');
        } catch {
          // Ignore.
        }
        tabRef.current = 'learn';
        setTabState('learn');
        return null;
      }
      const next = prev + 1;
      tabRef.current = TOUR_STEPS[next].tab;
      setTabState(TOUR_STEPS[next].tab);
      return next;
    });
  }, []);

  // ---------------------------------------------------------------------------
  // Sound Lab state
  // ---------------------------------------------------------------------------
  const initialPreset = ICONIC_PRESETS[0];
  const [presetId, setPresetId] = useState(initialPreset.id);
  const presetIdRef = useRef(initialPreset.id);
  const [customPresets, setCustomPresets] = useState<Preset[]>([]);
  const customPresetsRef = useRef<Preset[]>([]);
  const [macros, setMacrosState] = useState<MacroValues>({ ...initialPreset.macros });
  const macrosRef = useRef<MacroValues>({ ...initialPreset.macros });
  const [activeKnobIndex, setActiveKnobIndex] = useState<number | null>(null);
  const activeKnobTimerRef = useRef<number | null>(null);

  const preset = useMemo(
    () => getPresetById(presetId, customPresets),
    [presetId, customPresets],
  );
  const presetRef = useRef<Preset>(preset);
  presetRef.current = preset;

  // XO / The Weeknd Sound Vault state
  const initialWeeknd = WEEKND_PRESETS[0];
  const [weekndPresetId, setWeekndPresetId] = useState(initialWeeknd.id);
  const weekndPresetIdRef = useRef(initialWeeknd.id);
  const weekndPreset = useMemo(() => getWeekndPreset(weekndPresetId), [weekndPresetId]);
  const weekndPresetRef = useRef(weekndPreset);
  weekndPresetRef.current = weekndPreset;
  const [weekndMacros, setWeekndMacrosState] = useState<XoMacroValues>({ ...initialWeeknd.knobs });
  const weekndMacrosRef = useRef<XoMacroValues>({ ...initialWeeknd.knobs });
  const [weekndStarterId, setWeekndStarterId] = useState<string | null>(WEEKND_STARTERS[0].id);
  const weekndStarterRef = useRef<string | null>(WEEKND_STARTERS[0].id);
  const [xoJamming, setXoJammingState] = useState(false);
  const xoJammingRef = useRef(false);
  const [xoJamStep, setXoJamStep] = useState(0);
  const xoJamStepRef = useRef(0);
  const xoJamTimerRef = useRef<number | null>(null);

  /** Pushes either the Sound Lab preset or the XO vault sound into the live engine. */
  const syncEngineSound = useCallback(() => {
    if (tabRef.current === 'xo') {
      const wp = weekndPresetRef.current;
      const xm = weekndMacrosRef.current;
      soundEngine.setXo(true, xm);
      soundEngine.setPatch(wp.patch, xoToEngineMacros(xm, wp));
    } else {
      soundEngine.setXo(false, null);
      soundEngine.setPatch(presetRef.current.patch, macrosRef.current);
    }
  }, []);

  const markActiveKnob = useCallback((index: number) => {
    setActiveKnobIndex(index);
    if (activeKnobTimerRef.current) window.clearTimeout(activeKnobTimerRef.current);
    activeKnobTimerRef.current = window.setTimeout(() => setActiveKnobIndex(null), 700);
  }, []);

  const applyMacros = useCallback((next: MacroValues) => {
    macrosRef.current = next;
    setMacrosState(next);
    if (tabRef.current !== 'xo') soundEngine.setMacros(next);
  }, []);

  const selectPreset = useCallback(
    (nextPresetId: string) => {
      const next = getPresetById(nextPresetId, customPresetsRef.current);
      presetIdRef.current = next.id;
      setPresetId(next.id);
      macrosRef.current = { ...next.macros };
      setMacrosState({ ...next.macros });
      if (tabRef.current !== 'xo') soundEngine.setPatch(next.patch, next.macros);
    },
    [],
  );

  const selectWeekndPreset = useCallback(
    (nextId: string, silent = false) => {
      const next = getWeekndPreset(nextId);
      weekndPresetIdRef.current = next.id;
      setWeekndPresetId(next.id);
      weekndMacrosRef.current = { ...next.knobs };
      setWeekndMacrosState({ ...next.knobs });
      if (tabRef.current === 'xo') {
        soundEngine.setXo(true, next.knobs);
        soundEngine.setPatch(next.patch, xoToEngineMacros(next.knobs, next));
      }
      if (!silent) toast(`โหลดเสียง “${next.name}” แล้ว`, `${next.thaiLabel} · กดคีย์ด้านล่างเพื่อลองเสียงได้เลย`, 'success');
    },
    [toast],
  );

  const setWeekndMacro = useCallback(
    (id: XoMacroId, value: number) => {
      const next = { ...weekndMacrosRef.current, [id]: clamp(Math.round(value), 0, 100) };
      weekndMacrosRef.current = next;
      setWeekndMacrosState(next);
      if (tabRef.current === 'xo') {
        soundEngine.setXo(true, next);
        soundEngine.setMacros(xoToEngineMacros(next, weekndPresetRef.current));
      }
      markActiveKnob(XO_MACRO_IDS.indexOf(id));
    },
    [markActiveKnob],
  );

  const nudgeWeekndMacro = useCallback(
    (index: number, delta: number) => {
      const id = XO_MACRO_IDS[index];
      if (!id) return;
      setWeekndMacro(id, weekndMacrosRef.current[id] + delta);
    },
    [setWeekndMacro],
  );

  const setMacroValue = useCallback(
    (id: MacroId, value: number) => {
      const next = { ...macrosRef.current, [id]: clamp(Math.round(value), 0, 100) };
      applyMacros(next);
      markActiveKnob(MACRO_IDS.indexOf(id));
    },
    [applyMacros, markActiveKnob],
  );

  const setMacrosPartial = useCallback(
    (partial: Partial<MacroValues>) => {
      const next = { ...macrosRef.current };
      for (const id of MACRO_IDS) {
        const value = partial[id];
        if (typeof value === 'number') next[id] = clamp(Math.round(value), 0, 100);
      }
      applyMacros(next);
    },
    [applyMacros],
  );

  const nudgeMacro = useCallback(
    (index: number, delta: number) => {
      const id = MACRO_IDS[index];
      if (!id) return;
      const next = {
        ...macrosRef.current,
        [id]: clamp(Math.round(macrosRef.current[id] + delta), 0, 100),
      };
      applyMacros(next);
      markActiveKnob(index);
    },
    [applyMacros, markActiveKnob],
  );

  const applyAiSound = useCallback(
    (prompt: string, overrideName?: string): Preset => {
      const { preset: designed } = designSoundFromPrompt(prompt);
      if (overrideName && overrideName.trim()) designed.name = overrideName.trim();
      const nextCustom = [designed, ...customPresetsRef.current.filter((item) => item.id !== designed.id)];
      customPresetsRef.current = nextCustom;
      setCustomPresets(nextCustom);
      selectPreset(designed.id);
      // selectPreset reads customPresetsRef synchronously, so the new preset is found.
      return designed;
    },
    [selectPreset],
  );

  const applySoundTweak = useCallback(
    (text: string): { changed: string[]; message: string } => {
      const lower = text.toLowerCase();
      const deltas: Partial<MacroValues> = {};
      let label = 'ปรับเสียงให้แล้ว';
      const add = (values: Partial<MacroValues>) => {
        for (const id of MACRO_IDS) {
          const delta = values[id];
          if (typeof delta === 'number') deltas[id] = (deltas[id] ?? 0) + delta;
        }
      };
      if (/vintage|retro|old|tape|80s|eighties|worn|classic|วินเทจ|เรโทร|ย้อนยุค|เทป/.test(lower)) {
        add({ warmth: 12, retro: 16, brightness: -8, space: 4, wildness: 2 });
        label = 'เพิ่มความวินเทจและความอุ่นแบบเรโทร';
      }
      if (/warmer|warm|cosy|cozy|round|อบอุ่น|นุ่ม/.test(lower)) {
        add({ warmth: 13, brightness: -5, punch: -4 });
        label = 'เพิ่มความอบอุ่นย่านเสียงต่ำ';
      }
      if (/bright|sparkl|sunny|shine|airy|glass|สว่าง|ประกาย|ใส/.test(lower)) {
        add({ brightness: 15, shimmer: 12, warmth: -4 });
        label = 'เปิดความสว่างและประกายเสียง';
      }
      if (/dark|moody|sad|midnight|night|มืด|เศร้า|ขรึม/.test(lower)) {
        add({ brightness: -17, warmth: 8, space: 10 });
        label = 'ปรับให้เสียงมืดและขรึมขึ้น';
      }
      if (/dream|ethereal|float|space|wide|reverb|lush|ambient|ฝัน|ก้อง|กว้าง|แอมเบียนต์/.test(lower)) {
        add({ space: 15, shimmer: 11, punch: -8 });
        label = 'เพิ่มความก้องและความฝัน ๆ';
      }
      if (/punch|tight|snap|forward|กระแทก|แน่น/.test(lower)) {
        add({ punch: 16, brightness: 5 });
        label = 'เพิ่มความกระแทกและความแน่น';
      }
      if (/wild|dirty|grit|aggress|acid|rave|squelch|ดุ|แตก|กร้าว/.test(lower)) {
        add({ wildness: 19, brightness: 4, punch: 6 });
        label = 'ปล่อยความดุและความกร้าวออกมา';
      }
      if (/soft|gentle|calm|quiet|mellow|นุ่ม|เบา|สงบ/.test(lower)) {
        add({ volume: -9, punch: -11, brightness: -6, wildness: -8 });
        label = 'ทำให้เสียงนุ่มและเบาลง';
      }
      if (/deep|heavy|fat|thick|bass|ลึก|หนัก|หนา|เบส/.test(lower)) {
        add({ warmth: 11, brightness: -10, punch: 8, wildness: 5 });
        label = 'เพิ่มน้ำหนักย่านเสียงต่ำ';
      }
      if (/clean|polish|pure|smooth|สะอาด|ใส|เนียน/.test(lower)) {
        add({ wildness: -14, retro: -8, space: -4, brightness: 4 });
        label = 'ปรับเสียงให้สะอาดใสขึ้น';
      }
      if (Object.keys(deltas).length === 0) {
        add({ warmth: 12, retro: 16, brightness: -8, space: 4 });
        label = 'เพิ่มความวินเทจคลาสสิกให้ซินธ์';
      }
      const next = { ...macrosRef.current };
      const changed: string[] = [];
      for (const id of MACRO_IDS) {
        const delta = deltas[id];
        if (typeof delta !== 'number') continue;
        const before = next[id];
        next[id] = clamp(Math.round(before + delta), 0, 100);
        if (next[id] !== before) {
          const def = MACRO_DEFS.find((item) => item.id === id);
          changed.push(`${def?.label ?? id} ${next[id]}`);
        }
      }
      applyMacros(next);
      const message = `${label} · ${changed.slice(0, 4).join(' · ')} · ปุ่มทั้ง 8 ตัวอัปเดตแล้ว ลองกดคีย์ด้านล่างเพื่อฟังเสียง`;
      return { changed, message };
    },
    [applyMacros],
  );

  useEffect(() => {
    soundEngine.setPatch(presetRef.current.patch, macrosRef.current);
  }, []);

  // ---------------------------------------------------------------------------
  // Keyboard, pads, octave, pitch / mod
  // ---------------------------------------------------------------------------
  const [pressedKeys, setPressedKeys] = useState<number[]>([]);
  const pressedSourcesRef = useRef<Map<number, Set<string>>>(new Map());
  const soundingNotesRef = useRef<Map<number, number[]>>(new Map());
  const [recentNotes, setRecentNotes] = useState<number[]>([]);
  const recentNotesRef = useRef<number[]>([]);
  const [octaveOffset, setOctaveOffsetState] = useState(0);
  const octaveOffsetRef = useRef(0);
  const [pitchBend, setPitchBendState] = useState(0);
  const [modWheel, setModWheelState] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const padTimersRef = useRef<Array<number | null>>(Array(8).fill(null));

  const publishPressed = useCallback(() => {
    setPressedKeys(Array.from(pressedSourcesRef.current.keys()).sort((a, b) => a - b));
  }, []);

  const setPitchBendValue = useCallback((value: number) => {
    const next = clamp(value, -1, 1);
    setPitchBendState(next);
    soundEngine.setPitchBend(next);
  }, []);

  const setModWheelValue = useCallback((value: number) => {
    const next = clamp(value, 0, 1);
    setModWheelState(next);
    soundEngine.setModWheel(next);
  }, []);

  // Learn refs that key handlers depend on (declared here for ordering, populated below).
  const songRef = useRef<Song>(SONG_TEMPLATES[0]);
  const learnStepRef = useRef(0);
  const learnPlayingRef = useRef(false);
  const learnWaitModeRef = useRef(false);
  const learnAutoFitRef = useRef(true);
  const learnSpeedRef = useRef(1);
  const loopARef = useRef<number | null>(null);
  const loopBRef = useRef<number | null>(null);
  const waitCollectedRef = useRef<Set<number>>(new Set());
  const learnMessageTimerRef = useRef<number | null>(null);

  // Studio refs that key handlers depend on.
  const projectRef = useRef<Project>(createDemoProject());
  const selectedTrackRef = useRef('lead');
  const recordingRef = useRef(false);
  const recordSessionRef = useRef<RecordSession | null>(null);
  const studioPlayingRef = useRef(false);
  const studioLoopRef = useRef(true);

  // Forward declarations bridged with refs.
  const advanceAfterWaitRef = useRef<(collected: Set<number>) => void>(() => undefined);
  const recordKeyDownRef = useRef<(virtualNote: number, pitches: number[], velocity: number) => void>(() => undefined);
  const recordKeyUpRef = useRef<(virtualNote: number) => void>(() => undefined);
  const recordPadRef = useRef<(instrument: DrumInstrument, velocity: number) => void>(() => undefined);

  const [learnMessage, setLearnMessageState] = useState<string | null>(null);
  const setLearnMessage = useCallback((message: string | null, ms = 1300) => {
    setLearnMessageState(message);
    if (learnMessageTimerRef.current) window.clearTimeout(learnMessageTimerRef.current);
    if (message) {
      learnMessageTimerRef.current = window.setTimeout(() => setLearnMessageState(null), ms);
    }
  }, []);

  const handleKeyDown = useCallback(
    (virtualNote: number, velocity = 0.85, source = 'ui') => {
      const existing = pressedSourcesRef.current.get(virtualNote) ?? new Set<string>();
      if (existing.has(source)) return;
      existing.add(source);
      pressedSourcesRef.current.set(virtualNote, existing);
      publishPressed();

      const vel = clamp(velocity, 0.1, 1);
      const oct = octaveOffsetRef.current;
      const currentTab = tabRef.current;
      let played: number[] = [];

      const chordContext = (): { rootPc: number; mode: 'major' | 'minor' } => {
        if (currentTab === 'learn') {
          const key = songRef.current.keyName;
          return { rootPc: getKeyRootPc(key), mode: /minor/i.test(key) ? 'minor' : 'major' };
        }
        if (currentTab === 'xo') {
          const starter = getWeekndStarter(weekndStarterRef.current) ?? WEEKND_STARTERS[0];
          return { rootPc: starter.rootPc, mode: starter.mode };
        }
        return { rootPc: projectRef.current.rootPc, mode: projectRef.current.mode };
      };
      if (currentTab === 'studio') {
        const p = projectRef.current;
        const sounding = p.scaleLock ? snapToScale(virtualNote + oct * 12, p.rootPc, p.mode) : virtualNote + oct * 12;
        const selected = p.tracks.find((track) => track.id === selectedTrackRef.current);
        const useChord = oneFingerChordRef.current && selected && selected.kind !== 'drums' && selected.kind !== 'fx';
        const core = soundEngine.ensure();
        if (useChord && core) {
          played = diatonicRichChord(sounding, p.rootPc, p.mode);
          played.forEach((pitch, index) => core.noteOn(pitch, vel, index === 0 ? 'current' : 'pad'));
        } else {
          soundEngine.noteOn(sounding, vel);
          played = [sounding];
        }
      } else {
        const sounding = virtualNote + oct * 12;
        if (oneFingerChordRef.current) {
          const keyCtx = chordContext();
          const core = soundEngine.ensure();
          played = diatonicRichChord(sounding, keyCtx.rootPc, keyCtx.mode);
          if (core) {
            played.forEach((pitch, index) => core.noteOn(pitch, vel, index === 0 ? 'current' : 'pad'));
          }
        } else {
          soundEngine.noteOn(sounding, vel);
          played = [sounding];
        }
      }
      soundingNotesRef.current.set(virtualNote, played);
      const nextRecent = [...recentNotesRef.current.filter((note) => !played.includes(note)), ...played].slice(-12);
      recentNotesRef.current = nextRecent;
      setRecentNotes(nextRecent);

      if (currentTab === 'studio' && recordingRef.current && studioPlayingRef.current) {
        recordKeyDownRef.current(virtualNote, played, vel);
      }

      if (
        currentTab === 'learn' &&
        learnWaitModeRef.current &&
        learnPlayingRef.current
      ) {
        const step = songRef.current.steps[learnStepRef.current];
        if (!step) return;
        const layout = getStepLayout(step, learnAutoFitRef.current, oct);
        if (layout.virtualNotes.length === 0) {
          if (layout.cue) {
            setLearnMessage(`กด OCT ${layout.cue.direction === 'up' ? '+' : '−'} บน SMK-25 II ${layout.cue.count > 1 ? `${layout.cue.count} ครั้ง` : ''}ก่อนนะ`);
          }
          return;
        }
        if (layout.virtualNotes.includes(virtualNote)) {
          waitCollectedRef.current.add(virtualNote);
          setLearnCollectedState(Array.from(waitCollectedRef.current).sort((a, b) => a - b));
          if (layout.virtualNotes.every((note) => waitCollectedRef.current.has(note))) {
            advanceAfterWaitRef.current(new Set(waitCollectedRef.current));
          }
        } else {
          setLearnMessage('ยังไม่ใช่คีย์นี้ — ลองกดคีย์ที่สว่างอยู่ดูสิ');
        }
      }
    },
    [publishPressed, setLearnMessage],
  );

  const handleKeyUp = useCallback(
    (virtualNote: number, source = 'ui') => {
      const existing = pressedSourcesRef.current.get(virtualNote);
      if (!existing || !existing.has(source)) return;
      existing.delete(source);
      if (existing.size > 0) return;
      pressedSourcesRef.current.delete(virtualNote);
      publishPressed();
      const played = soundingNotesRef.current.get(virtualNote) ?? [];
      soundingNotesRef.current.delete(virtualNote);
      const core = soundEngine.ensure();
      if (core) {
        played.forEach((pitch) => core.noteOff(pitch));
      }
      if (recordingRef.current && studioPlayingRef.current) recordKeyUpRef.current(virtualNote);
    },
    [publishPressed],
  );

  const releaseAllKeys = useCallback(() => {
    const core = soundEngine.ensure();
    for (const played of soundingNotesRef.current.values()) {
      if (core) played.forEach((pitch) => core.noteOff(pitch));
    }
    soundingNotesRef.current.clear();
    pressedSourcesRef.current.clear();
    publishPressed();
  }, [publishPressed]);

  const pressVirtualKey = useCallback(
    (virtualNote: number, velocity = 0.85) => {
      handleKeyDown(virtualNote, velocity, 'ui');
    },
    [handleKeyDown],
  );

  const releaseVirtualKey = useCallback(
    (virtualNote: number) => {
      handleKeyUp(virtualNote, 'ui');
    },
    [handleKeyUp],
  );

  // Pad configs depend on tab, selected song and the current step layout.
  const [songs, setSongs] = useState<Song[]>(() => SONG_TEMPLATES);
  const songsRef = useRef<Song[]>(SONG_TEMPLATES);
  const [songId, setSongId] = useState<string>(SONG_TEMPLATES[0].id);
  const [learnStep, setLearnStepState] = useState(0);
  const song = useMemo(() => songs.find((item) => item.id === songId) ?? songs[0] ?? SONG_TEMPLATES[0], [songs, songId]);
  songRef.current = song;
  const [learnAutoFit, setLearnAutoFit] = useState(true);
  const stepLayout = useMemo(
    () =>
      getStepLayout(
        song.steps[Math.min(learnStep, Math.max(0, song.steps.length - 1))] ?? {
          chord: 'C',
          notes: [48, 52, 55],
          rawNotes: [48, 52, 55],
          durationBeats: 4,
          tip: '',
        },
        learnAutoFit,
        octaveOffset,
      ),
    [song, learnStep, learnAutoFit, octaveOffset],
  );

  const padConfigs = useMemo<PadConfig[]>(() => {
    if (tab === 'studio') {
      return DRUM_PAD_DEFS.map((def) => ({
        label: def.label,
        color: def.color,
        hint: `เล่นเสียง${def.label}จากชุดกลอง`,
        active: true,
      }));
    }
    if (tab === 'xo') {
      return XO_PAD_DEFS.map((def) => ({
        label: def.label,
        color: def.color,
        hint: `${def.en} — ${def.hint}`,
        active: true,
      }));
    }
    if (tab === 'learn') {
      return Array.from({ length: 8 }, (_, index) => {
        const step = song.steps[index];
        return {
          label: step ? step.chord : '—',
          color: PAD_COLORS[index],
          hint: step ? `ลองฟังคอร์ด ${step.chord} (${chordPlainName(step.chord)})` : 'แพดนี้ยังว่างอยู่',
          active: Boolean(step),
        };
      });
    }
    return AUDITION_CHORDS.map((chord, index) => ({
      label: chord,
      color: PAD_COLORS[index],
      hint: `ลองฟังคอร์ด ${chord} (${chordPlainName(chord)}) ด้วยเสียงปัจจุบัน`,
      active: true,
    }));
  }, [tab, song]);

  const triggerPad = useCallback(
    (index: number, velocity = 0.85, source: 'ui' | 'midi' = 'ui') => {
      if (index < 0 || index > 7) return;
      const vel = clamp(velocity, 0.1, 1);
      setActivePad(index);
      const key = padTimersRef.current[index];
      if (key) window.clearTimeout(key);
      padTimersRef.current[index] = window.setTimeout(() => {
        setActivePad((prev) => (prev === index ? null : prev));
      }, 180);
      const currentTab = tabRef.current;
      if (currentTab === 'studio') {
        const def = DRUM_PAD_DEFS[index];
        soundEngine.triggerDrum(def.instrument, vel);
        if (recordingRef.current && studioPlayingRef.current) {
          recordPadRef.current(def.instrument, vel);
        }
        return;
      }
      if (currentTab === 'xo') {
        const def = XO_PAD_DEFS[index];
        if (def) soundEngine.triggerXoPad(def.kind, vel);
        return;
      }
      if (currentTab === 'learn') {
        const step = songRef.current.steps[index];
        if (!step) return;
        const layout = getStepLayout(step, learnAutoFitRef.current, octaveOffsetRef.current);
        const dur = Math.min(1.8, (60 / songRef.current.bpm) * 2.4);
        soundEngine.playChord(layout.actualNotes, dur, Math.min(0.95, vel + 0.05), 'pad');
        return;
      }
      const chord = AUDITION_CHORDS[index];
      soundEngine.playChord(makeChordNotes(chord, 3), 1.25, 0.72, 'current');
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // XO / The Weeknd Sound Vault: quick-play starters and jam transport
  // ---------------------------------------------------------------------------
  const stopXoJam = useCallback(() => {
    xoJammingRef.current = false;
    if (xoJamTimerRef.current) {
      window.clearTimeout(xoJamTimerRef.current);
      xoJamTimerRef.current = null;
    }
    setXoJammingState(false);
    soundEngine.releaseAll(0.06);
  }, []);

  const startXoJam = useCallback(() => {
    const core = soundEngine.ensure();
    if (!core) return;
    const starter = getWeekndStarter(weekndStarterRef.current) ?? WEEKND_STARTERS[0];
    xoJammingRef.current = true;
    setXoJammingState(true);
    xoJamStepRef.current = 0;
    setXoJamStep(0);
    const beatSec = 60 / starter.bpm;
    const chordDur = beatSec * 4 * 0.92;
    const stepSec = beatSec / 2;
    let step = 0;
    const tick = () => {
      if (!xoJammingRef.current) return;
      const chord = starter.chords[step % starter.chords.length];
      const now = core.currentTime + 0.04;
      const chordNotes = foldIntoRange(makeChordNotes(chord, 3));
      chordNotes.forEach((note, noteIndex) => {
        core.playNote(note, 0.76, now + noteIndex * 0.008, chordDur, 'current');
      });
      const root = rootNoteForBass(chord, 2);
      starter.bassPattern.forEach((item) => {
        core.playNote(root + item.semitones, 0.8, now + item.step * stepSec, item.len * stepSec * 0.9, 'bass');
      });
      core.triggerXoPad('kick', 0.62, now);
      core.triggerXoPad('linnSnare', 0.5, now + beatSec);
      core.triggerXoPad('kick', 0.5, now + beatSec * 2);
      core.triggerXoPad('linnSnare', 0.56, now + beatSec * 3);
      core.triggerXoPad('hat', 0.34, now + stepSec);
      core.triggerXoPad('hat', 0.34, now + stepSec * 3);
      setXoJamStep(step);
      xoJamStepRef.current = step;
      step += 1;
      xoJamTimerRef.current = window.setTimeout(tick, beatSec * 4 * 1000);
    };
    tick();
  }, []);

  const toggleXoJam = useCallback(() => {
    if (xoJammingRef.current) {
      stopXoJam();
      return;
    }
    if (tabRef.current !== 'xo') {
      tabRef.current = 'xo';
      setTabState('xo');
      syncEngineSound();
    }
    startXoJam();
  }, [startXoJam, stopXoJam, syncEngineSound]);

  const selectWeekndStarter = useCallback(
    (starterId: string) => {
      const starter = getWeekndStarter(starterId);
      if (!starter) return;
      weekndStarterRef.current = starter.id;
      setWeekndStarterId(starter.id);
      selectWeekndPreset(starter.presetId, true);
      if (xoJammingRef.current) {
        // Restart the jam with the new starter's chords and sound.
        stopXoJam();
        window.setTimeout(() => {
          if (tabRef.current === 'xo') startXoJam();
        }, 120);
      }
      toast(`พร้อมเล่น: ${starter.title}`, `${starter.styleHint} · คีย์ ${starter.keyName} · ${starter.bpm} BPM`, 'success');
    },
    [selectWeekndPreset, startXoJam, stopXoJam, toast],
  );

  // ---------------------------------------------------------------------------
  // Learn & Play state and transport
  // ---------------------------------------------------------------------------
  const [learnProgress, setLearnProgressState] = useState(0);
  const learnProgressRef = useRef(0);
  const [learnPlaying, setLearnPlayingState] = useState(false);
  const [learnWaitMode, setLearnWaitModeState] = useState(false);
  const [learnSpeed, setLearnSpeedState] = useState(1);
  const [loopA, setLoopAState] = useState<number | null>(null);
  const [loopB, setLoopBState] = useState<number | null>(null);
  const [learnCompleted, setLearnCompletedState] = useState<boolean[]>(() =>
    Array(SONG_TEMPLATES[0].steps.length).fill(false),
  );
  const learnCompletedRef = useRef<boolean[]>(learnCompleted);
  const [learnCollected, setLearnCollectedState] = useState<number[]>([]);
  const [learnFinished, setLearnFinished] = useState(false);
  const learnStartPerfRef = useRef(0);

  const setLearnProgress = useCallback((value: number) => {
    learnProgressRef.current = value;
    setLearnProgressState(value);
  }, []);

  const stepDurationMs = useCallback(() => {
    return ((60 / songRef.current.bpm) * 4 * 1000) / (learnSpeedRef.current || 1);
  }, []);

  const playGuideChord = useCallback((stepIndex: number) => {
    const step = songRef.current.steps[stepIndex];
    if (!step) return;
    const layout = getStepLayout(step, learnAutoFitRef.current, octaveOffsetRef.current);
    const durSec = Math.min(2.4, (stepDurationMs() / 1000) * 0.88);
    soundEngine.playChord(layout.actualNotes, durSec, 0.7, 'pad');
  }, [stepDurationMs]);

  const markLearnCompleted = useCallback((index: number) => {
    const length = songRef.current.steps.length;
    const next = Array.from({ length }, (_, i) => learnCompletedRef.current[i] ?? false);
    next[index] = true;
    learnCompletedRef.current = next;
    setLearnCompletedState(next);
  }, []);

  const nextStepFrom = useCallback((current: number): number | null => {
    const steps = songRef.current.steps;
    const a = loopARef.current;
    const b = loopBRef.current;
    const loopActive = a !== null && b !== null && b >= a;
    if (loopActive && current >= b) return a;
    if (current >= steps.length - 1) return null;
    return current + 1;
  }, []);

  const stopLearn = useCallback(() => {
    learnPlayingRef.current = false;
    setLearnPlayingState(false);
    setLearnProgress(0);
    waitCollectedRef.current = new Set();
    setLearnCollectedState([]);
    soundEngine.releaseAll(0.07);
  }, [setLearnProgress]);

  const beginLearnStep = useCallback(
    (stepIndex: number, autoplay: boolean) => {
      learnStartPerfRef.current = performance.now();
      setLearnProgress(0);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      if (autoplay && !learnWaitModeRef.current) playGuideChord(stepIndex);
    },
    [playGuideChord, setLearnProgress],
  );

  const advanceLearnAuto = useCallback(() => {
    const current = learnStepRef.current;
    markLearnCompleted(current);
    const next = nextStepFrom(current);
    if (next === null) {
      learnPlayingRef.current = false;
      setLearnPlayingState(false);
      setLearnProgress(1);
      setLearnFinished(true);
      soundEngine.releaseAll(0.25);
      return;
    }
    learnStepRef.current = next;
    setLearnStepState(next);
    beginLearnStep(next, true);
  }, [beginLearnStep, markLearnCompleted, nextStepFrom, setLearnProgress]);

  const startLearn = useCallback(() => {
    if (learnPlayingRef.current) return;
    if (!soundEngine.ensure()) return;
    const steps = songRef.current.steps;
    let startStep = Math.min(learnStepRef.current, Math.max(0, steps.length - 1));
    const a = loopARef.current;
    const b = loopBRef.current;
    if (learnFinished) {
      startStep = a !== null && b !== null && b >= a ? a : 0;
      setLearnFinished(false);
    } else if (a !== null && b !== null && b >= a && (startStep < a || startStep > b)) {
      startStep = a;
    }
    learnStepRef.current = startStep;
    setLearnStepState(startStep);
    learnPlayingRef.current = true;
    setLearnPlayingState(true);
    beginLearnStep(startStep, true);
  }, [beginLearnStep, learnFinished]);

  const toggleLearnPlay = useCallback(() => {
    if (learnPlayingRef.current) stopLearn();
    else startLearn();
  }, [startLearn, stopLearn]);

  const advanceAfterWait = useCallback(
    (collected: Set<number>) => {
      const current = learnStepRef.current;
      markLearnCompleted(current);
      const currentStep = songRef.current.steps[current];
      const next = nextStepFrom(current);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      if (next === null) {
        learnPlayingRef.current = false;
        setLearnPlayingState(false);
        setLearnProgress(1);
        setLearnFinished(true);
        setLearnMessage(`เยี่ยมมาก — เล่น “${songRef.current.title}” ครบทุกคอร์ดแล้ว!`, 3200);
        return;
      }
      setLearnMessage(`เก่งมาก! ผ่าน ${currentStep?.chord ?? 'คอร์ด'} แล้ว — ต่อไป: ${songRef.current.steps[next]?.chord ?? ''}`, 1200);
      learnStepRef.current = next;
      setLearnStepState(next);
      learnStartPerfRef.current = performance.now();
      setLearnProgress(0);
      void collected;
    },
    [markLearnCompleted, nextStepFrom, setLearnMessage, setLearnProgress],
  );

  advanceAfterWaitRef.current = advanceAfterWait;

  // Auto-play loop for normal (non-Wait) mode.
  useEffect(() => {
    if (!learnPlaying || learnWaitMode) return;
    let raf = 0;
    let lastPaint = 0;
    const tick = () => {
      if (!learnPlayingRef.current || learnWaitModeRef.current) return;
      const now = performance.now();
      const dur = stepDurationMs();
      const elapsed = now - learnStartPerfRef.current;
      if (now - lastPaint > 40) {
        setLearnProgress(clamp(elapsed / Math.max(1, dur), 0, 1));
        lastPaint = now;
      }
      if (elapsed >= dur) {
        advanceLearnAuto();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advanceLearnAuto, learnPlaying, learnStep, learnSpeed, learnWaitMode, setLearnProgress, songId, stepDurationMs]);

  const restartLearn = useCallback(() => {
    stopLearn();
    setLearnFinished(false);
    const a = loopARef.current;
    const b = loopBRef.current;
    const startStep = a !== null && b !== null && b >= a ? a : 0;
    learnStepRef.current = startStep;
    setLearnStepState(startStep);
    learnStartPerfRef.current = performance.now();
    setLearnMessage(null);
  }, [setLearnMessage, stopLearn]);

  const jumpToStep = useCallback(
    (index: number) => {
      const steps = songRef.current.steps;
      const safe = clamp(index, 0, Math.max(0, steps.length - 1));
      learnStepRef.current = safe;
      setLearnStepState(safe);
      learnStartPerfRef.current = performance.now();
      setLearnProgress(0);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      setLearnFinished(false);
      soundEngine.releaseAll(0.05);
      if (learnPlayingRef.current && !learnWaitModeRef.current) playGuideChord(safe);
    },
    [playGuideChord, setLearnProgress],
  );

  const setLearnWaitMode = useCallback(
    (value: boolean) => {
      learnWaitModeRef.current = value;
      setLearnWaitModeState(value);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      learnStartPerfRef.current = performance.now();
      setLearnProgress(0);
      if (value && !learnPlayingRef.current) {
        if (!soundEngine.ensure()) return;
        const a = loopARef.current;
        const b = loopBRef.current;
        let startStep = Math.min(learnStepRef.current, songRef.current.steps.length - 1);
        if (learnFinished) {
          startStep = a !== null && b !== null && b >= a ? a : 0;
          setLearnFinished(false);
        }
        learnStepRef.current = startStep;
        setLearnStepState(startStep);
        learnPlayingRef.current = true;
        setLearnPlayingState(true);
        beginLearnStep(startStep, false);
        setLearnMessage('เปิดโหมดรอให้กดถูกแล้ว — กดคีย์ที่สว่างเพื่อไปคอร์ดถัดไปได้เลย', 2400);
      } else if (!value && learnPlayingRef.current) {
        // Switch live to auto-play; the next chord will sound on the next step.
      }
    },
    [beginLearnStep, setLearnMessage, setLearnProgress],
  );

  const toggleAutoFit = useCallback(() => {
    const next = !learnAutoFitRef.current;
    learnAutoFitRef.current = next;
    setLearnAutoFit(next);
    waitCollectedRef.current = new Set();
    setLearnCollectedState([]);
    learnStartPerfRef.current = performance.now();
    setLearnProgress(0);
    setLearnMessage(next ? 'เปิดพอดี 25 คีย์แล้ว — ทุกโน้ตถูกจัดให้อยู่ในคีย์บอร์ดของคุณ' : 'ปิดพอดี 25 คีย์แล้ว — คอร์ดจะเล่นในระดับเสียงเดิม', 2200);
    if (learnPlayingRef.current && !learnWaitModeRef.current) playGuideChord(learnStepRef.current);
  }, [playGuideChord, setLearnMessage, setLearnProgress]);

  const setLearnSpeedValue = useCallback(
    (value: number) => {
      const next = clamp(value, 0.5, 1);
      learnSpeedRef.current = next;
      setLearnSpeedState(next);
      learnStartPerfRef.current = performance.now() - learnProgressRef.current * stepDurationMs();
    },
    [stepDurationMs],
  );

  const setLoopA = useCallback(() => {
    const current = learnStepRef.current;
    loopARef.current = current;
    setLoopAState(current);
    const b = loopBRef.current;
    if (b !== null && b < current) {
      loopBRef.current = current;
      setLoopBState(current);
    }
    setLearnMessage(`ตั้งจุดเริ่มวนซ้ำ (A) ที่ ${songRef.current.steps[current]?.chord ?? `ห้อง ${current + 1}`} แล้ว`, 1400);
  }, [setLearnMessage]);

  const setLoopB = useCallback(() => {
    const current = learnStepRef.current;
    let a = loopARef.current;
    if (a === null) {
      a = 0;
      loopARef.current = 0;
      setLoopAState(0);
    }
    if (current < a) {
      loopARef.current = current;
      setLoopAState(current);
      loopBRef.current = a;
      setLoopBState(a);
      setLearnMessage(`ตั้งช่วงวนซ้ำแล้ว: ห้อง ${current + 1} ถึง ${a + 1}`, 1500);
      return;
    }
    loopBRef.current = current;
    setLoopBState(current);
    setLearnMessage(`ตั้งช่วงวนซ้ำแล้ว: ห้อง ${a + 1} ถึง ${current + 1}`, 1500);
    if (learnStepRef.current < a || learnStepRef.current > current) {
      jumpToStep(a);
    }
  }, [jumpToStep, setLearnMessage]);

  const clearLoop = useCallback(() => {
    loopARef.current = null;
    loopBRef.current = null;
    setLoopAState(null);
    setLoopBState(null);
    setLearnMessage('ล้างช่วงวนซ้ำแล้ว', 1100);
  }, [setLearnMessage]);

  const loadSong = useCallback(
    (nextSong: Song) => {
      stopLearn();
      const nextSongs = [nextSong, ...songsRef.current.filter((item) => item.id !== nextSong.id)];
      songsRef.current = nextSongs;
      setSongs(nextSongs);
      songRef.current = nextSong;
      setSongId(nextSong.id);
      learnStepRef.current = 0;
      setLearnStepState(0);
      const completed = Array(nextSong.steps.length).fill(false);
      learnCompletedRef.current = completed;
      setLearnCompletedState(completed);
      loopARef.current = null;
      loopBRef.current = null;
      setLoopAState(null);
      setLoopBState(null);
      setLearnFinished(false);
      setLearnMessage(null);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      setLearnProgress(0);
      soundEngine.releaseAll(0.06);
    },
    [setLearnMessage, setLearnProgress, stopLearn],
  );

  const selectSong = useCallback(
    (nextId: string) => {
      const found = songsRef.current.find((item) => item.id === nextId);
      if (found) loadSong(found);
    },
    [loadSong],
  );

  const importMidiFile = useCallback(
    async (file: File): Promise<boolean> => {
      try {
        const buffer = await file.arrayBuffer();
        const imported = importMidiAsSong(buffer, file.name);
        loadSong(imported);
        toast('นำเข้าไฟล์ MIDI สำเร็จ', `${imported.title} · ${imported.steps.length} ขั้นที่เล่นได้ · ${imported.bpm} BPM`, 'success');
        return true;
      } catch (error) {
        toast(
          'อ่านไฟล์ MIDI นี้ไม่ได้',
          error instanceof Error ? error.message : 'ลองเลือกไฟล์ .mid อีกไฟล์ดูนะ',
          'warn',
        );
        return false;
      }
    },
    [loadSong, toast],
  );

  const generateAiSong = useCallback(
    (prompt: string): Song => {
      const generated = generateSongFromPrompt(prompt);
      loadSong(generated);
      toast('ร่างเพลงใหม่เสร็จแล้ว', `${generated.title} · ${generated.steps.length} คอร์ด · ${generated.bpm} BPM`, 'success');
      return generated;
    },
    [loadSong, toast],
  );

  const changeOctave = useCallback(
    (delta: number) => {
      const next = clamp(octaveOffsetRef.current + delta, -2, 2);
      if (next === octaveOffsetRef.current) return;
      octaveOffsetRef.current = next;
      setOctaveOffsetState(next);
      releaseAllKeys();
      soundEngine.releaseAll(0.04);
      waitCollectedRef.current = new Set();
      setLearnCollectedState([]);
      learnStartPerfRef.current = performance.now();
      setLearnProgress(0);
      const label = `C${3 + next}–C${5 + next}`;
      setLearnMessage(`เลื่อนอ็อกเทฟแล้ว: คีย์ตอนนี้เริ่มที่ ${label}`, 1400);
    },
    [releaseAllKeys, setLearnMessage, setLearnProgress],
  );

  const resetOctave = useCallback(() => {
    changeOctave(-octaveOffsetRef.current);
  }, [changeOctave]);

  // ---------------------------------------------------------------------------
  // Studio state and transport
  // ---------------------------------------------------------------------------
  const [project, setProjectState] = useState<Project>(createDemoProject);
  const [selectedTrackId, setSelectedTrackIdState] = useState('lead');
  const [studioPlaying, setStudioPlayingState] = useState(false);
  const [studioPlayhead, setStudioPlayheadState] = useState(0);
  const studioPlayheadRef = useRef(0);
  const [studioBar, setStudioBarState] = useState(0);
  const studioBarRef = useRef(0);
  const [studioLoop, setStudioLoopState] = useState(true);
  const [recording, setRecordingState] = useState(false);
  const [exporting, setExporting] = useState<StudioExportFormat | null>(null);
  const exportingRef = useRef(false);

  const barTimerRef = useRef<number | null>(null);
  const stopTimerRef = useRef<number | null>(null);
  const nextBarRef = useRef(0);
  const nextTimeRef = useRef(0);
  const playStartPerfRef = useRef(0);
  const playStartBarRef = useRef(0);

  const setProject = useCallback((updater: Project | ((prev: Project) => Project)) => {
    const next = typeof updater === 'function' ? (updater as (prev: Project) => Project)(projectRef.current) : updater;
    projectRef.current = next;
    setProjectState(next);
  }, []);

  const setSelectedTrackId = useCallback((id: string) => {
    selectedTrackRef.current = id;
    setSelectedTrackIdState(id);
  }, []);

  const clearStudioTimers = useCallback(() => {
    if (barTimerRef.current) window.clearTimeout(barTimerRef.current);
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current);
    barTimerRef.current = null;
    stopTimerRef.current = null;
  }, []);

  const scheduleNextBar = useCallback(() => {
    if (!studioPlayingRef.current) return;
    const core = soundEngine.ensure();
    if (!core) return;
    const p = projectRef.current;
    let bar = nextBarRef.current;
    if (bar >= p.bars) {
      if (!studioLoopRef.current) return;
      bar = 0;
    }
    const barDur = barDurationSeconds(p);
    scheduleStudioBar(core, p, bar, nextTimeRef.current, barDur);
    nextTimeRef.current += barDur;
    const next = bar + 1;
    if (next >= p.bars) {
      if (studioLoopRef.current) {
        nextBarRef.current = 0;
      } else {
        nextBarRef.current = p.bars;
        const waitMs = Math.max(30, (nextTimeRef.current - core.currentTime) * 1000);
        stopTimerRef.current = window.setTimeout(() => {
          if (studioPlayingRef.current) finishStudioAtEndRef.current();
        }, waitMs);
        return;
      }
    } else {
      nextBarRef.current = next;
    }
    const delay = Math.max(25, (nextTimeRef.current - core.currentTime - 0.12) * 1000);
    barTimerRef.current = window.setTimeout(() => scheduleNextBarRef.current(), delay);
  }, []);

  const scheduleNextBarRef = useRef(scheduleNextBar);
  scheduleNextBarRef.current = scheduleNextBar;
  const finishStudioAtEndRef = useRef<() => void>(() => undefined);

  const startStudio = useCallback(
    (fromBar?: number) => {
      const core = soundEngine.ensure();
      if (!core) return;
      clearStudioTimers();
      const p = projectRef.current;
      let bar = fromBar ?? (studioPlayheadRef.current >= p.bars ? 0 : Math.floor(studioPlayheadRef.current));
      if (!Number.isFinite(bar) || bar < 0) bar = 0;
      if (bar >= p.bars) bar = 0;
      studioPlayingRef.current = true;
      setStudioPlayingState(true);
      playStartPerfRef.current = performance.now();
      playStartBarRef.current = bar;
      studioPlayheadRef.current = bar;
      studioBarRef.current = bar;
      setStudioPlayheadState(bar);
      setStudioBarState(bar);
      nextBarRef.current = bar;
      nextTimeRef.current = core.currentTime + 0.09;
      scheduleNextBarRef.current();
    },
    [clearStudioTimers],
  );

  // Record helpers ------------------------------------------------------------
  const beginRecording = useCallback(() => {
    const core = soundEngine.ensure();
    if (!core) return;
    if (!studioPlayingRef.current) startStudio();
    const p = projectRef.current;
    const rawNow = playStartBarRef.current + (performance.now() - playStartPerfRef.current) / (barDurationSeconds(p) * 1000);
    const startBar = clamp(Math.floor(studioPlayheadRef.current), 0, p.bars - 1);
    const active = projectRef.current.tracks.find((track) => track.id === selectedTrackRef.current);
    const targetTrackId = active && active.kind !== 'drums' && active.kind !== 'fx' ? active.id : 'lead';
    recordSessionRef.current = {
      startPerf: performance.now(),
      startBar,
      startRawBar: rawNow,
      offsetSteps: Math.max(0, (rawNow - startBar) * 16),
      targetTrackId,
      activeNotes: new Map(),
      notes: [],
      drums: [],
    };
    recordingRef.current = true;
    setRecordingState(true);
    toast('พร้อมอัดเสียงแล้ว', 'กดคีย์หรือตีแพดได้เลย ระบบจัดจังหวะให้อัตโนมัติเมื่อหยุดอัด', 'info');
  }, [startStudio, toast]);

  const finishRecording = useCallback(() => {
    const session = recordSessionRef.current;
    if (!session) return;
    const p = projectRef.current;
    const barDurMs = barDurationSeconds(p) * 1000;
    const nowStep = ((performance.now() - session.startPerf) / barDurMs) * 16 + session.offsetSteps;
    // Finalize any keys still held.
    for (const active of session.activeNotes.values()) {
      const length = Math.max(0.5, Math.round(nowStep - active.startStepRaw));
      for (const pitch of active.pitches) {
        session.notes.push({ note: pitch, startStep: active.startStep, lengthSteps: clamp(length, 0.5, 16), velocity: active.velocity });
      }
    }
    session.activeNotes.clear();
    let nextProject = projectRef.current;
    const startBar = clamp(session.startBar, 0, p.bars - 1);
    let attached = 0;

    const melodic = session.notes.filter((note) => note.startStep >= 0 && note.startStep < 64);
    if (melodic.length > 0) {
      const maxStep = Math.max(...melodic.map((note) => note.startStep + note.lengthSteps));
      const lengthBars = clamp(Math.ceil(maxStep / 16), 1, Math.min(4, p.bars - startBar));
      const clipped = melodic
        .filter((note) => note.startStep < lengthBars * 16)
        .map((note) => ({ ...note, lengthSteps: clamp(note.lengthSteps, 0.5, lengthBars * 16 - note.startStep) }));
      if (clipped.length > 0) {
        nextProject = placeClipInRange(
          nextProject,
          session.targetTrackId,
          createClip(session.targetTrackId as TrackKind, startBar, lengthBars, 'Your Take', 'a', { takeNotes: clipped }),
        );
        attached += 1;
      }
    }
    const drums = session.drums.filter((hit) => hit.step >= 0 && hit.step < 64);
    if (drums.length > 0) {
      const maxStep = Math.max(...drums.map((hit) => hit.step)) + 1;
      const lengthBars = clamp(Math.ceil(maxStep / 16), 1, Math.min(4, p.bars - startBar));
      nextProject = placeClipInRange(
        nextProject,
        'drums',
        createClip('drums', startBar, lengthBars, 'Your Beat', 'a', {
          takeDrums: drums.filter((hit) => hit.step < lengthBars * 16),
        }),
      );
      attached += 1;
    }
    setProject(nextProject);
    recordSessionRef.current = null;
    recordingRef.current = false;
    setRecordingState(false);
    if (attached > 0) {
      const notesCount = melodic.length;
      const drumsCount = drums.length;
      toast(
        'เพิ่มท่อนที่อัดแล้วลงในเพลงเรียบร้อย',
        `${p.autoQuantize ? 'จัดเข้าจังหวะให้อัตโนมัติ' : 'คงจังหวะตามที่เล่น'} · ${notesCount > 0 ? `${notesCount} โน้ต` : ''}${notesCount > 0 && drumsCount > 0 ? ' + ' : ''}${drumsCount > 0 ? `กลอง ${drumsCount} ครั้ง` : ''}`,
        'success',
      );
    } else {
      toast('ยังไม่มีอะไรถูกอัดเลย', 'กดปุ่มอัดเสียง แล้วเล่นคีย์หรือตีแพดระหว่างที่เพลงกำลังเล่น', 'info');
    }
  }, [setProject, toast]);

  const finishRecordingRef = useRef(finishRecording);
  finishRecordingRef.current = finishRecording;

  const finishStudioAtEnd = useCallback(() => {
    clearStudioTimers();
    if (recordingRef.current) finishRecordingRef.current();
    studioPlayingRef.current = false;
    setStudioPlayingState(false);
    soundEngine.releaseAll(0.05);
    studioPlayheadRef.current = 0;
    studioBarRef.current = 0;
    setStudioPlayheadState(0);
    setStudioBarState(0);
    studioBarRef.current = 0;
  }, [clearStudioTimers]);
  finishStudioAtEndRef.current = finishStudioAtEnd;

  const toggleStudioPlay = useCallback(() => {
    if (studioPlayingRef.current) {
      if (recordingRef.current) finishRecordingRef.current();
      clearStudioTimers();
      studioPlayingRef.current = false;
      setStudioPlayingState(false);
      soundEngine.releaseAll(0.06);
    } else {
      startStudio();
    }
  }, [clearStudioTimers, startStudio]);

  const stopStudio = useCallback(() => {
    if (recordingRef.current) finishRecordingRef.current();
    clearStudioTimers();
    studioPlayingRef.current = false;
    setStudioPlayingState(false);
    soundEngine.releaseAll(0.06);
    studioPlayheadRef.current = 0;
    studioBarRef.current = 0;
    setStudioPlayheadState(0);
    setStudioBarState(0);
  }, [clearStudioTimers]);

  const toggleStudioLoop = useCallback(() => {
    const next = !studioLoopRef.current;
    studioLoopRef.current = next;
    setStudioLoopState(next);
  }, []);

  const toggleRecord = useCallback(() => {
    if (recordingRef.current) finishRecordingRef.current();
    else beginRecording();
  }, [beginRecording]);

  // Recording capture callbacks.
  recordKeyDownRef.current = (virtualNote, pitches, velocity) => {
    const session = recordSessionRef.current;
    if (!session) return;
    const p = projectRef.current;
    const barDurMs = barDurationSeconds(p) * 1000;
    const relSteps = ((performance.now() - session.startPerf) / barDurMs) * 16;
    const clipStepRaw = session.offsetSteps + relSteps;
    if (clipStepRaw >= 64) return;
    const startStep = p.autoQuantize ? Math.round(clipStepRaw) : Math.round(clipStepRaw * 4) / 4;
    session.activeNotes.set(virtualNote, {
      startStepRaw: clipStepRaw,
      startStep,
      pitches: [...pitches],
      velocity,
    });
  };

  recordKeyUpRef.current = (virtualNote) => {
    const session = recordSessionRef.current;
    if (!session) return;
    const active = session.activeNotes.get(virtualNote);
    if (!active) return;
    session.activeNotes.delete(virtualNote);
    const p = projectRef.current;
    const barDurMs = barDurationSeconds(p) * 1000;
    const relSteps = ((performance.now() - session.startPerf) / barDurMs) * 16;
    const nowRaw = session.offsetSteps + relSteps;
    let length = p.autoQuantize ? Math.round(nowRaw) - active.startStep : Math.round((nowRaw - active.startStepRaw) * 4) / 4;
    if (p.autoQuantize && length < 1) length = 1;
    length = clamp(length, 0.5, 16);
    for (const pitch of active.pitches) {
      session.notes.push({ note: pitch, startStep: active.startStep, lengthSteps: length, velocity: active.velocity });
    }
  };

  recordPadRef.current = (instrument, velocity) => {
    const session = recordSessionRef.current;
    if (!session) return;
    const p = projectRef.current;
    const barDurMs = barDurationSeconds(p) * 1000;
    const relSteps = ((performance.now() - session.startPerf) / barDurMs) * 16;
    const clipStepRaw = session.offsetSteps + relSteps;
    if (clipStepRaw >= 64) return;
    const step = p.autoQuantize ? Math.round(clipStepRaw) : Math.round(clipStepRaw * 4) / 4;
    session.drums.push({ instrument, step, velocity });
  };

  // Playhead animation while Studio is rolling.
  useEffect(() => {
    if (!studioPlaying) return;
    let raf = 0;
    let lastPaint = 0;
    const tick = (now: number) => {
      if (!studioPlayingRef.current) return;
      if (now - lastPaint >= 32) {
        lastPaint = now;
        const p = projectRef.current;
        const barDurMs = barDurationSeconds(p) * 1000;
        const raw = playStartBarRef.current + (now - playStartPerfRef.current) / barDurMs;
        let pos: number;
        if (studioLoopRef.current) {
          pos = ((raw % p.bars) + p.bars) % p.bars;
        } else {
          pos = clamp(raw, 0, p.bars);
        }
        studioPlayheadRef.current = pos;
        setStudioPlayheadState(pos);
        const bar = Math.min(p.bars - 1, Math.floor(pos));
        if (bar !== studioBarRef.current) {
          studioBarRef.current = bar;
          setStudioBarState(bar);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [studioPlaying]);

  useEffect(() => {
    return () => {
      clearStudioTimers();
      if (xoJamTimerRef.current) window.clearTimeout(xoJamTimerRef.current);
      soundEngine.releaseAll(0.04);
    };
  }, [clearStudioTimers]);

  // Studio edit actions.
  const toggleCell = useCallback(
    (trackId: string, bar: number) => {
      setProject((prev) => toggleProjectCell(prev, trackId, bar));
    },
    [setProject],
  );

  const toggleMute = useCallback(
    (trackId: string) => {
      setProject((prev) => ({
        ...prev,
        tracks: prev.tracks.map((track) => (track.id === trackId ? { ...track, muted: !track.muted } : track)),
      }));
    },
    [setProject],
  );

  const setProjectTitle = useCallback(
    (title: string) => setProject((prev) => ({ ...prev, title: title.slice(0, 60) })),
    [setProject],
  );

  const setProjectBpm = useCallback(
    (bpm: number) => {
      setProject((prev) => ({ ...prev, bpm: clamp(Math.round(bpm), 60, 160) }));
    },
    [setProject],
  );

  const setProjectKey = useCallback(
    (keyName: string) => {
      const option = KEY_OPTIONS.find((item) => item.name === keyName);
      if (!option) return;
      setProject((prev) => ({
        ...prev,
        keyName: option.name,
        rootPc: option.rootPc,
        mode: option.mode,
        chords: repeatChords(progressionForKey(option.rootPc, option.mode), prev.bars),
      }));
    },
    [setProject],
  );

  const setGroove = useCallback(
    (grooveId: string, silent = false) => {
      const groove = getGroove(grooveId);
      setProject((prev) => ({ ...prev, grooveId: groove.id }));
      if (!silent) toast('เปลี่ยนจังหวะกลองแล้ว', `${groove.name} · ${groove.blurb}`, 'success');
    },
    [setProject, toast],
  );

  const setScaleLock = useCallback(
    (value: boolean) => setProject((prev) => ({ ...prev, scaleLock: value })),
    [setProject],
  );
  const setEasyChord = useCallback(
    (value: boolean) => setProject((prev) => ({ ...prev, easyChord: value })),
    [setProject],
  );
  const setAutoQuantize = useCallback(
    (value: boolean) => setProject((prev) => ({ ...prev, autoQuantize: value })),
    [setProject],
  );

  const addTrack = useCallback(
    (kind: TrackKind) => {
      setProject((prev) => addOptionalTrack(prev, kind));
    },
    [setProject],
  );

  const removeTrack = useCallback(
    (trackId: string) => {
      setProject((prev) => removeOptionalTrack(prev, trackId));
      if (selectedTrackRef.current === trackId) {
        selectedTrackRef.current = 'lead';
        setSelectedTrackIdState('lead');
      }
    },
    [setProject],
  );

  const exportStudio = useCallback(
    async (format: StudioExportFormat) => {
      if (exportingRef.current) return;
      exportingRef.current = true;
      setExporting(format);
      try {
        const result = await exportProject(projectRef.current, format, presetRef.current.patch, macrosRef.current);
        toast(
          `ไฟล์ ${format.toUpperCase()} พร้อมแล้ว`,
          format === 'midi' ? `ดาวน์โหลด ${result.filename} แล้ว — เปิดได้ในแอปดนตรีทั่วไป` : `ดาวน์โหลด ${result.filename} แล้ว · เพลงยาว ${Math.round(result.seconds)} วินาที`,
          'success',
        );
      } catch (error) {
        toast(`ส่งออก ${format.toUpperCase()} ไม่สำเร็จ`, error instanceof Error ? error.message : 'ลองใหม่อีกครั้งนะ', 'warn');
      } finally {
        exportingRef.current = false;
        setExporting(null);
      }
    },
    [toast],
  );

  // ---------------------------------------------------------------------------
  // MIDI (WebMIDI) integration
  // ---------------------------------------------------------------------------
  const [midi, setMidiState] = useState<MidiState>(initialMidiState);
  const [midiModalOpen, setMidiModalOpen] = useState(false);
  const midiAccessRef = useRef<MIDIAccess | null>(null);
  const selectedInputRef = useRef<string | null>(null);
  const lastKnobRawRef = useRef<Array<number | null>>(Array(8).fill(null));
  const midiKnobModeRef = useRef<'absolute' | 'relative'>('absolute');
  const midiKeyRangeRef = useRef<'auto' | 'c3' | 'c4'>('auto');
  const midiHardwareOffsetRef = useRef(0);
  const incomingMidiRef = useRef<(data: number[]) => void>(() => undefined);

  const bindMidiInputs = useCallback(
    (access: MIDIAccess, preferredId?: string | null) => {
      const all = Array.from(access.inputs.values());
      const infos = all.map((input) => ({
        id: input.id,
        name: input.name ?? 'อุปกรณ์ MIDI',
        manufacturer: input.manufacturer ?? '',
      }));
      const smk = all.find((input) => /smk[\s_-]?25|m[\s_-]?vave|sinco/i.test(`${input.name ?? ''} ${input.manufacturer ?? ''}`));
      const target = smk ?? all.find((input) => input.id === (preferredId ?? selectedInputRef.current)) ?? all[0] ?? null;
      all.forEach((input) => {
        input.onmidimessage = null;
      });
      selectedInputRef.current = target?.id ?? null;
      if (target) {
        target.onmidimessage = (event: MIDIMessageEvent) => {
          if (event.data) incomingMidiRef.current(Array.from(event.data));
        };
      }
      lastKnobRawRef.current = Array(8).fill(null);
      midiHardwareOffsetRef.current = midiKeyRangeRef.current === 'c4' ? 12 : 0;
      setMidiState((prev) => ({
        ...prev,
        inputs: infos,
        status: target ? 'connected' : 'demo',
        deviceName: target?.name ?? null,
        deviceId: target?.id ?? null,
        error: target ? null : 'ยังไม่พบอุปกรณ์ MIDI เสียบคีย์บอร์ด SMK-25 II ด้วยสาย USB-C แล้วกด "ค้นหาใหม่" อีกครั้ง',
      }));
    },
    [],
  );

  const connectMidi = useCallback(async () => {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
      setMidiState((prev) => ({
        ...prev,
        status: 'unsupported',
        error: 'เบราว์เซอร์นี้เข้าถึง MIDI โดยตรงไม่ได้ ใช้ Chrome หรือ Edge เพื่อเชื่อมต่อคีย์บอร์ดจริง หรือจะเล่นด้วยเมาส์บนคีย์บอร์ดจำลองก็ได้เช่นกัน',
      }));
      return;
    }
    setMidiState((prev) => ({ ...prev, status: 'requesting', error: null }));
    try {
      if (!midiAccessRef.current) {
        const access = await navigator.requestMIDIAccess({ sysex: false });
        midiAccessRef.current = access;
        access.onstatechange = () => {
          if (midiAccessRef.current) bindMidiInputs(midiAccessRef.current, selectedInputRef.current);
        };
      }
      bindMidiInputs(midiAccessRef.current, selectedInputRef.current);
    } catch (error) {
      setMidiState((prev) => ({
        ...prev,
        status: 'denied',
        error:
          error instanceof Error
            ? `ไม่ได้รับอนุญาตให้ใช้ MIDI (${error.message}) แต่คุณยังเล่นทุกอย่างด้วยคีย์บอร์ดจำลองบนจอได้ตามปกติ`
            : 'ไม่ได้รับอนุญาตให้ใช้ MIDI แต่คุณยังเล่นทุกอย่างด้วยคีย์บอร์ดจำลองบนจอได้ตามปกติ',
      }));
    }
  }, [bindMidiInputs]);

  const refreshMidi = useCallback(() => {
    if (midiAccessRef.current) bindMidiInputs(midiAccessRef.current, selectedInputRef.current);
    else void connectMidi();
  }, [bindMidiInputs, connectMidi]);

  const selectMidiInput = useCallback(
    (id: string) => {
      selectedInputRef.current = id;
      if (midiAccessRef.current) bindMidiInputs(midiAccessRef.current, id);
    },
    [bindMidiInputs],
  );

  const setKnobMode = useCallback((mode: 'absolute' | 'relative') => {
    midiKnobModeRef.current = mode;
    lastKnobRawRef.current = Array(8).fill(null);
    setMidiState((prev) => ({ ...prev, knobMode: mode }));
  }, []);

  const setMidiKeyRange = useCallback((mode: 'auto' | 'c3' | 'c4') => {
    midiKeyRangeRef.current = mode;
    const offset = mode === 'c4' ? 12 : 0;
    midiHardwareOffsetRef.current = offset;
    setMidiState((prev) => ({ ...prev, keyRange: mode, octaveCalibration: offset }));
  }, []);

  const disconnectMidi = useCallback(() => {
    const access = midiAccessRef.current;
    if (access) {
      access.onstatechange = null;
      access.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
    }
    selectedInputRef.current = null;
    setMidiState((prev) => ({
      ...prev,
      status: 'demo',
      deviceName: null,
      deviceId: null,
      error: null,
    }));
  }, []);

  const simulateMidiMessage = useCallback(
    (data: number[]) => {
      if (data.length === 0) return;
      const status = data[0];
      const type = status & 0xf0;
      const channel = status & 0x0f;
      const d1 = data[1] ?? 0;
      const d2 = data[2] ?? 0;
      const setLast = (text: string) => setMidiState((prev) => (prev.lastMessage === text ? prev : { ...prev, lastMessage: text }));

      // Pads live on MIDI channel 10 (index 9), matching the hardware's 0x99 status.
      if (channel === 9) {
        if (type === 0x90 && d2 > 0) {
          const pad = padIndexFromMidi(d1);
          if (pad !== null) {
            triggerPad(pad, clamp(d2 / 127, 0.15, 1), 'midi');
            setLast(`แพด ${pad + 1} · น้ำหนัก ${d2}`);
          }
        }
        return;
      }

      if (type === 0x90 && d2 > 0) {
        // Auto alignment: a key above C5 means the controller's leftmost key likely sends C4 (60).
        if (midiKeyRangeRef.current === 'auto' && midiHardwareOffsetRef.current === 0 && d1 > 72) {
          midiHardwareOffsetRef.current = 12;
          setMidiState((prev) => ({ ...prev, octaveCalibration: 12 }));
        }
        const virtual = normalizeMidiToVirtual(d1, octaveOffsetRef.current, midiHardwareOffsetRef.current);
        if (virtual !== null) {
          handleKeyDown(virtual, clamp(d2 / 127, 0.15, 1), 'midi');
          setLast(`คีย์ ${noteNameWithOctave(d1)}`);
        }
      } else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
        const virtual = normalizeMidiToVirtual(d1, octaveOffsetRef.current, midiHardwareOffsetRef.current);
        if (virtual !== null) handleKeyUp(virtual, 'midi');
      } else if (type === 0xb0 && channel === 0) {
        if (d1 === 1) {
          setModWheelValue(d2 / 127);
          setLast(`แถบมอดูเลชัน ${d2}`);
        } else if (d1 >= 30 && d1 <= 37) {
          const index = d1 - 30;
          const previous = lastKnobRawRef.current[index];
          let delta = 0;
          if (midiKnobModeRef.current === 'relative') {
            const rel = d2 >= 64 ? d2 - 128 : d2;
            delta = rel * 1.6;
          } else if (previous === null || previous === undefined) {
            lastKnobRawRef.current[index] = d2;
            delta = 0;
          } else {
            let diff = d2 - previous;
            if (diff > 64) diff -= 128;
            if (diff < -64) diff += 128;
            delta = diff * 0.85;
          }
          lastKnobRawRef.current[index] = d2;
          if (delta !== 0) {
            if (tabRef.current === 'xo') {
              nudgeWeekndMacro(index, delta);
              setLast(`ปุ่มหมุน ${index + 1} · ${XO_MACRO_DEFS[index]?.dockLabel ?? ''}`);
            } else {
              nudgeMacro(index, delta);
              setLast(`ปุ่มหมุน ${index + 1} · ${MACRO_DEFS[index]?.dockLabel ?? ''}`);
            }
          }
        }
      } else if (type === 0xe0) {
        const raw = (d2 << 7) | d1;
        const bend = (raw - 8192) / 8192;
        setPitchBendValue(bend);
        setLast(`พิทช์ ${bend >= 0 ? '+' : ''}${Math.round(bend * 100)}%`);
      }
    },
    [handleKeyDown, handleKeyUp, nudgeMacro, nudgeWeekndMacro, setModWheelValue, setPitchBendValue, triggerPad],
  );

  incomingMidiRef.current = simulateMidiMessage;

  // Try a silent reconnect if permission was granted in a previous visit.
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
      setMidiState((prev) => ({ ...prev, status: 'unsupported' }));
      return;
    }
    const permissions = navigator.permissions as Permissions | undefined;
    if (permissions?.query) {
      permissions
        .query({ name: 'midi' as PermissionName })
        .then((result) => {
          if (result.state === 'granted') void connectMidi();
        })
        .catch(() => undefined);
    }
  }, [connectMidi]);

  // ---------------------------------------------------------------------------
  // AI Coach, MCP bridge and external command execution
  // ---------------------------------------------------------------------------
  const [messages, setMessages] = useState<CoachMessage[]>(() => [
    {
      id: 'welcome-coach',
      role: 'assistant',
      time: Date.now(),
      text: 'สวัสดี เราชื่อนอวา (Nova) เป็นครูสอนดนตรีและโปรดิวเซอร์คู่ใจของคุณ ถามได้เลยว่าทำไมคอร์ดนี้ฟังดูเศร้า หรือบอกว่าอยากให้ปรับอะไร แล้วเราจะทำให้ทันทีในสตูดิโอ',
      action: {
        title: 'ลองถามข้อเหล่านี้ดู',
        detail: 'ผู้ช่วยในเครื่อง · ทำงานออฟไลน์ · ไม่ต้องใช้คีย์ API',
        chips: ['ทำไมเพลงนี้ฟังดูเศร้า?', 'ขอไลน์เบสหน่อย', 'ทำให้เสียงวินเทจขึ้น', 'ตอนนี้ฉันกำลังเล่นอะไร?'],
      },
    },
  ]);
  const [coachThinking, setCoachThinking] = useState(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const [mcp, setMcp] = useState<McpBridgeState>(initialMcpState);
  const mcpRef = useRef(mcp);
  mcpRef.current = mcp;
  const mcpPollAbortRef = useRef<AbortController | null>(null);
  const clientIdRef = useRef(`keywave-${Math.random().toString(36).slice(2, 9)}`);
  const executeCommandRef = useRef<(tool: string, args: Record<string, unknown>) => Promise<unknown>>(async () => null);

  const pushCoachMessage = useCallback((message: CoachMessage) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const addBasslineForCoach = useCallback((): { chords: string[]; grooveName: string } => {
    setProject((prev) => ensureBasslineClips(prev));
    return {
      chords: projectRef.current.chords.slice(0, 4),
      grooveName: getGroove(projectRef.current.grooveId).name,
    };
  }, [setProject]);

  const describePlaying = useCallback(() => {
    const held: number[] = [];
    soundingNotesRef.current.forEach((notes) => held.push(...notes));
    const notes = held.length > 0 ? held : recentNotesRef.current.slice(-6);
    if (notes.length === 0) {
      return {
        hasNotes: false,
        text: 'ยังไม่ได้ยินเสียงโน้ตเลย ลองกดคีย์บน SMK-25 II (หรือคีย์บอร์ดบนจอ) สักสองสามปุ่ม แล้วค่อยถามใหม่อีกครั้ง เราจะบอกว่าเป็นคอร์ดอะไร',
        payload: { hasNotes: false, held: [], recent: [] },
      };
    }
    const unique = Array.from(new Set(notes)).sort((a, b) => a - b);
    const identified = identifyChord(unique);
    const toneNames = unique.map((note) => noteName(note)).filter((name, index, arr) => arr.indexOf(name) === index);
    const keyHint = keyNameThai(projectRef.current.keyName);
    const scaleTones: string[] = SCALE_MODES[projectRef.current.mode].map((interval) => NOTE_NAMES[(projectRef.current.rootPc + interval) % 12]);
    const inScale = toneNames.filter((name) => scaleTones.includes(name)).length;
    const text = `คุณกำลังเล่นโน้ต ${toneNames.join(', ')} — นั่นคือคอร์ด ${identified.plain} (${identified.symbol}) ${
      inScale === toneNames.length ? `ทุกโน้ตอยู่ในคีย์ ${keyHint} พอดีเป๊ะ` : `มีโน้ตบางตัวอยู่นอกคีย์ ${keyHint} นิดหน่อย ซึ่งช่วยเพิ่มสีสันให้เสียงดูมีเสน่ห์ขึ้น`
    }`;
    return {
      hasNotes: true,
      text,
      payload: { hasNotes: true, held: unique.map(noteNameWithOctave), chord: identified.symbol, plain: identified.plain, key: keyHint },
    };
  }, []);

  const buildCoachReply = useCallback(
    (raw: string): { text: string; action?: CoachMessage['action'] } => {
      const text = raw.trim();
      const lower = text.toLowerCase();
      const has = (re: RegExp) => re.test(lower);
      const songNow = songRef.current;
      const chords = songNow.steps.map((step) => step.chord);

      // 1. What am I playing?
      if (has(/กำลังเล่นอะไร|เล่นอะไรอยู่|what am i playing|what (chord|note)s? (am i|is this|did i)|analy[sz]e|listen to me|what did i (just )?play|วิเคราะห์เสียง/)) {
        const info = describePlaying();
        return {
          text: info.text,
          action: info.hasNotes
            ? { title: 'ได้ยินเสียงของคุณชัดเจนเลย', detail: 'วิเคราะห์โน้ต MIDI ของคุณแบบเรียลไทม์', tab: 'coach', chips: ['นี่คือคีย์อะไร?', 'ขอไลน์เบสหน่อย'] }
            : { title: 'ลองกดคีย์ก่อนนะ', detail: 'จะกดบน SMK-25 II หรือคีย์บอร์ดบนจอก็ได้', tab: 'learn' },
        };
      }

      // 2. AI Sound Designer requests ("Make a dreamy synth pad like The Weeknd").
      const asksDesign =
        (/(make|design|create|build|give me|i want)\s+(me\s+)?(a|an)\s+.*(pad|lead|synth|keys|keyboard|piano|bass|808|bell|pluck|strings|preset|sound|tone)/.test(lower) ||
          /sound(s)? like|in the style of/.test(lower) ||
          /(ทำ|สร้าง|ออกแบบ|อยากได้|ขอ).*(แพด|ลีด|ซินธ์|คีย์บอร์ด|เปียโน|เบส|808|กระดิ่ง|พลัค|สตริงส์|เสียงใหม่|เสียงซินธ์)/.test(lower)) &&
        !/bass\s?line|bassline|happier|cheerful|ไลน์เบส|สนุกขึ้น|สดใสขึ้น/.test(lower);
      if (asksDesign) {
        const designed = applyAiSound(text);
        return {
          text: `เรียบร้อย — ออกแบบ “${designed.name}” แล้วโหลดเข้าคลังเสียงซินให้เลย ${designed.vibe} ปุ่มทั้ง 8 ถูกตั้งค่าไว้พร้อมแล้ว ลองกดคีย์ด้านล่างเพื่อฟังเสียงได้เลย`,
          action: {
            title: `สร้าง “${designed.name}” แล้ว`,
            detail: `ความอุ่น ${designed.macros.warmth} · ความสว่าง ${designed.macros.brightness} · ความก้อง ${designed.macros.space} · ประกาย ${designed.macros.shimmer}`,
            tab: 'lab',
            chips: ['ทำให้สว่างขึ้น', 'เพิ่มความก้องหน่อย', 'เพิ่มความกระแทก'],
          },
        };
      }

      // 3. Bassline requests.
      if (/bass\s?line|add (a )?bass|give me (a )?bass|need (a )?bass|write (a )?bass|bass to match|ไลน์เบส|ใส่เบส|ขอเบส|เพิ่มเบส/.test(lower)) {
        const info = addBasslineForCoach();
        return {
          text: `เรียบร้อย — เพิ่มไลน์เบสเด้ง ๆ ให้ห้องทำเพลงแล้ว เดินตามคอร์ดของคุณ (${info.chords.join(' → ')}) โดยตีโน้ตรากของแต่ละคอร์ดและยกขึ้นหนึ่งอ็อกเทฟทุก ๆ สองห้องเพื่อให้จังหวะขยับตลอดเวลา กดปุ่มเล่นในหน้าทำเพลงเพื่อฟังพร้อมกลองได้เลย`,
          action: {
            title: 'เพิ่มไลน์เบสลงในห้องทำเพลงแล้ว',
            detail: '16 ห้อง · ตามรากของคอร์ด · พร้อมซินธ์เวฟ',
            tab: 'studio',
            chips: ['ลองจังหวะโลไฟล์', 'ใส่ท่อนเติมกลอง', 'ทำให้เบสลึกขึ้น'],
          },
        };
      }

      // 4. Make it happier / brighter pop.
      if (/happier|cheerful|more upbeat|more happy|brighten (it|the song|the chords)|สนุกขึ้น|สดใสขึ้น|มีความสุขขึ้น|เฮงซวยน้อยลง/.test(lower)) {
        const generated = generateSongFromPrompt('happy bright pop chords in C major, sunny and upbeat');
        loadSong({ ...generated, title: 'ลอยขึ้นรับแดด', subtitle: `AI สเก็ตช์ · ป็อปสดใส · ${generated.steps.length} คอร์ด` });
        return {
          text: `มาทำให้อารมณ์สว่างขึ้นกัน สร้าง “ลอยขึ้นรับแดด” ในคีย์ C เมเจอร์ ด้วยคอร์ดเมเจอร์สดใสแล้วโหลดเข้าฝึกเล่นให้เรียบร้อย สังเกตการไล่ F → G ช่วงท้ายที่ให้ความรู้สึกเหมือนยืดตัวขึ้นเล็กน้อย`,
          action: {
            title: 'โหลด “ลอยขึ้นรับแดด” แล้ว',
            detail: generated.steps.map((step) => step.chord).join(' → '),
            tab: 'learn',
            chips: ['ทำไมเพลงนี้ฟังดูเศร้า?', 'ขอไลน์เบสหน่อย'],
          },
        };
      }

      // 5. XO / The Weeknd Sound Vault requests.
      if (/weeknd|เดอะวีกเอนด์|\bxo\b|sound vault|blinding lights|is there someone else|take my breath|save your tears|starboy|i feel it coming|the hills|wicked games|บลายดิ้ง|สตาร์บอย|เดอะฮิลส์/.test(lower)) {
        const XO_INTENTS: Array<{ re: RegExp; presetId: string }> = [
          { re: /blinding|บลายดิ้ง/, presetId: 'blinding-lights' },
          { re: /someone else|someone|พลัค|แพด/, presetId: 'is-there-someone-else' },
          { re: /take my breath|เทคマイ|ดิสโก้/, presetId: 'take-my-breath' },
          { re: /save your tears|เซฟยัวร์|หยาดน้ำตา/, presetId: 'save-your-tears' },
          { re: /i feel it coming|ฟีลอิท|โวโคเดอร์/, presetId: 'i-feel-it-coming' },
          { re: /the hills|ฮิลส์|เบสแตก/, presetId: 'the-hills' },
          { re: /wicked games|วิกเกด|แพดมืด/, presetId: 'wicked-games' },
          { re: /starboy|สตาร์บอย|เปียโน/, presetId: 'starboy' },
        ];
        const hit = XO_INTENTS.find((item) => item.re.test(lower));
        const targetId = hit?.presetId ?? 'blinding-lights';
        tabRef.current = 'xo';
        setTabState('xo');
        syncEngineSound();
        selectWeekndPreset(targetId);
        const wp = getWeekndPreset(targetId);
        return {
          text: `เปิดโหมด The Weeknd และเลือกเสียง “${wp.name}” (${wp.thaiLabel}) ให้แล้ว ${wp.description} ลองเล่นคีย์ด้านล่าง หรือกดปุ่มเขียว "เริ่มเล่นเลย (Start)" เพื่อฟังลีดคอร์ดพร้อมไลน์เบสได้เลย`,
          action: {
            title: `พร้อมเล่น “${wp.name}”`,
            detail: wp.description,
            tab: 'xo',
            chips: ['เปิดโหมด The Weeknd', 'เล่นสไตล์ Blinding Lights', 'เล่นสไตล์ The Hills'],
          },
        };
      }

      // 6. Drums, grooves and fills.
      if (/drum fill|fill|ท่อนเติม|เติมกลอง/.test(lower) && !/groove|hip.?hop|lofi|lo-fi|pop|synthwave|จังหวะ/.test(lower)) {
        setProject((prev) => ensureDrumFill(prev));
        return {
          text: 'ใส่ท่อนเติมกลองด้วยเสียงทอมในช่วง 4 ห้องสุดท้าย และเปลี่ยนคลิปช่วงนั้นเป็นแพตเทิร์น B แล้ว คุณจะได้ยินเสียงยกขึ้นก่อนลูปวนกลับมา',
          action: { title: 'เพิ่มท่อนเติมกลองแล้ว', detail: '4 ห้องสุดท้าย · ทอม + ฉาบเปิด', tab: 'studio', chips: ['ลองจังหวะโลไฟล์', 'เปลี่ยนเป็นบีตฮิปฮอป'] },
        };
      }
      if (/groove|drum|beat|rhythm|hip.?hop|lofi|lo-fi|synthwave|pop beat|จังหวะกลอง|ชุดกลอง|บีต|จังหวะโลไฟล์|จังหวะป็อป|จังหวะฮิปฮอป/.test(lower)) {
        let genre = 'synthwave';
        if (/lo-?fi|dusty|chill|cosy|cozy|โลไฟล์|ชิล/.test(lower)) genre = 'lofi';
        else if (/hip.?hop|rap|boom bap|ฮิปฮอป|แร็ป/.test(lower)) genre = 'hiphop';
        else if (/\bpop\b|upbeat|radio|ป็อป/.test(lower)) genre = 'pop';
        const groove = getGroove(genre);
        setGroove(groove.id, true);
        return {
          text: `เปลี่ยนชุดกลองในห้องทำเพลงเป็นจังหวะ ${groove.name} แล้ว ${groove.blurb} ตอนนี้แพดทั้ง 8 ของคุณเล่นชุดกลองนี้ ลองตีแพดเพื่อเล่นกลองเอง หรือกดปุ่มเล่นเพื่อฟังพร้อมเบสก็ได้`,
          action: {
            title: `โหลดจังหวะ ${groove.name} แล้ว`,
            detail: 'ชุดกลองในคลิกเดียว · อัปเดตแพดแล้ว',
            tab: 'studio',
            chips: ['ใส่ท่อนเติมกลอง', 'ขอไลน์เบสหน่อย'],
          },
        };
      }

      // 7. Generate / load a chord progression into Learn.
      if (/progression|give me chords|new chords|generate.*(song|chords|melody|progression)|load.*learn|learn a song|chord idea|chords for|สร้างเพลง|แต่งเพลง|สร้างคอร์ด|ขอคอร์ด|ลำดับคอร์ด|อยากฝึกเพลง/.test(lower)) {
        const generated = generateSongFromPrompt(text);
        loadSong(generated);
        return {
          text: `นี่คือไอเดียใหม่: “${generated.title}” ในคีย์ ${generated.keyName} ลูปอยู่ที่ ${generated.steps
            .slice(0, 4)
            .map((step) => step.chord)
            .join(' → ')} และโหลดทั้ง ${generated.steps.length} คอร์ดเข้าฝึกเล่นให้แล้ว กดตามคีย์ที่สว่าง หรือจะเปิด "โหมดรอให้กดถูก" แล้วเล่นทีละคอร์ดก็ได้`,
          action: {
            title: `โหลด “${generated.title}” แล้ว`,
            detail: `${generated.steps.length} คอร์ด · ${generated.bpm} BPM · ${generated.keyName}`,
            tab: 'learn',
            chips: ['ทำไมเพลงนี้ฟังดูเศร้า?', 'ขอไลน์เบสหน่อย', 'ทำให้เสียงวินเทจขึ้น'],
          },
        };
      }

      // 8. Sound tweaks on the current preset.
      if (
        /vintage|retro|warmer|warm|brighter|bright|darker|dreamier|dreamy|punchier|punch|wilder|wild|softer|soft|deeper|deep|cleaner|clean|more (space|reverb|sparkle|grit|warmth|bright|dreamy|punchy|wild|bass)|adjust (the )?(synth|sound|tone)|tweak (the )?(synth|sound)|mix|วินเทจ|เรโทร|อบอุ่นขึ้น|สว่างขึ้น|มืดลง|ฝันขึ้น|กระแทกขึ้น|ดุขึ้น|นุ่มลง|ลึกขึ้น|สะอาดขึ้น|ก้องขึ้น|ปรับเสียง|ปรับซินธ์/.test(
          lower,
        ) &&
        !/bassline|bass line|happier|chords|progression|ไลน์เบส|คอร์ด|สร้างเพลง/.test(lower)
      ) {
        const tweak = applySoundTweak(lower);
        return {
          text: `จัดให้แล้ว ${tweak.message} ถ้าอยากปรับละเอียดเอง เปิดคลังเสียงซินแล้วหมุนปุ่มสี ๆ ด้านขวาได้เลย`,
          action: {
            title: 'ปรับเสียงซินธ์แล้ว',
            detail: tweak.changed.slice(0, 4).join(' · ') || 'อัปเดตปุ่มปรับเสียงแล้ว',
            tab: 'lab',
            chips: ['ทำให้สว่างขึ้น', 'เพิ่มความก้องหน่อย', 'ทำให้เบาลง'],
          },
        };
      }

      // 9. Key / scale questions.
      if (/what key|which key|what scale|key am i|what chord|คีย์อะไร|อยู่คีย์ไหน|สเกลอะไร|คอร์ดอะไร/.test(lower)) {
        return {
          text: `ห้องทำเพลงตอนนี้อยู่ในคีย์ ${keyNameThai(projectRef.current.keyName)} ส่วนเพลง “${songNow.title}” อยู่ในคีย์ ${keyNameThai(songNow.keyName)} โน้ตหลัก ๆ ของคีย์นี้คือ ${SCALE_MODES[projectRef.current.mode]
            .map((interval) => NOTE_NAMES[(projectRef.current.rootPc + interval) % 12])
            .join(', ')} ซึ่งล็อกคีย์จะช่วยประคองให้คุณเล่นอยู่ในโน้ตชุดนี้อย่างอัตโนมัติ`,
          action: {
            title: `คีย์: ${keyNameThai(projectRef.current.keyName)}`,
            detail: 'ล็อกคีย์ตอนนี้' + (projectRef.current.scaleLock ? 'เปิดอยู่' : 'ปิดอยู่'),
            tab: 'studio',
            chips: ['ทำไมเพลงนี้ฟังดูเศร้า?', 'ขอไลน์เบสหน่อย'],
          },
        };
      }

      // 10. Help / capabilities.
      if (/what can you do|help|how do you work|what should i|ช่วยอะไรได้บ้าง|ทำอะไรได้บ้าง|ช่วยด้วย|ใช้ยังไง/.test(lower) && text.length < 70) {
        return {
          text: 'เราอธิบายได้ว่าทำไมเสียงถึงรู้สึกแบบนั้น ออกแบบเสียงใหม่จากคำอธิบายง่าย ๆ ปรับปุ่มซินธ์ให้ได้ เพิ่มไลน์เบสหรือท่อนเติมกลองในห้องทำเพลง เปลี่ยนเสียงในโหมด The Weeknd และสร้างคอร์ดฝึกใหม่ในหน้าฝึกเล่น พูดตามที่คิดได้เลย ไม่ต้องรู้ศัพท์ดนตรีก็ถามได้',
          action: {
            title: 'ลองสั่งแบบนี้ดู',
            detail: 'แตะข้อความเพื่อสั่งทำงานได้ทันที',
            chips: ['ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd', 'ขอไลน์เบสหน่อย', 'สร้างคอร์ดเศร้า ๆ ให้หน่อย', 'ลองจังหวะโลไฟล์'],
          },
        };
      }

      // 11. Friendly fallback.
      return {
        text: 'อันนี้เรายังไม่ค่อยแน่ใจว่าอยากให้ทำอะไร แต่เราฟังอยู่นะ! เราช่วยอธิบายคอร์ด ปรับเสียง ออกแบบเสียงใหม่ เพิ่มไลน์เบส เปลี่ยนจังหวะกลอง หรือเปิดเสียงดังในโหมด The Weeknd ได้ ลองพิมพ์เช่น “ทำไมเพลงนี้ฟังดูเศร้า?” หรือ “ทำให้เสียงวินเทจขึ้น” ดูสิ',
        action: {
          title: 'คำถามยอดฮิต',
          detail: 'แตะเพื่อสั่งทำงานทันที',
          chips: ['ทำไมเพลงนี้ฟังดูเศร้า?', 'ขอไลน์เบสหน่อย', 'ทำให้เสียงวินเทจขึ้น', 'ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd'],
        },
      };
    },
    [addBasslineForCoach, applyAiSound, applySoundTweak, describePlaying, loadSong, selectWeekndPreset, setGroove, setProject, syncEngineSound],
  );

  const askCoach = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      pushCoachMessage({ id: uid('msg'), role: 'user', text, time: Date.now() });
      setCoachThinking(true);
      await sleep(620);
      try {
        const reply = buildCoachReply(text);
        pushCoachMessage({ id: uid('msg'), role: 'assistant', text: reply.text, time: Date.now(), action: reply.action });
      } catch (error) {
        pushCoachMessage({
          id: uid('msg'),
          role: 'assistant',
          text: `อุ๊ย ข้อความนี้ทำให้สะดุดนิดหน่อย: ${error instanceof Error ? error.message : 'เกิดข้อผิดพลาดไม่ทราบสาเหตุ'} ลองพิมพ์ใหม่อีกแบบได้ไหม`,
          time: Date.now(),
        });
      } finally {
        setCoachThinking(false);
      }
    },
    [buildCoachReply, pushCoachMessage],
  );

  // MCP command executor: lets external AIs drive the same app actions.
  executeCommandRef.current = async (tool: string, args: Record<string, unknown>): Promise<unknown> => {
    const toNumber = (value: unknown): number | undefined => {
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
      return undefined;
    };
    const toText = (value: unknown): string => (typeof value === 'string' ? value : '');
    const toBool = (value: unknown): boolean | undefined => {
      if (typeof value === 'boolean') return value;
      if (typeof value === 'string') {
        if (/^(true|1|on|yes|เปิด|ใช่)$/i.test(value.trim())) return true;
        if (/^(false|0|off|no|ปิด|ไม่)$/i.test(value.trim())) return false;
      }
      return undefined;
    };
    const knobIdFor = (raw: string): XoMacroId | null => {
      const key = raw.trim().toLowerCase().replace(/[\s_-]/g, '');
      const byId = XO_MACRO_IDS.find((id) => id.toLowerCase() === key);
      if (byId) return byId;
      if (['1', 'warmth', 'warmth80', 'analog', 'อุ่น', 'ความอุ่น'].includes(key)) return 'warmth80';
      if (['2', 'wobble', 'tape', 'เทป', 'สั่นเทป'].includes(key)) return 'wobble';
      if (['3', 'reverb', 'space', 'ก้อง', 'รีเวิร์บ'].includes(key)) return 'reverb';
      if (['4', 'cutoff', 'synthcutoff', 'พุ่ง', 'ความพุ่ง'].includes(key)) return 'cutoff';
      if (['5', 'chorus', 'ประสาน', 'คอรัส'].includes(key)) return 'chorus';
      if (['6', 'subpunch', 'sub', 'punch', 'เบส', 'กระแทก'].includes(key)) return 'subPunch';
      if (['7', 'grit', 'darkgrit', 'แตก', 'เสียงแตก'].includes(key)) return 'grit';
      if (['8', 'volume', 'vol', 'ดัง', 'ความดัง'].includes(key)) return 'volume';
      return null;
    };
    const resolveWeekndPresetId = (raw: string): string | null => {
      const r = raw.trim().toLowerCase();
      if (!r) return null;
      const direct = WEEKND_PRESETS.find(
        (p) => p.id === r || p.name.toLowerCase() === r || p.name.toLowerCase().includes(r) || p.thaiLabel.includes(raw.trim()),
      );
      if (direct) return direct.id;
      const map: Array<[RegExp, string]> = [
        [/blinding|บลายดิ้ง/, 'blinding-lights'],
        [/someone|พลัค|pluck|dream/, 'is-there-someone-else'],
        [/breath|เทคマイ|disco|ดิสโก้|arp/, 'take-my-breath'],
        [/tears|หยาดน้ำตา|fm|keys/, 'save-your-tears'],
        [/feel it|โวโคเดอร์|vocoder|talkbox/, 'i-feel-it-coming'],
        [/hills|ฮิลส์|distort|grit/, 'the-hills'],
        [/wicked|วิกเกด|moody|ambient/, 'wicked-games'],
        [/starboy|สตาร์บอย|piano|sub/, 'starboy'],
      ];
      const hit = map.find(([re]) => re.test(r));
      return hit ? hit[1] : null;
    };
    const resolveStarterId = (raw: string): string | null => {
      const r = raw.trim().toLowerCase();
      if (!r) return null;
      const direct = WEEKND_STARTERS.find(
        (s) =>
          s.id === r ||
          s.presetId === r ||
          s.title.includes(raw.trim()) ||
          s.styleHint.toLowerCase().includes(r) ||
          s.id.replace('starter-', '') === r,
      );
      if (direct) return direct.id;
      const presetId = resolveWeekndPresetId(raw);
      return presetId ? WEEKND_STARTERS.find((s) => s.presetId === presetId)?.id ?? null : null;
    };
    const weekndSnapshot = () => ({
      presetId: weekndPresetIdRef.current,
      presetName: weekndPresetRef.current.name,
      thaiLabel: weekndPresetRef.current.thaiLabel,
      knobs: { ...weekndMacrosRef.current },
      starterId: weekndStarterRef.current,
      jamming: xoJammingRef.current,
      jamStep: xoJamStepRef.current,
    });

    switch (tool) {
      case 'get_state':
        return {
          tab: tabRef.current,
          oneFingerChord: oneFingerChordRef.current,
          learn: { song: songRef.current.title, chords: songRef.current.steps.map((step) => step.chord), step: learnStepRef.current, waitMode: learnWaitModeRef.current, speed: learnSpeedRef.current, autoFit: learnAutoFitRef.current },
          sound: { presetId: presetIdRef.current, presetName: getPresetById(presetIdRef.current, customPresetsRef.current).name, macros: macrosRef.current },
          weeknd: {
            ...weekndSnapshot(),
            presets: WEEKND_PRESETS.map((p) => ({ id: p.id, name: p.name, era: p.eraId })),
            starters: WEEKND_STARTERS.map((s) => ({ id: s.id, title: s.title, presetId: s.presetId })),
          },
          studio: { title: projectRef.current.title, bpm: projectRef.current.bpm, key: projectRef.current.keyName, groove: projectRef.current.grooveId, playing: studioPlayingRef.current, bar: studioBarRef.current, tracks: projectRef.current.tracks.map((track) => ({ id: track.id, name: track.name, muted: track.muted, clips: track.clips.length })) },
          midi: { status: midiAccessRef.current ? 'available' : 'demo', held: Array.from(pressedSourcesRef.current.keys()) },
        };
      case 'generate_progression':
      case 'load_into_learn': {
        const prompt = toText(args.prompt) || [toText(args.mood), toText(args.style), toText(args.key), Array.isArray(args.chords) ? args.chords.join(' ') : ''].filter(Boolean).join(' ') || 'dreamy synthwave chords';
        const generated = generateSongFromPrompt(prompt);
        const title = toText(args.title);
        const song = title ? { ...generated, title } : generated;
        loadSong(song);
        if (tabRef.current === 'learn') {
          // already there
        }
        return {
          ok: true,
          loadedInto: 'learn',
          song: { id: song.id, title: song.title, key: song.keyName, bpm: song.bpm, chords: song.steps.map((step) => step.chord), steps: song.steps.length },
        };
      }
      case 'tweak_synth':
      case 'set_macros': {
        if (tabRef.current === 'xo') setTab('lab');
        const request = toText(args.request) || toText(args.prompt) || toText(args.description);
        const direct: Partial<MacroValues> = {};
        for (const id of MACRO_IDS) {
          const value = toNumber(args[id]);
          if (typeof value === 'number') direct[id] = clamp(value, 0, 100);
        }
        if (Object.keys(direct).length > 0) {
          setMacrosPartial(direct);
          return { ok: true, macros: macrosRef.current, source: 'direct' };
        }
        const tweak = applySoundTweak(request || 'vintage');
        return { ok: true, macros: macrosRef.current, changed: tweak.changed, message: tweak.message };
      }
      case 'create_preset':
      case 'design_sound': {
        const prompt = toText(args.prompt) || toText(args.description) || 'dreamy synth pad';
        if (tabRef.current === 'xo') setTab('lab');
        const designed = applyAiSound(prompt, toText(args.name) || undefined);
        return { ok: true, loadedInto: 'lab', preset: { id: designed.id, name: designed.name, category: designed.category, macros: designed.macros, vibe: designed.vibe } };
      }
      case 'add_bassline': {
        const info = addBasslineForCoach();
        return { ok: true, message: 'เพิ่มไลน์เบสลงในห้องทำเพลงครบทั้ง 16 ห้องแล้ว', chords: info.chords, groove: info.grooveName };
      }
      case 'set_groove': {
        const raw = (toText(args.genre) || toText(args.groove) || 'synthwave').toLowerCase();
        let id = 'synthwave';
        if (/lo-?fi|dusty|chill|โลไฟล์/.test(raw)) id = 'lofi';
        else if (/hip|rap|boom|ฮิปฮอป/.test(raw)) id = 'hiphop';
        else if (/pop|upbeat|ป็อป/.test(raw)) id = 'pop';
        setGroove(id, true);
        const groove = getGroove(id);
        return { ok: true, groove: { id: groove.id, name: groove.name, blurb: groove.blurb } };
      }
      case 'analyze_playing': {
        const info = describePlaying();
        return { ok: true, ...info.payload, explanation: info.text };
      }
      case 'open_tab': {
        const raw = (toText(args.tab) || toText(args.target) || '').toLowerCase();
        let target = raw as TabId;
        if (['xo', 'weeknd', 'the-weeknd', 'the weeknd', 'sound-vault', 'vault'].includes(raw)) target = 'xo';
        if (['learn', 'lab', 'studio', 'xo', 'coach'].includes(target)) {
          setTab(target);
          return { ok: true, tab: target };
        }
        return { ok: false, error: 'Unknown tab. Use learn, lab, studio, xo or coach.' };
      }
      case 'control_transport': {
        const action = (toText(args.action) || 'play').toLowerCase();
        if (action === 'play' || action === 'start') {
          if (tabRef.current === 'learn') {
            if (!learnPlayingRef.current) startLearn();
          } else if (tabRef.current === 'xo') {
            if (!xoJammingRef.current) startXoJam();
          } else if (!studioPlayingRef.current) {
            startStudio();
          }
          return { ok: true, playing: true, tab: tabRef.current };
        }
        if (action === 'stop' || action === 'pause') {
          stopLearn();
          stopStudio();
          stopXoJam();
          return { ok: true, playing: false };
        }
        return { ok: false, error: 'Use action "play" or "stop".' };
      }
      case 'set_one_finger_chord':
      case 'toggle_one_finger_chord': {
        const explicit = toBool(args.enabled ?? args.value);
        const next = explicit === undefined ? !oneFingerChordRef.current : explicit;
        setOneFingerChord(next);
        return { ok: true, oneFingerChord: next, message: next ? 'เปิดโหมดกดนิ้วเดียวเป็นคอร์ดแล้ว' : 'ปิดโหมดกดนิ้วเดียวเป็นคอร์ดแล้ว' };
      }
      case 'set_weeknd_preset': {
        const raw = toText(args.preset) || toText(args.song) || toText(args.name) || toText(args.era) || 'blinding-lights';
        const presetId = resolveWeekndPresetId(raw);
        if (!presetId) {
          return { ok: false, error: `ไม่พบเสียง “${raw}” ในคลัง The Weeknd`, available: WEEKND_PRESETS.map((p) => ({ id: p.id, name: p.name })) };
        }
        const open = toBool(args.open ?? args.switchTab) ?? true;
        if (open && tabRef.current !== 'xo') {
          selectWeekndPreset(presetId, true);
          setTab('xo');
        } else {
          selectWeekndPreset(presetId, true);
        }
        const wp = getWeekndPreset(presetId);
        return {
          ok: true,
          tab: open ? 'xo' : tabRef.current,
          preset: { id: wp.id, name: wp.name, thaiLabel: wp.thaiLabel, era: wp.eraId, description: wp.description },
          knobs: { ...weekndMacrosRef.current },
          pads: XO_PAD_DEFS.map((p) => ({ index: XO_PAD_DEFS.indexOf(p) + 1, label: p.label, en: p.en })),
        };
      }
      case 'set_weeknd_knobs':
      case 'tweak_weeknd': {
        const source: Record<string, unknown> = {
          ...(args.knobs && typeof args.knobs === 'object' ? (args.knobs as Record<string, unknown>) : {}),
          ...args,
        };
        let changed = 0;
        for (const [key, value] of Object.entries(source)) {
          const knobId = knobIdFor(key);
          if (!knobId) continue;
          const num = toNumber(value);
          if (num === undefined) continue;
          setWeekndMacro(knobId, clamp(num, 0, 100));
          changed += 1;
        }
        const request = toText(args.request) || toText(args.prompt);
        if (changed === 0 && request) {
          const r = request.toLowerCase();
          const current = weekndMacrosRef.current;
          const apply = (id: XoMacroId, delta: number) => {
            setWeekndMacro(id, clamp(current[id] + delta, 0, 100));
            changed += 1;
          };
          if (/วินเทจ|80s|warm|อุ่น|analog|อะนาล็อก/.test(r)) apply('warmth80', 14);
          if (/wobble|เทป|tape/.test(r)) apply('wobble', 18);
          if (/reverb|ก้อง|space|อวกาศ/.test(r)) apply('reverb', 16);
          if (/bright|สว่าง|cutoff|พุ่ง/.test(r)) apply('cutoff', 15);
          if (/dark|มืด|ทึบ/.test(r)) apply('cutoff', -15);
          if (/chorus|ประสาน|หนา/.test(r)) apply('chorus', 16);
          if (/punch|กระแทก|sub|เบส/.test(r)) apply('subPunch', 16);
          if (/grit|แตก|ดุ|distort|dark grit/.test(r)) apply('grit', 18);
          if (/louder|ดังขึ้น|volume/.test(r)) apply('volume', 10);
          if (/quieter|เบาลง/.test(r)) apply('volume', -10);
        }
        return { ok: true, changed, knobs: { ...weekndMacrosRef.current }, active: tabRef.current === 'xo' };
      }
      case 'play_song_starter':
      case 'load_song_starter': {
        const raw = toText(args.starter) || toText(args.id) || toText(args.preset) || toText(args.song) || toText(args.name) || (WEEKND_STARTERS.find((s) => s.id === weekndStarterRef.current)?.id ?? 'starter-blinding');
        const starterId = resolveStarterId(raw);
        if (!starterId) {
          return { ok: false, error: `ไม่พบเพลงเริ่มต้น “${raw}”`, available: WEEKND_STARTERS.map((s) => ({ id: s.id, title: s.title })) };
        }
        if (tabRef.current !== 'xo') setTab('xo');
        selectWeekndStarter(starterId);
        const wantPlay = toBool(args.play) ?? true;
        if (xoJammingRef.current) stopXoJam();
        if (wantPlay) {
          window.setTimeout(() => {
            if (tabRef.current === 'xo' && !xoJammingRef.current) startXoJam();
          }, 160);
        }
        const starter = getWeekndStarter(starterId)!;
        return {
          ok: true,
          tab: 'xo',
          starter: { id: starter.id, title: starter.title, styleHint: starter.styleHint, presetId: starter.presetId, bpm: starter.bpm, key: starter.keyName, chords: starter.chords, bassPattern: starter.bassPattern },
          playing: wantPlay,
          weeknd: weekndSnapshot(),
        };
      }
      default:
        return { ok: false, error: `Unknown tool: ${tool}` };
    }
  };

  // External tool result bridging for executeCommandRef is defined below after all helpers exist.

  const mcpConnectTo = useCallback(
    async (endpointInput: string) => {
      const endpoint = normalizeEndpoint(endpointInput);
      setMcp((prev) => ({ ...prev, status: 'connecting', endpoint, error: null }));
      try {
        const connection = await mcpConnect(endpoint);
        setMcp({
          status: 'connected',
          endpoint,
          serverName: connection.serverName,
          protocolVersion: connection.protocolVersion,
          tools: connection.tools,
          error: null,
        });
        toast('เชื่อมต่อบริดจ์ MCP แล้ว', `${connection.serverName} · พร้อมใช้งาน ${connection.tools.length} เครื่องมือสำหรับ AI ภายนอก`, 'success');
      } catch (error) {
        setMcp((prev) => ({
          ...prev,
          status: 'error',
          endpoint,
          error:
            error instanceof Error && error.name === 'AbortError'
              ? 'บริดจ์ไม่ตอบกลับ เซิร์ฟเวอร์ MCP ในเครื่องทำงานอยู่หรือเปล่า?'
              : `${error instanceof Error ? error.message : 'เชื่อมต่อไม่สำเร็จ'} ลองเปิดเซิร์ฟเวอร์ด้วยคำสั่ง “npm run mcp” ในโฟลเดอร์โปรเจกต์ แล้วกดเชื่อมต่อใหม่อีกครั้ง`,
        }));
      }
    },
    [toast],
  );

  const mcpDisconnect = useCallback(() => {
    mcpPollAbortRef.current?.abort();
    mcpPollAbortRef.current = null;
    setMcp((prev) => ({ ...prev, status: 'disconnected', serverName: null, protocolVersion: null, tools: [], error: null }));
  }, []);

  // Poll the local MCP bridge for commands whenever connected.
  useEffect(() => {
    if (mcp.status !== 'connected') return;
    const endpoint = mcp.endpoint;
    const controller = new AbortController();
    mcpPollAbortRef.current = controller;
    let active = true;
    const loop = async () => {
      while (active && !controller.signal.aborted) {
        try {
          const command = await pollBridgeCommand(endpoint, clientIdRef.current, controller.signal);
          if (command) {
            try {
              const result = await executeCommandRef.current(command.tool, command.args ?? {});
              await postBridgeResult(endpoint, command.id, result);
            } catch (error) {
              await postBridgeResult(endpoint, command.id, null, error instanceof Error ? error.message : 'คำสั่งทำงานไม่สำเร็จ');
            }
          }
        } catch (error) {
          if (controller.signal.aborted) break;
          void error;
          await sleep(1200);
        }
      }
    };
    void loop();
    return () => {
      active = false;
      controller.abort();
    };
  }, [mcp.endpoint, mcp.status]);

  // Tab switching releases pressed notes and clears transient MIDI highlights.
  const setTab = useCallback(
    (next: TabId) => {
      if (tabRef.current === next) return;
      releaseAllKeys();
      if (tabRef.current === 'learn' && next !== 'learn' && learnPlayingRef.current) {
        stopLearn();
      }
      if (tabRef.current === 'studio' && next !== 'studio' && studioPlayingRef.current) {
        // Playback belongs to the room you are looking at; leaving stops it cleanly.
        stopStudio();
      }
      if (tabRef.current === 'xo' && next !== 'xo' && xoJammingRef.current) {
        stopXoJam();
      }
      tabRef.current = next;
      setTabState(next);
      syncEngineSound();
      if (next === 'xo') {
        toast('🔥 เข้าสู่โหมด The Weeknd', `${weekndPresetRef.current.name} · 8 แพดและ 8 ปุ่มหมุนถูกจัดให้พร้อมเล่นแล้ว`, 'info');
      }
    },
    [releaseAllKeys, stopLearn, stopStudio, stopXoJam, syncEngineSound, toast],
  );

  const contextValue = useMemo<AppContextValue>(
    () => ({
      tab,
      setTab,
      toasts,
      toast,
      dismissToast,
      tourStep,
      startTour,
      nextTour,
      skipTour,
      oneFingerChord,
      setOneFingerChord,

      weekndPresetId,
      weekndPreset,
      weekndMacros,
      selectWeekndPreset,
      setWeekndMacro,
      weekndStarterId,
      selectWeekndStarter,
      xoJamming,
      xoJamStep,
      toggleXoJam,
      stopXoJam,

      presetId,
      preset,
      customPresets,
      macros,
      activeKnobIndex,
      selectPreset,
      setMacroValue,
      setMacrosPartial,
      nudgeMacro,
      applyAiSound,
      applySoundTweak,

      pressedKeys,
      recentNotes,
      octaveOffset,
      changeOctave,
      resetOctave,
      pitchBend,
      modWheel,
      setPitchBendValue,
      setModWheelValue,
      pressVirtualKey,
      releaseVirtualKey,
      activePad,
      padConfigs,
      triggerPad,

      midi,
      connectMidi,
      refreshMidi,
      selectMidiInput,
      setKnobMode,
      setMidiKeyRange,
      disconnectMidi,
      simulateMidiMessage,
      midiModalOpen,
      setMidiModalOpen,

      songs,
      song,
      selectSong,
      loadSong,
      importMidiFile,
      generateAiSong,
      learnStep,
      learnProgress,
      learnPlaying,
      learnWaitMode,
      learnAutoFit,
      learnSpeed,
      loopA,
      loopB,
      learnCompleted,
      learnCollected,
      learnMessage,
      learnFinished,
      stepLayout,
      toggleLearnPlay,
      stopLearn,
      restartLearn,
      jumpToStep,
      setLearnWaitMode,
      toggleAutoFit,
      setLearnSpeedValue,
      setLoopA,
      setLoopB,
      clearLoop,

      project,
      selectedTrackId,
      setSelectedTrackId,
      studioPlaying,
      studioPlayhead,
      studioBar,
      studioLoop,
      recording,
      exporting,
      toggleStudioPlay,
      stopStudio,
      toggleStudioLoop,
      toggleCell,
      toggleMute,
      setProjectTitle,
      setProjectBpm,
      setProjectKey,
      setGroove,
      setScaleLock,
      setEasyChord,
      setAutoQuantize,
      addTrack,
      removeTrack,
      toggleRecord,
      exportStudio,

      messages,
      coachThinking,
      askCoach,
      mcp,
      mcpConnectTo,
      mcpDisconnect,
    }),
    [
      activeKnobIndex, activePad, addTrack, applyAiSound, applySoundTweak, askCoach, changeOctave, clearLoop, coachThinking,
      connectMidi, customPresets, disconnectMidi, dismissToast, exportStudio, exporting, generateAiSong, importMidiFile,
      jumpToStep, learnAutoFit, learnCollected, learnCompleted, learnFinished, learnMessage, learnPlaying, learnProgress,
      learnSpeed, learnStep, learnWaitMode, loadSong, loopA, loopB, macros, mcp, mcpConnectTo, mcpDisconnect, messages,
      midi, midiModalOpen, nextTour, nudgeMacro, octaveOffset, padConfigs, pitchBend, preset, presetId, pressedKeys,
      project, recentNotes, recording, refreshMidi, removeTrack, resetOctave, restartLearn, selectMidiInput, selectPreset, selectSong,
      selectedTrackId, setAutoQuantize, setGroove, setKnobMode, setMidiKeyRange, setLearnSpeedValue, setLearnWaitMode, setLoopA,
      setLoopB, setMacroValue, setMacrosPartial, setMidiModalOpen, setModWheelValue, setPitchBendValue, setProjectBpm,
      setProjectKey, setProjectTitle, setScaleLock, setSelectedTrackId, setTab, simulateMidiMessage, skipTour, song, songs,
      startTour, stepLayout, stopLearn, stopStudio, studioBar, studioLoop, studioPlayhead, studioPlaying, tab, toast, toasts,
      toggleAutoFit, toggleCell, toggleLearnPlay, toggleMute, toggleRecord, toggleStudioLoop, toggleStudioPlay, tourStep,
      triggerPad, modWheel,
      oneFingerChord, setOneFingerChord, weekndPresetId, weekndPreset, weekndMacros, selectWeekndPreset, setWeekndMacro,
      weekndStarterId, selectWeekndStarter, xoJamming, xoJamStep, toggleXoJam, stopXoJam,
    ],
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}
