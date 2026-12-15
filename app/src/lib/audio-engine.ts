import type { DrumInstrument, MacroId, MacroValues, SynthPatch, XoMacroValues, XoPadKind } from './types';
import { ICONIC_PRESETS, MACRO_DEFS, MACRO_IDS } from './presets';
import { clamp } from './utils';

export type Timbre = 'current' | 'pad' | 'bass';

interface Voice {
  note: number;
  timbre: Timbre;
  amp: GainNode;
  release: number;
  oscillators: OscillatorNode[];
  extraStops: AudioScheduledSourceNode[];
  released: boolean;
  stopAt: number | null;
}

interface ToneState {
  cutoff: number;
  q: number;
  drive: number;
  chorusWet: number;
  reverbWet: number;
  delayWet: number;
  delayFeedback: number;
  master: number;
  lowShelf: number;
  highShelf: number;
  compThreshold: number;
  compRatio: number;
  compAttack: number;
  compRelease: number;
  delayTime: number;
}

const TUNABLE_MACROS: MacroId[] = MACRO_IDS;

function macrosToUnit(macros: MacroValues): MacroValues {
  const unit = {} as MacroValues;
  for (const id of MACRO_IDS) unit[id] = clamp(macros[id] / 100, 0, 1);
  return unit;
}

function xoToUnit(knobs: XoMacroValues): XoMacroValues {
  const unit = {} as XoMacroValues;
  for (const id of Object.keys(knobs) as Array<keyof XoMacroValues>) unit[id] = clamp(knobs[id] / 100, 0, 1);
  return unit;
}

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + amount * 18;
  const normalizer = Math.tanh(k);
  for (let i = 0; i < samples; i += 1) {
    const x = (i / (samples - 1)) * 2 - 1;
    curve[i] = Math.tanh(k * x) / normalizer;
  }
  return curve;
}

function makeImpulse(ctx: BaseAudioContext, seconds = 2.4, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * seconds));
  const impulse = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      const white = Math.random() * 2 - 1;
      // A touch of low-pass smoothing keeps the tail dark and warm.
      last = last * 0.35 + white * 0.65;
      const swell = Math.min(1, i / (rate * 0.012));
      data[i] = last * Math.pow(1 - t, decay) * swell;
    }
  }
  return impulse;
}

function makeNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

interface ResolvedVoiceConfig {
  patch: SynthPatch;
  macros: MacroValues;
  peakScale: number;
}

/**
 * The audio graph and instrument voices. It works with both a live AudioContext
 * and an OfflineAudioContext (used for WAV / MP3 export).
 */
export class SoundEngineCore {
  readonly ctx: BaseAudioContext;
  private destination: AudioNode;
  private realtime: boolean;
  private patch: SynthPatch;
  private macros: MacroValues;
  private tone: ToneState;

  private inputBus: GainNode;
  private toneFilter: BiquadFilterNode;
  private driveShaper: WaveShaperNode;
  private driveComp: GainNode;
  private dryGain: GainNode;
  private chorusDelayA: DelayNode;
  private chorusDelayB: DelayNode;
  private chorusSum: GainNode;
  private chorusWet: GainNode;
  private delayNode: DelayNode;
  private delayFeedback: GainNode;
  private delayWet: GainNode;
  private reverbSend: GainNode;
  private convolver: ConvolverNode;
  private reverbWet: GainNode;
  private sumBus: GainNode;
  private lowShelf: BiquadFilterNode;
  private highShelf: BiquadFilterNode;
  private compressor: DynamicsCompressorNode;
  private masterGain: GainNode;
  private drumBus: GainNode;
  private pitchBendSource: ConstantSourceNode;
  private analyser: AnalyserNode | null = null;
  private timeData: Float32Array<ArrayBuffer> | null = null;
  private noiseBuffer: AudioBuffer;

  private activeVoices: Voice[] = [];
  private allVoices = new Set<Voice>();
  private pitchBend = 0;
  private modWheel = 0;
  private xoActive = false;
  private xo: XoMacroValues | null = null;

  constructor(
    ctx: BaseAudioContext,
    destination: AudioNode,
    patch: SynthPatch,
    macros: MacroValues,
    realtime = false,
  ) {
    this.ctx = ctx;
    this.destination = destination;
    this.realtime = realtime;
    this.patch = { ...patch };
    this.macros = { ...macros };
    this.tone = {
      cutoff: 8000,
      q: 0.7,
      drive: 0.2,
      chorusWet: 0.25,
      reverbWet: 0.25,
      delayWet: 0.2,
      delayFeedback: 0.25,
      master: 0.5,
      lowShelf: 2,
      highShelf: 1,
      compThreshold: -16,
      compRatio: 3,
      compAttack: 0.01,
      compRelease: 0.2,
      delayTime: 0.34,
    };

    const c = ctx;

    this.inputBus = c.createGain();
    this.inputBus.gain.value = 1;

    this.toneFilter = c.createBiquadFilter();
    this.toneFilter.type = 'lowpass';
    this.toneFilter.frequency.value = 8000;
    this.toneFilter.Q.value = 0.7;

    this.driveShaper = c.createWaveShaper();
    this.driveShaper.curve = makeDriveCurve(0.2);
    this.driveShaper.oversample = '2x';
    this.driveComp = c.createGain();
    this.dryGain = c.createGain();
    this.sumBus = c.createGain();

    // Chorus: two gently modulated short delays running in parallel.
    this.chorusDelayA = c.createDelay(0.08);
    this.chorusDelayA.delayTime.value = 0.017;
    this.chorusDelayB = c.createDelay(0.08);
    this.chorusDelayB.delayTime.value = 0.026;
    const chorusLfoA = c.createOscillator();
    chorusLfoA.type = 'sine';
    chorusLfoA.frequency.value = 0.42;
    const chorusLfoAGain = c.createGain();
    chorusLfoAGain.gain.value = 0.0034;
    chorusLfoA.connect(chorusLfoAGain);
    chorusLfoAGain.connect(this.chorusDelayA.delayTime);
    const chorusLfoB = c.createOscillator();
    chorusLfoB.type = 'sine';
    chorusLfoB.frequency.value = 0.63;
    const chorusLfoBGain = c.createGain();
    chorusLfoBGain.gain.value = 0.003;
    chorusLfoB.connect(chorusLfoBGain);
    chorusLfoBGain.connect(this.chorusDelayB.delayTime);
    chorusLfoA.start(0);
    chorusLfoB.start(0);
    this.chorusSum = c.createGain();
    this.chorusSum.gain.value = 0.55;
    this.chorusWet = c.createGain();
    this.chorusWet.gain.value = 0.2;

    // Echo / delay.
    this.delayNode = c.createDelay(1.2);
    this.delayNode.delayTime.value = patch.delayTime;
    this.delayFeedback = c.createGain();
    this.delayFeedback.gain.value = 0.26;
    this.delayWet = c.createGain();
    this.delayWet.gain.value = 0.2;

    // Reverb.
    this.reverbSend = c.createGain();
    this.reverbSend.gain.value = 1;
    this.convolver = c.createConvolver();
    this.convolver.buffer = makeImpulse(c);
    this.reverbWet = c.createGain();
    this.reverbWet.gain.value = 0.25;

    // Output shaping.
    this.lowShelf = c.createBiquadFilter();
    this.lowShelf.type = 'lowshelf';
    this.lowShelf.frequency.value = 190;
    this.lowShelf.gain.value = 2;
    this.highShelf = c.createBiquadFilter();
    this.highShelf.type = 'highshelf';
    this.highShelf.frequency.value = 3200;
    this.highShelf.gain.value = 1;
    this.compressor = c.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 22;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.01;
    this.compressor.release.value = 0.2;
    this.masterGain = c.createGain();
    this.masterGain.gain.value = 0.5;

    if (realtime) {
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.8;
      this.timeData = new Float32Array(new ArrayBuffer(256 * 4));
    }

    // Routing: voices → tone filter → drive → [dry + chorus + delay + reverb] → master chain.
    this.inputBus.connect(this.toneFilter);
    this.toneFilter.connect(this.driveShaper);
    this.driveShaper.connect(this.driveComp);
    this.driveComp.connect(this.dryGain);
    this.dryGain.connect(this.sumBus);

    this.driveComp.connect(this.chorusDelayA);
    this.driveComp.connect(this.chorusDelayB);
    this.chorusDelayA.connect(this.chorusSum);
    this.chorusDelayB.connect(this.chorusSum);
    this.chorusSum.connect(this.chorusWet);
    this.chorusWet.connect(this.sumBus);

    this.driveComp.connect(this.delayNode);
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayWet);
    this.delayWet.connect(this.sumBus);

    this.driveComp.connect(this.reverbSend);
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(this.reverbWet);
    this.reverbWet.connect(this.sumBus);

    this.sumBus.connect(this.lowShelf);
    this.lowShelf.connect(this.highShelf);
    this.highShelf.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    if (this.analyser) {
      this.masterGain.connect(this.analyser);
      this.analyser.connect(destination);
    } else {
      this.masterGain.connect(destination);
    }

    this.drumBus = c.createGain();
    this.drumBus.gain.value = 0.68;
    this.drumBus.connect(this.sumBus);

    this.pitchBendSource = c.createConstantSource();
    this.pitchBendSource.offset.value = 0;
    this.pitchBendSource.start(0);

    this.noiseBuffer = makeNoiseBuffer(c);
    this.applyTone(patch, macros, true);
  }

  get currentTime(): number {
    return this.ctx.currentTime;
  }

  setPatch(patch: SynthPatch, macros: MacroValues, immediate = false): void {
    this.patch = { ...patch };
    this.macros = { ...macros };
    this.applyTone(this.patch, this.macros, immediate);
  }

  setMacros(macros: MacroValues): void {
    this.macros = { ...macros };
    this.applyTone(this.patch, this.macros, false);
  }

  /** Switches the engine into (or out of) the XO / The Weeknd Sound Vault voicing. */
  setXo(active: boolean, knobs: XoMacroValues | null): void {
    this.xoActive = active;
    this.xo = knobs ? { ...knobs } : null;
    this.applyTone(this.patch, this.macros, false);
  }

  get xoEnabled(): boolean {
    return this.xoActive;
  }

  private setParam(param: AudioParam, value: number, immediate: boolean, timeConstant = 0.035): void {
    const safeValue = Number.isFinite(value) ? value : 0;
    if (immediate) {
      param.value = safeValue;
    } else {
      const now = this.ctx.currentTime;
      param.setTargetAtTime(safeValue, now, timeConstant);
    }
  }

  private applyTone(patch: SynthPatch, macros: MacroValues, immediate: boolean): void {
    const m = macrosToUnit(macros);
    const brightness = clamp(m.brightness + this.modWheel * 0.35, 0, 1);
    let cutoff = clamp(
      260 * Math.pow(2, brightness * 5.45 + m.warmth * 1.15) * patch.cutoff,
      180,
      16500,
    );
    let q = clamp(0.55 + m.wildness * 7.5 * patch.q, 0.4, 14);
    let lowShelf = (m.warmth - 0.45) * 11 + patch.sub * 3;
    let highShelf = (m.brightness - 0.45) * 10 + m.shimmer * 3;
    let drive = clamp(0.035 + m.wildness * 0.4 + m.retro * 0.22 + patch.q * 0.04, 0, 0.95);
    let chorusWet = clamp(0.03 + m.retro * patch.chorus * 0.46, 0, 0.62);
    let reverbWet = clamp((0.025 + m.space * 0.55) * patch.reverb, 0, 0.92);
    let reverbSend = 0.7 + m.space * 0.5;
    let delayWet = clamp((0.018 + m.space * 0.3) * patch.delay, 0, 0.58);
    let delayFeedback = clamp(0.14 + m.space * 0.27, 0, 0.54);
    const delayTime = clamp(patch.delayTime, 0.05, 1.1);
    let compThreshold = -9 - m.punch * 19;
    let compRatio = 2 + m.punch * 6.2;
    let compAttack = clamp(0.028 - m.punch * 0.023, 0.002, 0.06);
    let compRelease = clamp(0.3 - m.punch * 0.18, 0.06, 0.42);
    let master = 0.72 * Math.pow(Math.max(0.02, m.volume), 1.28);

    // XO / The Weeknd Sound Vault: every knob has a dedicated, clearly audible job.
    if (this.xoActive && this.xo) {
      const x = xoToUnit(this.xo);
      cutoff = clamp(190 * Math.pow(2, x.cutoff * 6.15 + this.modWheel * 1.4) * patch.cutoff, 120, 17500);
      q = clamp(0.55 + x.grit * 6.4 * patch.q, 0.4, 14);
      lowShelf = (x.warmth80 - 0.45) * 12 + patch.sub * 3;
      highShelf = 0.5 + x.cutoff * 4.5 + x.chorus * 2;
      drive = clamp(0.03 + x.grit * 0.58 + x.warmth80 * 0.1, 0, 0.95);
      chorusWet = clamp(0.02 + x.chorus * 0.62, 0, 0.68);
      reverbWet = clamp((0.03 + x.reverb * 0.7) * patch.reverb, 0, 0.94);
      reverbSend = 0.75 + x.reverb * 0.45;
      delayWet = clamp((0.02 + x.reverb * 0.24) * patch.delay, 0, 0.52);
      delayFeedback = clamp(0.12 + x.reverb * 0.26, 0, 0.5);
      compThreshold = -9 - x.subPunch * 20;
      compRatio = 2 + x.subPunch * 6;
      compAttack = clamp(0.03 - x.subPunch * 0.024, 0.002, 0.06);
      compRelease = clamp(0.3 - x.subPunch * 0.17, 0.06, 0.42);
      master = 0.74 * Math.pow(Math.max(0.02, x.volume), 1.25);
    }

    const next: ToneState = {
      cutoff,
      q,
      drive,
      chorusWet,
      reverbWet,
      delayWet,
      delayFeedback,
      master,
      lowShelf,
      highShelf,
      compThreshold,
      compRatio,
      compAttack,
      compRelease,
      delayTime,
    };

    const prev = this.tone;
    this.setParam(this.toneFilter.frequency, cutoff, immediate, 0.04);
    this.setParam(this.toneFilter.Q, q, immediate, 0.04);
    this.setParam(this.lowShelf.gain, lowShelf, immediate, 0.04);
    this.setParam(this.highShelf.gain, highShelf, immediate, 0.04);
    this.setParam(this.chorusWet.gain, chorusWet, immediate, 0.05);
    this.setParam(this.reverbSend.gain, reverbSend, immediate, 0.05);
    this.setParam(this.reverbWet.gain, reverbWet, immediate, 0.05);
    this.setParam(this.delayWet.gain, delayWet, immediate, 0.05);
    this.setParam(this.delayFeedback.gain, delayFeedback, immediate, 0.05);
    this.setParam(this.delayNode.delayTime, delayTime, immediate, 0.06);
    this.setParam(this.compressor.threshold, compThreshold, immediate, 0.04);
    this.setParam(this.compressor.ratio, compRatio, immediate, 0.04);
    this.setParam(this.compressor.attack, compAttack, immediate, 0.04);
    this.setParam(this.compressor.release, compRelease, immediate, 0.04);
    this.setParam(this.masterGain.gain, master, immediate, 0.04);

    if (immediate || Math.abs(drive - prev.drive) > 0.012) {
      this.driveShaper.curve = makeDriveCurve(drive);
      this.setParam(this.driveComp.gain, 1 / (0.82 + drive * 0.62), immediate, 0.04);
    }
    this.tone = next;
  }

  private resolveVoice(timbre: Timbre): ResolvedVoiceConfig {
    if (timbre === 'current') {
      return { patch: this.patch, macros: this.macros, peakScale: 1 };
    }
    if (timbre === 'pad') {
      const patch: SynthPatch = {
        ...this.patch,
        attack: Math.max(0.1, this.patch.attack * 2.1),
        release: Math.max(0.32, this.patch.release * 1.35),
        sustain: Math.max(0.72, this.patch.sustain),
        mix2: this.patch.mix2 * 1.12,
        detune: this.patch.detune + 2,
        shimmer: this.patch.shimmer * 1.15,
        cutoff: this.patch.cutoff * 0.85,
      };
      const macros: MacroValues = {
        ...this.macros,
        brightness: clamp(this.macros.brightness - 8, 0, 100),
        space: clamp(this.macros.space + 10, 0, 100),
        punch: clamp(this.macros.punch * 0.5, 0, 100),
        shimmer: clamp(this.macros.shimmer + 8, 0, 100),
        volume: clamp(this.macros.volume * 0.9, 0, 100),
      };
      return { patch, macros, peakScale: 0.82 };
    }
    const base = ICONIC_PRESETS.find((preset) => preset.id === 'trap-808')?.patch ?? this.patch;
    const patch: SynthPatch = {
      ...base,
      attack: 0.006,
      decay: 0.32,
      sustain: 0.78,
      release: 0.24,
      shimmer: 0.02,
    };
    const macros: MacroValues = {
      ...this.macros,
      warmth: Math.max(this.macros.warmth, 68),
      brightness: this.macros.brightness * 0.55,
      space: Math.min(this.macros.space, 28),
      retro: this.macros.retro * 0.3,
      punch: Math.max(this.macros.punch, 62),
      shimmer: 2,
      wildness: this.macros.wildness * 0.7,
    };
    return { patch, macros, peakScale: 0.98 };
  }

  /** Schedules a note with a known duration (used for chords, learning guides and studio playback). */
  playNote(
    note: number,
    velocity: number,
    at: number | null,
    durationSec: number | null,
    timbre: Timbre = 'current',
  ): Voice {
    const now = this.ctx.currentTime;
    const start = Math.max(at ?? now, now);
    const vel = clamp(velocity, 0.05, 1);
    const config = this.resolveVoice(timbre);
    const patch = config.patch;
    const m = macrosToUnit(config.macros);
    const freq = 440 * Math.pow(2, (note - 69) / 12);
    const attack = Math.max(0.003, patch.attack * (1.22 - m.punch * 0.55));
    const decay = Math.max(0.04, patch.decay * (1.08 - m.punch * 0.35));
    const sustain = clamp(patch.sustain, 0.05, 0.98);
    const release = Math.max(0.06, patch.release * (1.22 - m.punch * 0.32));
    const peak = 0.25 * (0.36 + 0.64 * vel) * config.peakScale;

    const osc1 = this.ctx.createOscillator();
    osc1.type = patch.wave1;
    osc1.frequency.setValueAtTime(freq, start);
    const osc2 = this.ctx.createOscillator();
    osc2.type = patch.wave2;
    osc2.frequency.setValueAtTime(freq, start);
    osc2.detune.setValueAtTime(patch.detune, start);

    const g1 = this.ctx.createGain();
    g1.gain.value = patch.mix1;
    const g2 = this.ctx.createGain();
    g2.gain.value = patch.mix2;

    const oscs: OscillatorNode[] = [osc1, osc2];
    this.pitchBendSource.connect(osc1.detune);
    this.pitchBendSource.connect(osc2.detune);
    const preMix = this.ctx.createGain();
    preMix.gain.value = 1;
    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(preMix);
    g2.connect(preMix);

    const xoUnit = this.xoActive && this.xo ? xoToUnit(this.xo) : null;

    // Sub oscillator one octave down.
    const subGainAmount =
      patch.sub *
      (0.34 + m.warmth * 0.85) *
      (timbre === 'bass' ? 1.18 : 0.85) *
      (xoUnit ? 0.7 + xoUnit.subPunch * 0.9 : 1);
    let sub: OscillatorNode | null = null;
    if (subGainAmount > 0.01) {
      sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq / 2, start);
      const sg = this.ctx.createGain();
      sg.gain.value = subGainAmount;
      sub.connect(sg);
      sg.connect(preMix);
      oscs.push(sub);
    }

    // Shimmer oscillator (usually octave up, sometimes two octaves).
    const shimmerAmount =
      patch.shimmer *
      (0.14 + m.shimmer * 0.82) *
      (timbre === 'bass' ? 0.2 : 1) *
      (xoUnit ? 0.55 + xoUnit.cutoff * 0.6 : 1);
    let shimmer: OscillatorNode | null = null;
    if (shimmerAmount > 0.01) {
      shimmer = this.ctx.createOscillator();
      shimmer.type = patch.wave1 === 'sawtooth' ? 'triangle' : 'sine';
      shimmer.frequency.setValueAtTime(freq * Math.max(2, patch.shimmerOctave), start);
      shimmer.detune.setValueAtTime(-4, start);
      const shg = this.ctx.createGain();
      shg.gain.value = shimmerAmount * 0.75;
      shimmer.connect(shg);
      shg.connect(preMix);
      oscs.push(shimmer);
    }

    const voiceFilter = this.ctx.createBiquadFilter();
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.value = timbre === 'bass' ? 2600 : Math.max(1800, 11500 * patch.cutoff);
    voiceFilter.Q.value = 0.4;
    const amp = this.ctx.createGain();
    amp.gain.value = 0;
    preMix.connect(voiceFilter);
    voiceFilter.connect(amp);
    amp.connect(this.inputBus);

    // Envelope.
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(peak, start + attack);
    amp.gain.setTargetAtTime(peak * sustain, start + attack, Math.max(0.035, decay / 2.8));

    let stopAt: number | null = null;
    if (durationSec !== null && Number.isFinite(durationSec)) {
      const holdEnd = start + Math.max(durationSec, attack + 0.05);
      amp.gain.setTargetAtTime(0, holdEnd, Math.max(0.025, release / 3.4));
      stopAt = holdEnd + release * 1.8 + 0.12;
    }

    // Per-voice vibrato LFO. The mod wheel adds a little extra movement.
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(patch.lfoRate * (0.72 + m.retro * 0.55), start);
    const lfoGain = this.ctx.createGain();
    const depthCents = patch.lfoDepth * (0.28 + m.wildness * 1.1 + m.retro * 0.55) * (1 + this.modWheel * 1.4);
    lfoGain.gain.setValueAtTime(depthCents, start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.detune);
    lfoGain.connect(osc2.detune);
    oscs.push(lfo);

    // XO tape wobble: slow wow + gentle flutter, like an old cassette reel.
    if (xoUnit && xoUnit.wobble > 0.01) {
      const wow = this.ctx.createOscillator();
      wow.type = 'sine';
      wow.frequency.setValueAtTime(0.62 + xoUnit.wobble * 1.1, start);
      const wowGain = this.ctx.createGain();
      wowGain.gain.setValueAtTime(xoUnit.wobble * 26, start);
      wow.connect(wowGain);
      wowGain.connect(osc1.detune);
      wowGain.connect(osc2.detune);
      const flutter = this.ctx.createOscillator();
      flutter.type = 'triangle';
      flutter.frequency.setValueAtTime(5.6 + xoUnit.wobble * 1.8, start);
      const flutterGain = this.ctx.createGain();
      flutterGain.gain.setValueAtTime(xoUnit.wobble * 4.5, start);
      flutter.connect(flutterGain);
      flutterGain.connect(osc1.detune);
      flutterGain.connect(osc2.detune);
      oscs.push(wow, flutter);
    }

    for (const osc of oscs) osc.start(start);
    if (stopAt !== null) {
      for (const osc of oscs) osc.stop(stopAt);
    }

    const voice: Voice = {
      note,
      timbre,
      amp,
      release,
      oscillators: oscs,
      extraStops: [],
      released: false,
      stopAt,
    };
    this.allVoices.add(voice);
    if (durationSec === null) this.activeVoices.push(voice);
    if (sub) sub.onended = () => this.cleanupVoice(voice);
    else if (shimmer) shimmer.onended = () => this.cleanupVoice(voice);
    else osc1.onended = () => this.cleanupVoice(voice);
    return voice;
  }

  private cleanupVoice(voice: Voice): void {
    if (voice.stopAt !== null && this.ctx.currentTime < voice.stopAt && this.realtime) return;
    this.allVoices.delete(voice);
    const idx = this.activeVoices.indexOf(voice);
    if (idx >= 0) this.activeVoices.splice(idx, 1);
  }

  private releaseVoice(voice: Voice, when: number, fadeOverride?: number): void {
    if (voice.released) return;
    voice.released = true;
    const t = Math.max(when, this.ctx.currentTime);
    const fade = Math.max(0.02, fadeOverride ?? voice.release);
    const tail = fadeOverride ? fade * 4 + 0.08 : Math.max(0.18, voice.release * 2.6);
    try {
      const gain = voice.amp.gain;
      if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(t);
      else gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0, t, fade / 3.2);
    } catch {
      // Ignore automation edge cases on unusual browser engines.
    }
    for (const osc of voice.oscillators) {
      try {
        osc.stop(t + tail);
      } catch {
        // The oscillator may already be stopped.
      }
    }
    voice.stopAt = t + tail;
  }

  noteOn(note: number, velocity = 0.82, timbre: Timbre = 'current'): void {
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices) {
      if (voice.note === note && !voice.released) this.releaseVoice(voice, now, 0.035);
    }
    this.activeVoices = this.activeVoices.filter((voice) => !voice.released);
    this.playNote(note, velocity, now, null, timbre);
  }

  noteOff(note: number): void {
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices) {
      if (voice.note === note && !voice.released) this.releaseVoice(voice, now);
    }
  }

  releaseAll(when?: number, fade?: number): void {
    const t = when ?? this.ctx.currentTime;
    for (const voice of [...this.activeVoices]) this.releaseVoice(voice, t, fade);
    this.activeVoices = [];
    if (fade !== undefined) {
      for (const voice of [...this.allVoices]) {
        if (voice.stopAt === null || voice.stopAt > t) {
          voice.released = true;
          for (const osc of voice.oscillators) {
            try {
              osc.stop(t + fade * 3 + 0.05);
            } catch {
              // Already stopped.
            }
          }
        }
      }
    }
  }

  setPitchBend(value: number): void {
    this.pitchBend = clamp(value, -1, 1);
    const cents = this.pitchBend * 200;
    const now = this.ctx.currentTime;
    this.pitchBendSource.offset.setTargetAtTime(cents, now, 0.012);
  }

  setModWheel(value: number): void {
    const next = clamp(value, 0, 1);
    if (Math.abs(next - this.modWheel) < 0.005) return;
    this.modWheel = next;
    this.applyTone(this.patch, this.macros, false);
  }

  triggerDrum(kind: DrumInstrument, velocity = 0.85, at: number | null = null): void {
    const c = this.ctx;
    const now = c.currentTime;
    const t = Math.max(at ?? now, now);
    const vel = clamp(velocity, 0.05, 1);
    const out = this.drumBus;

    const noise = (duration: number, gainPeak: number, filterType: BiquadFilterType, frequency: number, q: number, decay: number, when = t) => {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(frequency, when);
      filter.Q.setValueAtTime(q, when);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), when + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.02, decay));
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(when, Math.random() * 0.8);
      src.stop(when + duration + 0.05);
    };

    const tone = (
      type: OscillatorType,
      freqStart: number,
      freqEnd: number,
      gainPeak: number,
      decay: number,
      glide = 0.08,
    ) => {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t);
      if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + glide);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, decay));
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + decay + 0.06);
    };

    switch (kind) {
      case 'kick':
        tone('sine', 155, 43, 1.0 * vel, 0.36, 0.11);
        noise(0.04, 0.12 * vel, 'lowpass', 1200, 0.5, 0.025);
        break;
      case 'snare':
        tone('triangle', 190, 140, 0.34 * vel, 0.1, 0.05);
        noise(0.22, 0.5 * vel, 'bandpass', 1850, 0.8, 0.17);
        break;
      case 'clap':
        noise(0.05, 0.3 * vel, 'bandpass', 1150, 1.2, 0.028, t);
        noise(0.05, 0.26 * vel, 'bandpass', 1200, 1.2, 0.028, t + 0.012);
        noise(0.3, 0.36 * vel, 'bandpass', 1100, 1.0, 0.22, t + 0.026);
        break;
      case 'hat':
        noise(0.08, 0.24 * vel, 'highpass', 7900, 0.9, 0.045);
        break;
      case 'openhat':
        noise(0.34, 0.23 * vel, 'highpass', 7000, 0.8, 0.26);
        break;
      case 'rim':
        tone('square', 1700, 1500, 0.2 * vel, 0.028, 0.01);
        noise(0.04, 0.14 * vel, 'bandpass', 2400, 2, 0.02);
        break;
      case 'tom':
        tone('sine', 150, 78, 0.7 * vel, 0.3, 0.15);
        break;
      case 'crash':
        noise(1.2, 0.26 * vel, 'highpass', 5200, 0.6, 1.1);
        noise(0.8, 0.14 * vel, 'bandpass', 8200, 0.5, 0.7);
        break;
      default:
        break;
    }
  }

  /**
   * XO / The Weeknd Sound Vault pads: iconic 80s drums, vinyl crackle, dark
   * risers, a talkbox-style vocal chop and a dark synth stab — all synthesised.
   */
  triggerXoPad(kind: XoPadKind, velocity = 0.85, at: number | null = null): void {
    const c = this.ctx;
    const now = c.currentTime;
    const t = Math.max(at ?? now, now);
    const vel = clamp(velocity, 0.05, 1);
    const out = this.drumBus;

    const noiseBurst = (
      offset: number,
      duration: number,
      gainPeak: number,
      filterType: BiquadFilterType,
      frequency: number,
      q: number,
      decay: number,
      freqEnd?: number,
    ) => {
      const when = t + offset;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(20, frequency), when);
      if (freqEnd !== undefined) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + duration);
      filter.Q.setValueAtTime(q, when);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), when + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.02, decay));
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(when, Math.random() * 0.8);
      src.stop(when + duration + 0.06);
    };

    const tone = (
      type: OscillatorType,
      freqStart: number,
      freqEnd: number,
      gainPeak: number,
      decay: number,
      glide = 0.08,
      offset = 0,
    ) => {
      const when = t + offset;
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, when);
      if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + glide);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), when + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.03, decay));
      osc.connect(gain);
      gain.connect(out);
      osc.start(when);
      osc.stop(when + decay + 0.08);
    };

    switch (kind) {
      case 'kick':
        tone('sine', 168, 43, 1.05 * vel, 0.42, 0.1);
        noiseBurst(0, 0.035, 0.18 * vel, 'lowpass', 1900, 0.6, 0.022);
        break;
      case 'linnSnare': {
        // 80s LinnDrum-style snare with a gated reverb tail.
        tone('triangle', 215, 168, 0.4 * vel, 0.11, 0.05);
        noiseBurst(0, 0.2, 0.52 * vel, 'bandpass', 1750, 0.75, 0.14);
        const tail = c.createBufferSource();
        tail.buffer = this.noiseBuffer;
        tail.loop = true;
        const tailFilter = c.createBiquadFilter();
        tailFilter.type = 'bandpass';
        tailFilter.frequency.value = 1550;
        tailFilter.Q.value = 0.6;
        const tailGain = c.createGain();
        tailGain.gain.setValueAtTime(0.0001, t);
        tailGain.gain.linearRampToValueAtTime(0.24 * vel, t + 0.018);
        tailGain.gain.setValueAtTime(0.24 * vel, t + 0.24);
        tailGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
        tail.connect(tailFilter);
        tailFilter.connect(tailGain);
        tailGain.connect(out);
        tail.start(t + 0.01, Math.random() * 0.6);
        tail.stop(t + 0.36);
        break;
      }
      case 'hat':
        noiseBurst(0, 0.07, 0.27 * vel, 'highpass', 8400, 0.9, 0.045);
        break;
      case 'clap80': {
        noiseBurst(0, 0.05, 0.3 * vel, 'bandpass', 1150, 1.1, 0.028);
        noiseBurst(0.013, 0.05, 0.28 * vel, 'bandpass', 1250, 1.1, 0.028);
        noiseBurst(0.028, 0.05, 0.26 * vel, 'bandpass', 1180, 1.1, 0.028);
        const tail = c.createBufferSource();
        tail.buffer = this.noiseBuffer;
        tail.loop = true;
        const tailFilter = c.createBiquadFilter();
        tailFilter.type = 'bandpass';
        tailFilter.frequency.value = 1080;
        tailFilter.Q.value = 0.7;
        const tailGain = c.createGain();
        tailGain.gain.setValueAtTime(0.0001, t + 0.04);
        tailGain.gain.linearRampToValueAtTime(0.34 * vel, t + 0.055);
        tailGain.gain.setValueAtTime(0.34 * vel, t + 0.2);
        tailGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
        tail.connect(tailFilter);
        tailFilter.connect(tailGain);
        tailGain.connect(out);
        tail.start(t + 0.04, Math.random() * 0.5);
        tail.stop(t + 0.32);
        break;
      }
      case 'crackle': {
        for (let i = 0; i < 12; i += 1) {
          const offset = Math.random() * 0.42;
          noiseBurst(offset, 0.03, (0.08 + Math.random() * 0.2) * vel, 'highpass', 1800 + Math.random() * 4200, 0.8, 0.012 + Math.random() * 0.02);
        }
        noiseBurst(0.02, 0.5, 0.05 * vel, 'bandpass', 5200, 0.5, 0.48);
        break;
      }
      case 'riser': {
        const when = t;
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(85, when);
        osc.frequency.exponentialRampToValueAtTime(920, when + 0.62);
        const oscFilter = c.createBiquadFilter();
        oscFilter.type = 'lowpass';
        oscFilter.frequency.setValueAtTime(400, when);
        oscFilter.frequency.exponentialRampToValueAtTime(5200, when + 0.62);
        const oscGain = c.createGain();
        oscGain.gain.setValueAtTime(0.0001, when);
        oscGain.gain.linearRampToValueAtTime(0.22 * vel, when + 0.5);
        oscGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.7);
        osc.connect(oscFilter);
        oscFilter.connect(oscGain);
        oscGain.connect(out);
        osc.start(when);
        osc.stop(when + 0.74);

        const src = c.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.6;
        bp.frequency.setValueAtTime(320, when);
        bp.frequency.exponentialRampToValueAtTime(5600, when + 0.62);
        const ng = c.createGain();
        ng.gain.setValueAtTime(0.0001, when);
        ng.gain.linearRampToValueAtTime(0.3 * vel, when + 0.55);
        ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.68);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(when, Math.random() * 0.5);
        src.stop(when + 0.72);
        break;
      }
      case 'chop': {
        // Talkbox / vocoder-ish "ah" vocal chop.
        const when = t;
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(330, when);
        osc.frequency.exponentialRampToValueAtTime(262, when + 0.16);
        const f1 = c.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(780, when);
        f1.frequency.linearRampToValueAtTime(650, when + 0.22);
        f1.Q.value = 6;
        const f2 = c.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = 1180;
        f2.Q.value = 8;
        const amp = c.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.linearRampToValueAtTime(0.42 * vel, when + 0.02);
        amp.gain.setTargetAtTime(0.0001, when + 0.05, 0.07);
        osc.connect(f1);
        osc.connect(f2);
        f1.connect(amp);
        f2.connect(amp);
        amp.connect(out);
        osc.start(when);
        osc.stop(when + 0.34);
        noiseBurst(0, 0.22, 0.05 * vel, 'bandpass', 2400, 1.2, 0.2);
        break;
      }
      case 'stab': {
        // Dark minor-7 synth stab routed through the full XO FX chain.
        const when = t;
        const baseFreq = 130.81;
        const ratios = [1, 1.189, 1.498, 1.782, 0.5];
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 1.4;
        lp.frequency.setValueAtTime(3200, when);
        lp.frequency.exponentialRampToValueAtTime(420, when + 0.28);
        const amp = c.createGain();
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.linearRampToValueAtTime(0.2 * vel, when + 0.008);
        amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.36);
        lp.connect(amp);
        amp.connect(this.inputBus);
        ratios.forEach((ratio, index) => {
          const osc = c.createOscillator();
          osc.type = index === 4 ? 'sine' : 'sawtooth';
          osc.frequency.value = baseFreq * ratio;
          osc.detune.value = index % 2 === 0 ? 7 : -7;
          osc.connect(lp);
          osc.start(when);
          osc.stop(when + 0.42);
        });
        break;
      }
      default:
        break;
    }
  }

  getLevel(): number {
    if (!this.analyser || !this.timeData || !this.realtime) return 0;
    if (typeof AudioContext !== 'undefined' && !(this.ctx instanceof AudioContext)) return 0;
    if (this.ctx.state !== 'running') return 0;
    this.analyser.getFloatTimeDomainData(this.timeData as Float32Array<ArrayBuffer>);
    let sum = 0;
    for (let i = 0; i < this.timeData.length; i += 1) {
      const sample = this.timeData[i];
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / this.timeData.length);
    return clamp(rms * 4.2, 0, 1);
  }
}

/**
 * Lazy singleton wrapper for the browser. Nothing is created until the first
 * key press or playback click, so the initial page load stays silent.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private core: SoundEngineCore | null = null;
  private patch: SynthPatch = { ...(ICONIC_PRESETS[0]?.patch ?? {}) } as SynthPatch;
  private macros: MacroValues = { ...(ICONIC_PRESETS[0]?.macros ?? {}) } as MacroValues;
  private xoActive = false;
  private xo: XoMacroValues | null = null;
  private pendingTimers = new Set<number>();

  getMacros(): MacroValues {
    return { ...this.macros };
  }

  setXo(active: boolean, knobs: XoMacroValues | null): void {
    this.xoActive = active;
    this.xo = knobs ? { ...knobs } : null;
    this.core?.setXo(active, this.xo);
  }

  setPatch(patch: SynthPatch, macros: MacroValues): void {
    this.patch = { ...patch };
    this.macros = { ...macros };
    this.core?.setPatch(this.patch, this.macros, false);
  }

  setMacros(macros: MacroValues): void {
    this.macros = { ...macros };
    this.core?.setMacros(this.macros);
  }

  ensure(): SoundEngineCore | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor({ latencyHint: 'interactive' });
      } catch {
        try {
          this.ctx = new Ctor();
        } catch {
          return null;
        }
      }
      this.core = new SoundEngineCore(this.ctx, this.ctx.destination, this.patch, this.macros, true);
      this.core.setXo(this.xoActive, this.xo);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.core;
  }

  noteOn(note: number, velocity = 0.82): void {
    const core = this.ensure();
    core?.noteOn(note, velocity, 'current');
  }

  noteOff(note: number): void {
    this.core?.noteOff(note);
  }

  playNote(note: number, velocity = 0.8, durationSec?: number | null, timbre: Timbre = 'current', at?: number | null): void {
    const core = this.ensure();
    core?.playNote(note, velocity, at ?? null, durationSec ?? null, timbre);
  }

  playChord(notes: number[], durationSec: number, velocity = 0.78, timbre: Timbre = 'pad', at?: number | null): void {
    const core = this.ensure();
    if (!core) return;
    notes.forEach((note, index) => {
      core.playNote(note, velocity, (at ?? core.currentTime) + index * 0.006, durationSec, timbre);
    });
  }

  triggerDrum(kind: DrumInstrument, velocity = 0.85, at?: number | null): void {
    const core = this.ensure();
    core?.triggerDrum(kind, velocity, at ?? null);
  }

  triggerXoPad(kind: XoPadKind, velocity = 0.85, at?: number | null): void {
    const core = this.ensure();
    core?.triggerXoPad(kind, velocity, at ?? null);
  }

  setPitchBend(value: number): void {
    this.core?.setPitchBend(value);
  }

  setModWheel(value: number): void {
    this.core?.setModWheel(value);
  }

  releaseAll(fade?: number): void {
    this.pendingTimers.forEach((timer) => window.clearTimeout(timer));
    this.pendingTimers.clear();
    this.core?.releaseAll(undefined, fade);
  }

  clearPendingTimers(): void {
    this.pendingTimers.forEach((timer) => window.clearTimeout(timer));
    this.pendingTimers.clear();
  }

  getLevel(): number {
    return this.core?.getLevel() ?? 0;
  }

  get currentTime(): number {
    return this.core?.currentTime ?? 0;
  }

  isRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running' && this.core);
  }
}

export const soundEngine = new SoundEngine();
export { TUNABLE_MACROS };
