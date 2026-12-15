'use client';

import React, { useMemo, useRef } from 'react';
import { useApp } from '@/lib/store';
import { MACRO_DEFS } from '@/lib/presets';
import { XO_MACRO_DEFS, getWeekndStarter } from '@/lib/weeknd';
import {
  BLACK_KEYS,
  FINGER_NAMES,
  WHITE_KEY_NOTES,
  fingerHintForNotes,
  foldIntoRange,
  makeChordNotes,
  noteNameWithOctave,
} from '@/lib/music';
import { clamp, cn } from '@/lib/utils';
import { Icon } from './icons';
import { RotaryKnob } from './ui';

export function ControllerDock() {
  const {
    tab,
    midi,
    pressedKeys,
    pressVirtualKey,
    releaseVirtualKey,
    activePad,
    triggerPad,
    padConfigs,
    octaveOffset,
    changeOctave,
    resetOctave,
    pitchBend,
    modWheel,
    setPitchBendValue,
    setModWheelValue,
    macros,
    setMacroValue,
    activeKnobIndex,
    song,
    learnStep,
    stepLayout,
    learnWaitMode,
    learnCollected,
    setMidiModalOpen,
    oneFingerChord,
    setOneFingerChord,
    weekndPreset,
    weekndMacros,
    setWeekndMacro,
    weekndStarterId,
    xoJamming,
    xoJamStep,
  } = useApp();

  const isXo = tab === 'xo';
  const pitchStripRef = useRef<HTMLDivElement>(null);
  const modStripRef = useRef<HTMLDivElement>(null);
  const pitchDraggingRef = useRef(false);
  const modDraggingRef = useRef(false);

  const xoStarter = isXo ? getWeekndStarter(weekndStarterId) : null;
  const xoChord = xoStarter ? xoStarter.chords[(xoJamming ? xoJamStep : 0) % xoStarter.chords.length] : null;
  const xoGuideNotes = useMemo(() => {
    if (!isXo || !xoChord) return [];
    return foldIntoRange(makeChordNotes(xoChord, 3));
  }, [isXo, xoChord]);

  const pressedSet = useMemo(() => new Set(pressedKeys), [pressedKeys]);
  const targetSet = useMemo(
    () => new Set(tab === 'learn' ? stepLayout.virtualNotes : isXo ? xoGuideNotes : []),
    [tab, stepLayout.virtualNotes, isXo, xoGuideNotes],
  );
  const collectedSet = useMemo(
    () => new Set(tab === 'learn' && learnWaitMode ? learnCollected : []),
    [tab, learnWaitMode, learnCollected],
  );
  const fingerMap = useMemo(() => {
    const map = new Map<number, number>();
    if (tab !== 'learn') return map;
    const hints = fingerHintForNotes(stepLayout.virtualNotes);
    stepLayout.virtualNotes.forEach((note, index) => map.set(note, hints.numbers[index] ?? index + 1));
    return map;
  }, [tab, stepLayout.virtualNotes]);

  const currentStep = song.steps[Math.min(learnStep, Math.max(0, song.steps.length - 1))];
  const octaveLow = 3 + octaveOffset;
  const octaveHigh = 5 + octaveOffset;
  const rangeLabel = `C${octaveLow}–C${octaveHigh}`;
  const cue = tab === 'learn' ? stepLayout.cue : null;

  const padSectionLabel =
    tab === 'studio' ? 'ชุดกลอง' : isXo ? 'เสียงกลอง & เสียงร้อง' : tab === 'learn' ? 'ปุ่มลัดคอร์ด' : 'ลองฟังคอร์ด';

  const knobSectionLabel =
    tab === 'lab'
      ? 'ปุ่มปรับเสียงแบบง่าย'
      : tab === 'studio'
        ? 'ปุ่มเสียงสำหรับแทร็กซินธ์'
        : isXo
          ? 'ปุ่มเสียงโหมด The Weeknd'
          : tab === 'coach'
            ? 'ปุ่มเสียงสำหรับเครื่องดนตรีของคุณ'
            : 'ปุ่มเสียงสำหรับเพลงแนะนำและคีย์ของคุณ';

  const keyboardHint =
    tab === 'learn'
      ? currentStep
        ? learnWaitMode
          ? `โหมดรอให้กดถูก · กดคอร์ด ${currentStep.chord}`
          : `คอร์ดถัดไป · ${currentStep.chord}`
        : 'พร้อมเมื่อคุณพร้อม'
      : tab === 'studio'
        ? 'แพด = ชุดกลอง · คีย์ = ซินธ์'
        : tab === 'lab'
          ? 'กดคีย์หรือแพดคอร์ดเพื่อลองเสียง'
          : isXo
            ? xoChord
              ? `${xoJamming ? 'กำลังเล่นท่อน' : 'ท่อน'} ${xoChord} · ${weekndPreset.thaiLabel}`
              : `เล่นคีย์เพื่อเสียง ${weekndPreset.thaiLabel}`
            : 'เล่นไปด้วยระหว่างคุยกับผู้ช่วย';

  const updatePitchFromPointer = (clientY: number) => {
    const el = pitchStripRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relative = 1 - (clientY - rect.top) / rect.height;
    setPitchBendValue(clamp((relative - 0.5) * 2.2, -1, 1));
  };

  const updateModFromPointer = (clientY: number) => {
    const el = modStripRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relative = 1 - (clientY - rect.top) / rect.height;
    setModWheelValue(relative);
  };

  const isConnected = midi.status === 'connected';
  const statusText = isConnected ? 'ออนไลน์' : midi.status === 'requesting' ? '…' : 'เดโม';
  const shortName = midi.deviceName ? midi.deviceName.replace(/m-?vave\s*/i, '').slice(0, 12) : null;

  return (
    <section className="dock-shell" aria-label="คีย์บอร์ด MIDI M-VAVE SMK-25 II จำลอง">
      <div className={cn('hw-chassis flex flex-col', isXo && 'xo-chassis')} data-tour="dock" data-theme={isXo ? 'xo' : 'default'}>
        <span className="hw-screw left-2.5 top-2.5" />
        <span className="hw-screw right-2.5 top-2.5" />
        <span className="hw-screw bottom-2.5 left-2.5" />
        <span className="hw-screw bottom-2.5 right-2.5" />

        {/* Top hardware row: identity, pads, encoders */}
        <div className="no-scrollbar flex h-[108px] flex-none items-stretch gap-x-3 overflow-x-auto overflow-y-hidden px-4 pb-1.5 pt-2.5 xl:gap-x-4">
          {/* Brand + octave + touch strips */}
          <div className="flex w-[194px] shrink-0 items-stretch gap-2.5 xl:w-[208px] 2xl:w-[224px]">
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[9px] font-semibold tracking-[0.2em] text-muted/80">M-VAVE</span>
                  <span className="h-1 w-1 rounded-full bg-muted/40" />
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-mono text-[8.5px] font-semibold tracking-[0.08em]',
                      isConnected ? 'text-acid' : 'text-amber',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        isConnected ? 'bg-acid shadow-[0_0_8px_#D6FF63]' : 'bg-amber/90',
                      )}
                    />
                    {statusText} {shortName ? `· ${shortName}` : ''}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <h2 className="whitespace-nowrap font-display text-[19px] font-bold leading-none tracking-[-0.01em] text-paper">SMK-25 II</h2>
                  <span className="hidden whitespace-nowrap font-mono text-[8px] tracking-[0.08em] text-faint 2xl:inline">คีย์บอร์ด 25 คีย์</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changeOctave(-1)}
                  aria-label="ลดอ็อกเทฟลงหนึ่งขั้น"
                  data-hint="อ็อกเทฟลง — เลื่อนทุกคีย์ต่ำลงหนึ่งอ็อกเทฟ"
                  className={cn(
                    'flex h-[30px] flex-1 items-center justify-center gap-1 rounded-[9px] border border-line-strong bg-gradient-to-b from-ink-700 to-ink-900 px-2 font-mono text-[10px] font-semibold text-paper shadow-[inset_0_1px_0_rgba(255,255,255,.1),0_2px_0_#07090c] transition active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                    cue?.direction === 'down' && 'border-acid/70 text-acid shadow-[0_0_18px_rgba(214,255,99,.28),inset_0_1px_0_rgba(255,255,255,.1)]',
                  )}
                >
                  <Icon name="minus" size={11} strokeWidth={2.4} /> OCT
                </button>
                <button
                  type="button"
                  onClick={resetOctave}
                  aria-label="กลับไปช่วงคีย์เริ่มต้น"
                  data-hint="ช่วงคีย์ปัจจุบัน คลิกเพื่อกลับไปอ็อกเทฟเริ่มต้น"
                  className="flex h-[30px] min-w-[64px] flex-col items-center justify-center rounded-[9px] border border-black/60 bg-[#10141a] px-1.5 font-mono text-[9px] font-semibold leading-tight text-electric shadow-[inset_0_2px_6px_rgba(0,0,0,.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
                >
                  <span className="text-[7.5px] tracking-[0.06em] text-faint">OCT {octaveOffset > 0 ? `+${octaveOffset}` : octaveOffset}</span>
                  <span className="text-[10px] tracking-[0.04em] text-electric">{rangeLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => changeOctave(1)}
                  aria-label="เพิ่มอ็อกเทฟขึ้นหนึ่งขั้น"
                  data-hint="อ็อกเทฟขึ้น — เลื่อนทุกคีย์สูงขึ้นหนึ่งอ็อกเทฟ"
                  className={cn(
                    'flex h-[30px] flex-1 items-center justify-center gap-1 rounded-[9px] border border-line-strong bg-gradient-to-b from-ink-700 to-ink-900 px-2 font-mono text-[10px] font-semibold text-paper shadow-[inset_0_1px_0_rgba(255,255,255,.1),0_2px_0_#07090c] transition active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                    cue?.direction === 'up' && 'border-acid/70 text-acid shadow-[0_0_18px_rgba(214,255,99,.28),inset_0_1px_0_rgba(255,255,255,.1)]',
                  )}
                >
                  OCT <Icon name="plus" size={11} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            {/* Capacitive touch strips */}
            <div className="flex shrink-0 items-stretch gap-1.5">
              <div className="flex flex-col items-center gap-0.5">
                <div
                  ref={pitchStripRef}
                  role="slider"
                  aria-label="แถบพิทช์ (เสียงสูง-ต่ำ)"
                  aria-valuemin={-1}
                  aria-valuemax={1}
                  aria-valuenow={Number(pitchBend.toFixed(2))}
                  tabIndex={0}
                  data-hint="แถบพิทช์ — ลากขึ้นหรือลงเพื่อทำให้เสียงสูงต่ำ ปล่อยแล้วจะเด้งกลับเอง"
                  data-hint-pos="top"
                  className="relative h-[72px] w-[15px] cursor-ns-resize touch-none rounded-full border border-black/70 bg-[#0b0e13] shadow-[inset_0_2px_6px_rgba(0,0,0,.75)] outline-none focus-visible:ring-2 focus-visible:ring-electric/70"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    pitchDraggingRef.current = true;
                    updatePitchFromPointer(event.clientY);
                  }}
                  onPointerMove={(event) => {
                    if (pitchDraggingRef.current) updatePitchFromPointer(event.clientY);
                  }}
                  onPointerUp={(event) => {
                    pitchDraggingRef.current = false;
                    try {
                      event.currentTarget.releasePointerCapture(event.pointerId);
                    } catch {
                      // Ignore.
                    }
                    setPitchBendValue(0);
                  }}
                  onPointerCancel={() => {
                    pitchDraggingRef.current = false;
                    setPitchBendValue(0);
                  }}
                >
                  <span className="pointer-events-none absolute left-1/2 top-1/2 h-px w-2.5 -translate-x-1/2 -translate-y-1/2 bg-white/20" />
                  <span
                    className="pointer-events-none absolute left-1/2 h-[14px] w-[9px] -translate-x-1/2 translate-y-1/2 rounded-full bg-electric shadow-[0_0_10px_rgba(119,232,255,.8)]"
                    style={{ bottom: `${50 + pitchBend * 42}%` }}
                  />
                </div>
                <span className="whitespace-nowrap text-[8px] font-medium text-faint">พิทช์</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <div
                  ref={modStripRef}
                  role="slider"
                  aria-label="แถบมอดูเลชัน"
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={Number(modWheel.toFixed(2))}
                  tabIndex={0}
                  data-hint="แถบมอดูเลชัน — ลากขึ้นเพื่อเพิ่มเสียงสั่นเบา ๆ และเปิดความสว่างของเสียง"
                  data-hint-pos="top"
                  className="relative h-[72px] w-[15px] cursor-ns-resize touch-none rounded-full border border-black/70 bg-[#0b0e13] shadow-[inset_0_2px_6px_rgba(0,0,0,.75)] outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    modDraggingRef.current = true;
                    updateModFromPointer(event.clientY);
                  }}
                  onPointerMove={(event) => {
                    if (modDraggingRef.current) updateModFromPointer(event.clientY);
                  }}
                  onPointerUp={(event) => {
                    modDraggingRef.current = false;
                    try {
                      event.currentTarget.releasePointerCapture(event.pointerId);
                    } catch {
                      // Ignore.
                    }
                  }}
                  onPointerCancel={() => {
                    modDraggingRef.current = false;
                  }}
                >
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-full bg-gradient-to-t from-acid/80 to-acid/25"
                    style={{ height: `${modWheel * 100}%` }}
                  />
                  <span
                    className="pointer-events-none absolute left-1/2 h-[14px] w-[9px] -translate-x-1/2 translate-y-1/2 rounded-full bg-paper shadow-[0_0_10px_rgba(214,255,99,.65)]"
                    style={{ bottom: `${modWheel * 86}%` }}
                  />
                </div>
                <span className="whitespace-nowrap text-[8px] font-medium text-faint">ม็อด</span>
              </div>
            </div>
          </div>

          {/* Pads */}
          <div className="flex w-[276px] shrink-0 flex-col xl:w-[312px] 2xl:w-[330px]">
            <div className="mb-1 flex h-[14px] items-center justify-between gap-2">
              <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted/80">
                แพด <span className="text-faint">/ {padSectionLabel}</span>
              </span>
              <span className="hidden font-mono text-[8px] uppercase tracking-[0.08em] text-faint sm:inline">ช่อง 10 · 8 แพด</span>
            </div>
            <div className="grid flex-1 grid-cols-4 grid-rows-2 gap-1.5">
              {padConfigs.map((pad, index) => {
                const isActive = activePad === index;
                return (
                  <div
                    key={index}
                    className="relative min-h-[34px]"
                    data-hint={`${pad.hint} (แพด ${index + 1})`}
                    data-hint-pos={index < 2 ? 'left' : index > 5 ? 'right' : 'top'}
                  >
                    <button
                      type="button"
                      aria-label={`แพด ${index + 1}: ${pad.label}`}
                      disabled={!pad.active}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        triggerPad(index, 0.9, 'ui');
                      }}
                      className={cn('pad-cell flex h-full w-full flex-col items-center justify-center px-1', isActive && 'is-active', !pad.active && 'opacity-40')}
                      style={{
                        background: isActive
                          ? `linear-gradient(180deg, ${pad.color} 0%, ${pad.color}cc 100%)`
                          : `linear-gradient(180deg, ${pad.color}24 0%, ${pad.color}0d 55%, #12161c 100%)`,
                        borderColor: isActive ? '#ffffff' : `${pad.color}55`,
                        boxShadow: isActive
                          ? `0 0 22px ${pad.color}b0, inset 0 1px 0 rgba(255,255,255,.55)`
                          : `inset 0 1px 0 rgba(255,255,255,.08), inset 0 -10px 14px ${pad.color}12, 0 2px 4px rgba(0,0,0,.3)`,
                      }}
                    >
                      <span
                        className="pointer-events-none absolute left-1.5 top-1 font-mono text-[7px] font-semibold"
                        style={{ color: isActive ? 'rgba(10,14,8,.7)' : 'rgba(200,210,223,.42)' }}
                      >
                        {index + 1}
                      </span>
                      <span
                        className="pointer-events-none max-w-full truncate font-display text-[11px] font-bold leading-tight tracking-[-0.01em]"
                        style={{ color: isActive ? '#0b0f08' : pad.color }}
                      >
                        {pad.label}
                      </span>
                      <span
                        className="pointer-events-none mt-0.5 h-[3px] w-[3px] rounded-full"
                        style={{ backgroundColor: isActive ? '#0b0f08' : pad.color, opacity: isActive ? 0.7 : 0.65 }}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 8 endless encoders */}
          <div className="flex min-w-[470px] flex-1 flex-col xl:min-w-0">
            <div className="mb-1 flex h-[14px] items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted/80">
                <span className="hidden xl:inline">ปุ่มหมุน</span>
                <span className="text-faint">/ {knobSectionLabel}</span>
              </span>
              <span className="hidden shrink-0 font-mono text-[8px] uppercase tracking-[0.08em] text-faint 2xl:inline">CC 30–37</span>
            </div>
            <div className="grid flex-1 grid-cols-4 gap-x-1 gap-y-0.5 sm:grid-cols-8">
              {isXo
                ? XO_MACRO_DEFS.map((def, index) => {
                    const value = weekndMacros[def.id];
                    const highlight = activeKnobIndex === index;
                    return (
                      <div
                        key={def.id}
                        data-hint={`${def.label} — ${def.description}`}
                        data-hint-pos={index < 2 ? 'left' : index > 5 ? 'right' : 'top'}
                        className={cn(
                          'relative flex min-w-0 flex-col items-center justify-center rounded-xl px-0.5 py-0.5 transition-colors',
                          highlight && 'bg-white/[0.055]',
                        )}
                      >
                        <RotaryKnob
                          value={value}
                          onChange={(next) => setWeekndMacro(def.id, next)}
                          size={44}
                          color={def.color}
                          ariaLabel={`${def.label} (ปุ่มเสียง The Weeknd)`}
                          className="!drop-shadow-none"
                        />
                        <div className="mt-0.5 flex max-w-full flex-col items-center leading-none">
                          <span className="max-w-full truncate text-[9.5px] font-semibold tracking-[-0.01em] text-paper/90">{def.dockLabel}</span>
                          <span className="mt-0.5 font-mono text-[8px] text-faint">{Math.round(value)}</span>
                        </div>
                      </div>
                    );
                  })
                : MACRO_DEFS.map((def, index) => {
                    const value = macros[def.id];
                    const highlight = activeKnobIndex === index;
                    return (
                      <div
                        key={def.id}
                        data-hint={`${def.label} — ${def.description}`}
                        data-hint-pos={index < 2 ? 'left' : index > 5 ? 'right' : 'top'}
                        className={cn(
                          'relative flex min-w-0 flex-col items-center justify-center rounded-xl px-0.5 py-0.5 transition-colors',
                          highlight && 'bg-white/[0.055]',
                        )}
                      >
                        <RotaryKnob
                          value={value}
                          onChange={(next) => setMacroValue(def.id, next)}
                          size={44}
                          color={def.color}
                          ariaLabel={`${def.label} (ปุ่มปรับเสียง)`}
                          className="!drop-shadow-none"
                        />
                        <div className="mt-0.5 flex max-w-full flex-col items-center leading-none">
                          <span className="max-w-full truncate text-[9.5px] font-semibold tracking-[-0.01em] text-paper/90">{def.dockLabel}</span>
                          <span className="mt-0.5 font-mono text-[8px] text-faint">{Math.round(value)}</span>
                        </div>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>

        {/* 25-key keybed */}
        <div className="min-h-0 flex-1 px-3.5 pb-2.5">
          <div className="flex h-full min-h-[92px] flex-col rounded-[14px] border border-black/70 bg-[#07090d] px-1.5 pb-1.5 pt-1 shadow-[inset_0_2px_8px_rgba(0,0,0,.65)]">
            <div className="flex h-[27px] flex-none items-center justify-between gap-2 px-1.5">
              <button
                type="button"
                role="switch"
                aria-checked={oneFingerChord}
                aria-label="โหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)"
                data-hint="โหมดกดนิ้วเดียวเป็นคอร์ด — กดคีย์เดียวก็ได้คอร์ดเต็ม ๆ 5 เสียง (1-3-5-7-9) เหมาะกับมือใหม่สุด ๆ"
                data-hint-pos="top"
                onClick={() => setOneFingerChord(!oneFingerChord)}
                className={cn(
                  'flex h-[23px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[10.5px] font-bold transition-all outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                  oneFingerChord
                    ? 'border-transparent bg-acid text-[#0e1209] shadow-[0_0_18px_rgba(214,255,99,.4)]'
                    : 'border-acid/45 bg-acid/[0.08] text-acid hover:bg-acid/15',
                )}
              >
                <Icon name="chords" size={12} strokeWidth={2.2} />
                <span>โหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)</span>
                <span
                  className={cn(
                    'relative inline-flex h-[13px] w-[23px] shrink-0 items-center rounded-full transition-colors',
                    oneFingerChord ? 'bg-[#0e1209]/25' : 'bg-white/15',
                  )}
                  aria-hidden="true"
                >
                  <span
                    className={cn(
                      'absolute top-[2px] h-[9px] w-[9px] rounded-full transition-all',
                      oneFingerChord ? 'left-[12px] bg-[#0e1209]' : 'left-[2px] bg-acid',
                    )}
                  />
                </span>
              </button>

              <div className="flex min-w-0 flex-1 items-center justify-center">
                {cue ? (
                  <span className="inline-flex animate-target items-center gap-1.5 whitespace-nowrap rounded-full border border-acid/50 bg-acid/15 px-2.5 py-[2px] font-mono text-[9px] font-semibold tracking-[0.02em] text-acid">
                    <Icon name={cue.direction === 'up' ? 'arrowUp' : 'arrowDown'} size={11} strokeWidth={2.4} />
                    กด OCT {cue.direction === 'up' ? '+' : '−'} {cue.count > 1 ? `${cue.count} ครั้ง` : ''}บนคีย์บอร์ด
                  </span>
                ) : (
                  <span className="truncate text-[10.5px] font-medium text-muted">
                    {tab === 'learn' && currentStep ? (
                      <>
                        <span className="text-faint">กำลังแนะนำ </span>
                        <span className="font-semibold" style={{ color: song.color }}>
                          {currentStep.chord}
                        </span>
                        <span className="text-faint"> · {keyboardHint}</span>
                      </>
                    ) : (
                      keyboardHint
                    )}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMidiModalOpen(true)}
                className={cn(
                  'hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-[3px] font-mono text-[8.5px] font-semibold tracking-[0.02em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70 sm:inline-flex',
                  isConnected
                    ? 'border-acid/35 bg-acid/10 text-acid hover:bg-acid/15'
                    : 'border-line-strong bg-white/[0.035] text-muted hover:text-paper',
                )}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', isConnected ? 'bg-acid shadow-[0_0_7px_#D6FF63]' : 'bg-amber')} />
                {isConnected ? 'SMK-25 II กำลังทำงาน' : midi.status === 'unsupported' ? 'โหมดเดโม · ใช้เมาส์' : 'โหมดเดโม · เชื่อมต่อ MIDI'}
              </button>
            </div>

            <div className="slim-scroll min-h-0 flex-1 overflow-x-auto overflow-y-hidden pb-0.5">
              <div className="relative flex h-full min-h-[62px] min-w-[700px] gap-[2px]">
                {WHITE_KEY_NOTES.map((note) => {
                  const pressed = pressedSet.has(note);
                  const target = targetSet.has(note);
                  const hit = collectedSet.has(note);
                  const finger = fingerMap.get(note);
                  const showLabel = note === 48 || note === 60 || note === 72;
                  return (
                    <button
                      key={note}
                      type="button"
                      aria-label={`${noteNameWithOctave(note)} คีย์${target ? ' — คีย์เป้าหมาย' : ''}`}
                      title={`${noteNameWithOctave(note)} · คลิกหรือกดค้างแล้วกดคีย์อื่นต่อได้`}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        try {
                          event.currentTarget.setPointerCapture(event.pointerId);
                        } catch {
                          // Ignore.
                        }
                        pressVirtualKey(note, 0.86);
                      }}
                      onPointerUp={(event) => {
                        try {
                          event.currentTarget.releasePointerCapture(event.pointerId);
                        } catch {
                          // Ignore.
                        }
                        releaseVirtualKey(note);
                      }}
                      onPointerCancel={() => releaseVirtualKey(note)}
                      onContextMenu={(event) => event.preventDefault()}
                      className={cn(
                        'key-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/80',
                        target && 'is-target',
                        hit && 'is-hit',
                        pressed && 'is-pressed',
                      )}
                    >
                      {target && finger ? (
                        <span
                          className={cn(
                            'pointer-events-none absolute left-1/2 flex h-[17px] w-[17px] -translate-x-1/2 items-center justify-center rounded-full font-mono text-[9px] font-bold shadow-sm',
                            pressed || hit ? 'bg-ink-950/85 text-acid' : 'bg-ink-950/80 text-electric',
                            showLabel ? 'bottom-[19px]' : 'bottom-[8px]',
                          )}
                        >
                          {finger}
                        </span>
                      ) : null}
                      {showLabel ? <span className="key-note-label">{noteNameWithOctave(note)}</span> : null}
                    </button>
                  );
                })}

                {BLACK_KEYS.map(({ note, afterWhite }) => {
                  const pressed = pressedSet.has(note);
                  const target = targetSet.has(note);
                  const hit = collectedSet.has(note);
                  const finger = fingerMap.get(note);
                  const widthPct = (0.62 / 15) * 100;
                  const leftPct = ((afterWhite + 1) / 15) * 100 - widthPct / 2;
                  return (
                    <button
                      key={note}
                      type="button"
                      aria-label={`${noteNameWithOctave(note)} คีย์${target ? ' — คีย์เป้าหมาย' : ''}`}
                      title={`${noteNameWithOctave(note)} · คลิกหรือกดค้างแล้วกดคีย์อื่นต่อได้`}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        try {
                          event.currentTarget.setPointerCapture(event.pointerId);
                        } catch {
                          // Ignore.
                        }
                        pressVirtualKey(note, 0.86);
                      }}
                      onPointerUp={(event) => {
                        try {
                          event.currentTarget.releasePointerCapture(event.pointerId);
                        } catch {
                          // Ignore.
                        }
                        releaseVirtualKey(note);
                      }}
                      onPointerCancel={() => releaseVirtualKey(note)}
                      onContextMenu={(event) => event.preventDefault()}
                      className={cn(
                        'key-black flex items-end justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/80',
                        target && 'is-target',
                        hit && 'is-hit',
                        pressed && 'is-pressed',
                      )}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      {target && finger ? (
                        <span
                          className={cn(
                            'pointer-events-none mb-[7px] flex h-[17px] w-[17px] items-center justify-center rounded-full font-mono text-[9px] font-bold shadow-sm',
                            pressed || hit ? 'bg-ink-950/85 text-acid' : 'bg-ink-950/85 text-electric',
                          )}
                        >
                          {finger}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function getFingerName(finger: number): string {
  return FINGER_NAMES[finger] ?? '';
}
