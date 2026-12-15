'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '@/lib/store';
import {
  FINGER_NAMES,
  chordPlainName,
  fingerHintForNotes,
  keyNameThai,
  noteName,
} from '@/lib/music';
import { cn, sleep } from '@/lib/utils';
import { Icon } from '../icons';
import { AdvancedSection, Modal, PillButton, Toggle } from '../ui';
import { FallingNotes } from './falling-notes';

const SONG_IDEAS = [
  'บัลลาดเศร้า ๆ เหมือนนั่งมองฝนตก',
  'ซินธ์เวฟฝัน ๆ ในคีย์ A ไมเนอร์',
  'ป็อปสดใสสนุก ๆ ในคีย์ C เมเจอร์',
  'Am F C G',
  'โลไฟล์ชิล ๆ สำหรับอ่านหนังสือ',
];

const CARD_BAR_HEIGHTS = [
  [14, 26, 18, 30, 22],
  [20, 12, 28, 16, 26],
  [12, 24, 14, 28, 20],
  [26, 16, 22, 12, 28],
  [18, 28, 14, 24, 16],
  [24, 14, 30, 18, 22],
];

function SongArt({ color, seed, size = 'md' }: { color: string; seed: number; size?: 'sm' | 'md' }) {
  const heights = CARD_BAR_HEIGHTS[seed % CARD_BAR_HEIGHTS.length];
  return (
    <span
      className={cn(
        'relative flex shrink-0 items-end justify-center gap-[3px] overflow-hidden rounded-[13px] border',
        size === 'md' ? 'h-10 w-10 pb-2.5' : 'h-8 w-8 pb-2',
      )}
      style={{
        borderColor: `${color}45`,
        background: `radial-gradient(28px 24px at 80% 10%, ${color}38, transparent 70%), linear-gradient(160deg, #232a34 0%, #12161c 100%)`,
      }}
    >
      {heights.map((height, index) => (
        <span
          key={index}
          className="w-[3px] rounded-full"
          style={{
            height: size === 'md' ? height * 0.62 : height * 0.48,
            backgroundColor: color,
            opacity: 0.55 + index * 0.1,
          }}
        />
      ))}
    </span>
  );
}

function DifficultyDots({ level, color = '#D6FF63' }: { level: number; color?: string }) {
  return (
    <span className="inline-flex items-center gap-[3px]" title={`ระดับความยาก ${level} จาก 3`}>
      {[1, 2, 3].map((dot) => (
        <span
          key={dot}
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: dot <= level ? color : 'rgba(255,255,255,.14)' }}
        />
      ))}
    </span>
  );
}

export function LearnView() {
  const app = useApp();
  const {
    songs,
    song,
    selectSong,
    importMidiFile,
    generateAiSong,
    learnStep,
    learnProgress,
    learnPlaying,
    learnWaitMode,
    learnAutoFit,
    loopA,
    loopB,
    learnCompleted,
    learnMessage,
    learnFinished,
    stepLayout,
    toggleLearnPlay,
    stopLearn,
    jumpToStep,
    setLearnWaitMode,
    toggleAutoFit,
  } = app;

  const [query, setQuery] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentIndex = Math.min(learnStep, Math.max(0, song.steps.length - 1));
  const currentStep = song.steps[currentIndex];
  const totalSteps = song.steps.length;
  const loopActive = loopA !== null && loopB !== null && loopB >= loopA;
  const currentColor = song.color;
  const nextStep = song.steps[nextStepIndex(currentIndex, loopA, loopB, totalSteps)];

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter((item) =>
      [item.title, item.genre, item.vibe, item.keyName, item.subtitle].some((field) => field.toLowerCase().includes(q)),
    );
  }, [songs, query]);

  const hints = useMemo(() => fingerHintForNotes(stepLayout.virtualNotes.length > 0 ? stepLayout.virtualNotes : currentStep?.notes ?? []), [stepLayout.virtualNotes, currentStep]);
  const displayNotes = stepLayout.virtualNotes.length > 0 ? stepLayout.virtualNotes : currentStep?.notes ?? [];

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setImporting(true);
    const ok = await importMidiFile(file);
    setImporting(false);
    if (ok) setImportOpen(false);
  };

  const handleGenerate = async () => {
    const prompt = aiPrompt.trim();
    if (!prompt || generating) return;
    setGenerating(true);
    await sleep(950);
    generateAiSong(prompt);
    setGenerating(false);
    setAiPrompt('');
    setImportOpen(false);
  };

  const startLabel = learnPlaying
    ? 'หยุดชั่วคราว (Pause)'
    : learnFinished
      ? 'เล่นอีกครั้ง (Start)'
      : learnWaitMode
        ? 'เริ่มฝึกทีละคอร์ด (Start)'
        : 'เริ่มเล่นเลย (Start)';

  return (
    <div className="flex h-full min-h-0 gap-3 p-3 sm:p-4 xl:gap-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".mid,.midi,audio/midi,audio/x-midi"
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      {/* Song library */}
      <aside className="hidden w-[252px] flex-none flex-col xl:flex 2xl:w-[286px]">
        <div className="panel flex min-h-0 flex-1 flex-col rounded-[26px] p-3.5">
          <div className="flex items-center justify-between px-1">
            <span className="eyebrow">คลังเพลง</span>
            <span className="rounded-full border border-line bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] font-semibold text-faint">
              {songs.length} เพลง
            </span>
          </div>
          <h2 className="mt-1 px-1 font-display text-[19px] font-semibold tracking-[-0.02em] text-paper">วันนี้อยากเล่นเพลงไหน?</h2>

          <label className="relative mt-3 block">
            <span className="sr-only">ค้นหาเพลง</span>
            <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ค้นหาเพลงหรืออารมณ์…"
              className="h-10 w-full rounded-xl border border-line bg-ink-900/70 pl-8 pr-3 text-[12.5px] text-paper placeholder:text-faint outline-none transition focus:border-acid/40 focus:ring-2 focus:ring-acid/15"
            />
          </label>

          <div className="slim-scroll -mx-1 mt-2.5 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-1 pb-1">
            {filteredSongs.map((item, index) => {
              const active = item.id === song.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSong(item.id)}
                  className={cn(
                    'preset-card group flex w-full items-center gap-2.5 rounded-2xl border px-2.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                    active ? 'bg-white/[0.06]' : 'border-transparent bg-white/[0.018] hover:bg-white/[0.04]',
                  )}
                  style={
                    active
                      ? {
                          borderColor: `${item.color}55`,
                          background: `linear-gradient(90deg, ${item.color}18 0%, rgba(255,255,255,.035) 100%)`,
                          boxShadow: `inset 3px 0 0 ${item.color}`,
                        }
                      : undefined
                  }
                >
                  <SongArt color={item.color} seed={index} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold tracking-[-0.01em] text-paper">{item.title}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        {item.source === 'ai' ? (
                          <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.08em]" style={{ color: item.color }}>
                            AI
                          </span>
                        ) : null}
                        {item.source === 'import' ? (
                          <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.08em]" style={{ color: item.color }}>
                            MIDI
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-faint">
                      <span>{item.bpm} BPM</span>
                      <span className="opacity-50">·</span>
                      <span>{item.steps.length} คอร์ด</span>
                      <span className="opacity-50">·</span>
                      <DifficultyDots level={item.difficulty} color={item.color} />
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted/70">{item.vibe}</span>
                  </span>
                </button>
              );
            })}
            {filteredSongs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-[12px] text-faint">
                ไม่พบเพลงที่ตรงกับ “{query}”
                <button type="button" onClick={() => setImportOpen(true)} className="mt-2 block w-full font-semibold text-acid hover:underline">
                  ให้ AI สร้างเพลงใหม่แทน
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-line/80 pt-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              data-hint="นำเข้าไฟล์ .mid หรือ .midi ใดก็ได้ โน้ตในไฟล์จะกลายเป็นขั้นเพลงที่กดตามได้ และพอดีกับ 25 คีย์ของคุณ"
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-ink-800/80 px-2 text-[12px] font-semibold text-paper transition hover:border-acid/40 hover:bg-ink-750 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
            >
              <Icon name="upload" size={14} className="text-muted" />
              นำเข้า MIDI
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              data-hint="พิมพ์ชื่อเพลงหรือวางลิงก์ YouTube — AI ในเครื่องจะร่างลำดับคอร์ดให้เล่นได้ทันที"
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-electric/25 bg-electric/[0.08] px-2 text-[12px] font-semibold text-electric transition hover:border-electric/45 hover:bg-electric/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/70"
            >
              <Icon name="sparkles" size={14} />
              AI / ลิงก์
            </button>
          </div>
        </div>
      </aside>

      {/* Center learning stage */}
      <section className="flex min-w-0 flex-1 flex-col gap-2.5">
        {/* Compact picker on smaller screens */}
        <div className="flex items-center gap-2 xl:hidden">
          <div className="relative min-w-0 flex-1">
            <Icon name="learn" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <select
              value={song.id}
              onChange={(event) => selectSong(event.target.value)}
              aria-label="เลือกเพลง"
              className="h-10 w-full appearance-none rounded-xl border border-line bg-ink-850 pl-8 pr-8 text-[12.5px] font-semibold text-paper outline-none focus:border-acid/40"
            >
              {songs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} — {item.genre}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-faint" />
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-ink-850 px-3 text-[12px] font-semibold text-paper"
          >
            <Icon name="upload" size={13} /> MIDI
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-electric/25 bg-electric/[0.08] px-3 text-[12px] font-semibold text-electric"
          >
            <Icon name="sparkles" size={13} /> AI
          </button>
        </div>

        {/* Title row */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-1">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="eyebrow shrink-0 whitespace-nowrap" style={{ color: currentColor }}>
                กำลังฝึก
              </span>
              <span className="hidden h-1 w-1 shrink-0 rounded-full bg-faint sm:block" />
              <span className="font-mono text-[9.5px] font-medium tracking-[0.03em] text-faint sm:text-[10px]">
                {song.genre} · {song.bpm} BPM · {keyNameThai(song.keyName)} · {totalSteps} ห้อง
              </span>
            </div>
            <h1 className="mt-0.5 truncate font-display text-[24px] font-semibold leading-tight tracking-[-0.025em] text-paper 2xl:text-[27px]">
              {song.title}
              <span className="ml-2 hidden text-[15px] font-normal tracking-[-0.01em] text-faint sm:inline">/ {song.vibe}</span>
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={toggleLearnPlay}
              data-hint={
                learnPlaying
                  ? 'หยุดชั่วคราว กดปุ่มเดิมอีกครั้งเพื่อเล่นต่อจากคอร์ดนี้'
                  : learnWaitMode
                    ? 'เริ่มฝึกในโหมดรอให้กดถูก คอร์ดปัจจุบันจะรอจนกว่าคุณจะกดคีย์ที่สว่าง'
                    : 'เริ่มเล่นไกด์ แต่ละคอร์ดจะสว่างขึ้นบนคีย์บอร์ดพร้อมเสียงจริง'
              }
              data-hint-pos="bottom"
              className="start-button inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-[15px] font-bold text-[#06210f] transition hover:brightness-105 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
            >
              <Icon name={learnPlaying ? 'pause' : 'play'} size={18} strokeWidth={2.4} />
              {startLabel}
            </button>
            {learnPlaying ? (
              <button
                type="button"
                onClick={stopLearn}
                data-hint="หยุดและกลับไปเริ่มคอร์ดนี้ใหม่"
                data-hint-pos="bottom"
                aria-label="หยุด"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-ink-850/80 text-muted transition hover:border-line-strong hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
              >
                <Icon name="stop" size={14} />
              </button>
            ) : null}
            <div
              className="flex h-11 shrink-0 items-center gap-2.5 rounded-full border border-line bg-ink-850/80 pl-4 pr-2"
              data-hint="พอดี 25 คีย์ จะจัดทุกคอร์ดให้อยู่ในคีย์บอร์ด 25 คีย์ของ SMK-25 II และบอกว่าต้องกด OCT − / OCT + เมื่อไหร่"
              data-hint-pos="bottom"
            >
              <span className="text-[12px] font-semibold text-paper">พอดี 25 คีย์</span>
              <Toggle checked={learnAutoFit} onChange={toggleAutoFit} small accent="#D6FF63" ariaLabel="พอดี 25 คีย์ (Auto-Fit)" />
            </div>
          </div>
        </div>

        {/* Stage */}
        <div
          data-tour="learn-stage"
          className="learn-stage-bg relative flex min-h-[292px] flex-1 overflow-hidden rounded-[28px] border border-line shadow-panel"
        >
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-50" />
          <div
            className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: currentColor }}
          />
          <div className="relative grid h-full w-full grid-cols-1 md:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]">
            {/* Chord teaching card */}
            <div className="relative z-10 flex min-h-0 flex-col justify-between gap-3 p-5 xl:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="eyebrow flex items-center gap-2 text-muted/80">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold text-ink-950" style={{ backgroundColor: currentColor }}>
                    {currentIndex + 1}
                  </span>
                  คอร์ดที่ {currentIndex + 1} จาก {totalSteps}
                </span>
                <span className="flex items-center gap-2">
                  {loopActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-lavender/35 bg-lavender/10 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.04em] text-lavender">
                      <Icon name="loop" size={10} /> วนซ้ำ {loopA! + 1}–{loopB! + 1}
                    </span>
                  ) : null}
                  <DifficultyDots level={song.difficulty} color={currentColor} />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-end gap-3">
                  <h2 className="font-display text-[62px] font-bold leading-[0.95] tracking-[-0.04em] text-paper xl:text-[76px] 2xl:text-[82px]">
                    {learnFinished ? 'เก่งมาก!' : currentStep?.chord ?? '—'}
                  </h2>
                  <span className="mb-2 hidden rounded-full px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.04em] xl:inline" style={{ backgroundColor: `${currentColor}1c`, color: currentColor }}>
                    {learnFinished ? 'ครบทุกคอร์ด' : learnWaitMode ? 'ตาของคุณ' : 'ถัดไป'}
                  </span>
                </div>
                <p className="mt-2.5 text-[14px] font-medium text-muted">
                  <span className="text-paper">{learnFinished ? 'เล่นครบทุกคอร์ดแล้ว' : chordPlainName(currentStep?.chord ?? 'C')}</span>
                  <span className="mx-1.5 text-faint">·</span>
                  <span className="font-mono text-[11.5px] tracking-[0.04em] text-faint">
                    {(displayNotes.length > 0 ? displayNotes : currentStep?.notes ?? []).map((note) => noteName(note)).join('  ')}
                  </span>
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {!learnFinished && displayNotes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {displayNotes.map((note, index) => {
                      const finger = hints.numbers[index] ?? index + 1;
                      return (
                        <span
                          key={`${note}-${index}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.045] py-1 pl-1 pr-2.5"
                        >
                          <span
                            className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold text-ink-950"
                            style={{ backgroundColor: currentColor }}
                          >
                            {finger}
                          </span>
                          <span className="text-[11.5px] font-semibold text-paper/90">
                            {FINGER_NAMES[finger] ?? 'นิ้ว'} <span className="font-normal text-faint">ที่ {noteName(note)}</span>
                          </span>
                        </span>
                      );
                    })}
                  </div>
                ) : null}

                {learnFinished ? (
                  <div className="rounded-2xl border border-acid/25 bg-acid/[0.08] px-3.5 py-3">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-acid">
                      <Icon name="star" size={15} /> คุณเล่นครบทั้ง {totalSteps} คอร์ดของ “{song.title}” แล้ว!
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      กดปุ่มเขียวเพื่อวนอีกรอบ ลองเปิดโหมดรอให้กดถูกเพื่อความท้าทายที่มากขึ้น หรือเลือกเพลงใหม่จากคลังเพลงได้เลย
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-black/25 px-3.5 py-2.5">
                    <Icon name="ear" size={15} className="mt-0.5 shrink-0" />
                    <p className="text-[12px] leading-[1.6] text-muted">{learnMessage ?? currentStep?.tip}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Falling-note guide */}
            <div className="relative hidden min-h-[280px] md:block">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#11161d] to-transparent" />
              <div className="absolute inset-0">
                <FallingNotes
                  steps={song.steps}
                  currentStep={currentIndex}
                  progress={learnProgress}
                  playing={learnPlaying}
                  waitMode={learnWaitMode}
                  autoFit={learnAutoFit}
                  octaveOffset={app.octaveOffset}
                  accent={currentColor}
                />
              </div>

              <div className="pointer-events-none absolute right-4 top-4 z-20 flex flex-col items-end gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.04em] backdrop-blur-md',
                    learnWaitMode
                      ? 'border-lavender/40 bg-lavender/15 text-lavender'
                      : learnPlaying
                        ? 'border-white/15 bg-black/30 text-paper'
                        : 'border-white/10 bg-black/25 text-muted',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      learnWaitMode ? 'bg-lavender' : learnPlaying ? 'animate-pulse bg-acid' : 'bg-faint',
                    )}
                  />
                  {learnWaitMode ? 'โหมดรอให้กดถูก' : learnPlaying ? 'ไกด์สด' : 'พร้อม'}
                </span>
                {stepLayout.cue ? (
                  <span className="inline-flex animate-target items-center gap-1.5 rounded-full border border-acid/45 bg-ink-950/80 px-2.5 py-1 text-[10.5px] font-semibold text-acid backdrop-blur-md">
                    <Icon name={stepLayout.cue.direction === 'up' ? 'arrowUp' : 'arrowDown'} size={12} strokeWidth={2.2} />
                    กด OCT {stepLayout.cue.direction === 'up' ? '+' : '−'} บน SMK-25 II
                  </span>
                ) : null}
              </div>

              <div className="pointer-events-none absolute left-5 top-4 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 backdrop-blur-md">
                <span className="font-mono text-[9px] font-semibold tracking-[0.04em] text-faint">ถัดไป</span>
                <span className="text-[11.5px] font-semibold text-paper/90">
                  {nextStep ? `${nextStep.chord} · ${chordPlainName(nextStep.chord)}` : 'จบเพลง'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progression strip */}
        <div className="panel-soft flex flex-col gap-2 rounded-2xl px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="hidden shrink-0 items-center gap-1.5 pl-1 sm:flex">
              <Icon name="route" size={14} className="text-faint" />
              <span className="eyebrow">ลำดับคอร์ด</span>
            </span>
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
              {song.steps.map((step, index) => {
                const active = index === currentIndex && !learnFinished;
                const done = learnCompleted[index];
                const marker = index === loopA ? 'A' : index === loopB ? 'B' : null;
                return (
                  <button
                    key={`${step.chord}-${index}`}
                    type="button"
                    onClick={() => jumpToStep(index)}
                    title={`ไปที่ห้อง ${index + 1}: ${chordPlainName(step.chord)}`}
                    className={cn(
                      'group relative flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-semibold tracking-[-0.01em] transition-all outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                      active
                        ? 'border-transparent text-[#0d1109]'
                        : done
                          ? 'border-white/[0.09] bg-white/[0.055] text-paper/85 hover:bg-white/[0.08]'
                          : 'border-white/[0.06] bg-white/[0.022] text-muted hover:border-white/15 hover:text-paper',
                    )}
                    style={
                      active
                        ? {
                            backgroundColor: currentColor,
                            boxShadow: `0 0 24px ${currentColor}55, inset 0 1px 0 rgba(255,255,255,.4)`,
                          }
                        : undefined
                    }
                  >
                    {active ? (
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 rounded-l-[11px] bg-black/15"
                        style={{ width: `${Math.round(learnProgress * 100)}%` }}
                      />
                    ) : null}
                    {done && !active ? <Icon name="check" size={11} strokeWidth={2.6} className="relative text-acid" /> : null}
                    <span className="relative">{step.chord}</span>
                    {marker ? (
                      <span className="relative ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-lavender/20 font-mono text-[8px] font-bold text-lavender">
                        {marker}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <span className="hidden shrink-0 pr-1 font-mono text-[10px] font-semibold text-faint sm:block">
              {Math.round(((currentIndex + learnProgress) / Math.max(1, totalSteps)) * 100)}%
            </span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/[0.055]">
            <div
              className="h-full rounded-full transition-[width] duration-100"
              style={{
                width: `${Math.min(100, ((currentIndex + learnProgress) / Math.max(1, totalSteps)) * 100)}%`,
                background: `linear-gradient(90deg, ${currentColor}88, ${currentColor})`,
              }}
            />
          </div>
        </div>

        {/* Practice helper below stage on tablets and phones */}
        <div className="lg:hidden">
          <PracticePanel />
        </div>
      </section>

      {/* Practice helper on desktop */}
      <aside data-tour="learn-practice" className="hidden w-[280px] flex-none lg:flex 2xl:w-[304px]">
        <PracticePanel />
      </aside>

      {/* Import / AI generate modal */}
      <Modal
        open={importOpen}
        onClose={() => {
          if (!generating) setImportOpen(false);
        }}
        title="เพิ่มเพลงหรือไอเดีย"
        subtitle="เลือกเพลงจากคลัง นำเข้าไฟล์ MIDI หรือบอกสิ่งที่อยากเล่น — Keywave จะสร้างบทเรียนให้คุณ"
        icon="sparkles"
        width="max-w-2xl"
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-electric/20 bg-electric/[0.045] p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-electric/15 text-electric">
                <Icon name="sparkles" size={14} />
              </span>
              <p className="text-[13px] font-semibold text-paper">จากชื่อเพลง ลิงก์ YouTube หรือไอเดียคอร์ด</p>
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Icon name="link" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  value={aiPrompt}
                  onChange={(event) => setAiPrompt(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void handleGenerate();
                  }}
                  placeholder="เช่น เพลงซินธ์เวฟฝัน ๆ แบบ The Weeknd หรือวางลิงก์ YouTube"
                  className="h-12 w-full rounded-xl border border-line bg-ink-900/80 pl-9 pr-3 text-[13px] text-paper placeholder:text-faint outline-none transition focus:border-electric/50 focus:ring-2 focus:ring-electric/15"
                />
              </div>
              <button
                type="button"
                disabled={!aiPrompt.trim() || generating}
                onClick={() => void handleGenerate()}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-electric px-5 text-[13px] font-bold text-ink-950 shadow-[0_6px_24px_rgba(119,232,255,.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {generating ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-950/30 border-t-ink-950" />
                    กำลังร่าง…
                  </>
                ) : (
                  <>
                    <Icon name="wand" size={15} />
                    ให้ AI สร้างให้
                  </>
                )}
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SONG_IDEAS.map((idea) => (
                <PillButton key={idea} onClick={() => setAiPrompt(idea)} className="!py-1.5 !text-[11px]">
                  {idea}
                </PillButton>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
              AI ในเครื่องจะอ่านชื่องเพลง คำบอกอารมณ์ คีย์ หรือสัญลักษณ์คอร์ดที่คุณพิมพ์ (ถ้าเป็นลิงก์ YouTube จะใช้คำแวดล้อมแทน) แล้วร่างลำดับคอร์ด 8 คอร์ดให้เล่นได้ทันที ไม่ต้องใช้คีย์ API หรือสมัครสมาชิก
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hairline flex-1" />
            <span className="text-[11px] font-medium text-faint">หรือนำเข้าไฟล์ MIDI</span>
            <div className="hairline flex-1" />
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void handleFile(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex flex-col items-center gap-2.5 rounded-2xl border border-dashed px-5 py-6 text-center transition',
              dragging ? 'border-acid/60 bg-acid/[0.06]' : 'border-line-strong bg-ink-900/40',
            )}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.045] text-paper">
              <Icon name="upload" size={20} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-paper">วางไฟล์ .mid หรือ .midi ตรงนี้</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-faint">
                ระบบจะเปลี่ยนโน้ตในไฟล์เป็นคอร์ดและขั้นเพลงทีละคีย์ จัดให้พอดีกับคีย์บอร์ด 25 คีย์ (ไฟล์ที่มีแต่เสียงกลองจะถูกข้าม)
              </p>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-ink-800 px-5 text-[12.5px] font-semibold text-paper transition hover:border-acid/40 disabled:opacity-50"
            >
              <Icon name="upload" size={14} />
              {importing ? 'กำลังอ่านไฟล์…' : 'เลือกไฟล์ MIDI'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function nextStepIndex(current: number, loopA: number | null, loopB: number | null, total: number): number {
  if (loopA !== null && loopB !== null && loopB >= loopA && current >= loopB) return loopA;
  return Math.min(total - 1, current + 1);
}

function PracticePanel() {
  const {
    learnWaitMode,
    setLearnWaitMode,
    learnSpeed,
    setLearnSpeedValue,
    learnPlaying,
    learnCompleted,
    learnStep,
    loopA,
    loopB,
    setLoopA,
    setLoopB,
    clearLoop,
    song,
    jumpToStep,
    restartLearn,
    learnAutoFit,
  } = useApp();
  const total = song.steps.length;
  const completed = learnCompleted.filter(Boolean).length;
  const percent = Math.round((completed / Math.max(1, total)) * 100);
  const loopActive = loopA !== null && loopB !== null && loopB >= loopA;
  const effectiveBpm = Math.round(song.bpm * learnSpeed);

  return (
    <div className="panel flex h-full w-full flex-col rounded-[26px] p-3.5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">ตัวช่วยฝึก</span>
        <button
          type="button"
          onClick={restartLearn}
          data-hint="กลับไปเริ่มที่คอร์ดแรก (จุดวนซ้ำ A–B ยังอยู่เหมือนเดิม)"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ink-800/70 text-muted transition hover:border-line-strong hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
          aria-label="เริ่มเพลงใหม่ตั้งแต่ต้น"
        >
          <Icon name="skipBack" size={14} />
        </button>
      </div>

      {/* Mastery */}
      <div className="mt-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="font-display text-[32px] font-semibold leading-none tracking-[-0.03em] text-paper">
              {completed}
              <span className="ml-1 text-[16px] font-normal text-faint">/ {total}</span>
            </div>
            <div className="mt-1.5 text-[12px] font-medium text-muted">คอร์ดที่ฝึกผ่านแล้ว</div>
          </div>
          <div className="flex items-center gap-1 pb-1">
            {Array.from({ length: Math.min(5, total) }, (_, index) => (
              <span
                key={index}
                className="flex h-5 w-5 items-center justify-center rounded-full"
                style={{
                  backgroundColor: index < Math.ceil((completed / total) * 5) ? `${song.color}22` : 'rgba(255,255,255,.04)',
                  color: index < Math.ceil((completed / total) * 5) ? song.color : '#4b5563',
                }}
              >
                <Icon name="star" size={11} filled={index < Math.ceil((completed / total) * 5)} strokeWidth={1.4} />
              </span>
            ))}
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${percent}%`, background: `linear-gradient(90deg, ${song.color}99, ${song.color})` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[10.5px] text-faint">
          <span>{learnPlaying ? 'กำลังเล่นอยู่' : 'ค่อย ๆ ทำไป ไม่ต้องรีบ'}</span>
          <span className="font-mono">{percent}%</span>
        </div>
      </div>

      {/* Wait Mode */}
      <div className="mt-2.5 flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.022] p-3.5">
        <span
          className={cn(
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
            learnWaitMode ? 'bg-lavender/18 text-lavender' : 'bg-white/[0.05] text-muted',
          )}
        >
          <Icon name="wait" size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-paper">โหมดรอให้กดถูก</p>
          <p className="mt-0.5 text-[11.5px] leading-snug text-faint">เพลงจะหยุดรอจนกว่าคุณจะกดคีย์ที่สว่างถูกตัว</p>
        </div>
        <Toggle
          checked={learnWaitMode}
          onChange={setLearnWaitMode}
          accent="#B8A1FF"
          ariaLabel="โหมดรอให้กดถูก"
          hint="โหมดรอให้กดถูก — เพลงจะไม่ไปต่อจนกว่าคุณจะกดคีย์ที่สว่างให้ครบ"
        />
      </div>

      {/* Advanced: tempo fine-tuning + A–B loop */}
      <AdvancedSection className="mt-2.5" hint="ปรับความเร็วการฝึกแบบละเอียดและตั้งช่วงวนซ้ำ A–B">
        <div className="grid gap-2.5">
          {/* Tempo */}
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] px-3 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-paper">ความเร็วการฝึก</span>
              <span className="font-mono text-[10.5px] font-semibold text-acid">
                {Math.round(learnSpeed * 100)}% <span className="text-faint">· {effectiveBpm} BPM</span>
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={1}
              value={Math.round(learnSpeed * 100)}
              onChange={(event) => setLearnSpeedValue(Number(event.target.value) / 100)}
              aria-label="ความเร็วการฝึก"
              data-hint="ปรับความเร็วการฝึก — เลื่อนซ้ายเพื่อเล่นช้า ๆ เลื่อนขวาเพื่อความเร็วเต็มที่"
              className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-acid"
              style={{
                background: `linear-gradient(90deg, #D6FF63 0%, #D6FF63 ${((learnSpeed * 100 - 50) / 50) * 100}%, rgba(255,255,255,.1) ${((learnSpeed * 100 - 50) / 50) * 100}%)`,
              }}
            />
            <div className="mt-2 flex justify-between text-[10px] text-faint">
              <span>50% · ช้า</span>
              <span>75%</span>
              <span>100% · เต็มที่</span>
            </div>
          </div>

          {/* A–B loop */}
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] px-3 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-paper">
                <Icon name="loop" size={13} className="text-lavender" /> วนซ้ำช่วง A–B
              </span>
              {loopActive ? (
                <span className="rounded-full bg-lavender/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-lavender">
                  ห้อง {loopA! + 1}–{loopB! + 1}
                </span>
              ) : (
                <span className="font-mono text-[9px] text-faint">ปิดอยู่</span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={setLoopA}
                data-hint="ตั้งจุดเริ่มวนซ้ำ (A) ที่คอร์ดที่คุณกำลังเล่นอยู่ตอนนี้"
                className={cn(
                  'flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/70',
                  loopA === learnStep
                    ? 'border-lavender/50 bg-lavender/15 text-lavender'
                    : 'border-line bg-ink-800/70 text-muted hover:border-line-strong hover:text-paper',
                )}
              >
                <span className="font-mono text-[9px] text-lavender">A</span> ตั้งจุดเริ่ม
              </button>
              <button
                type="button"
                onClick={setLoopB}
                data-hint="ตั้งจุดสิ้นสุดวนซ้ำ (B) ตรงนี้ เพลงจะวนไปมาระหว่าง A กับ B"
                className={cn(
                  'flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/70',
                  loopB === learnStep
                    ? 'border-lavender/50 bg-lavender/15 text-lavender'
                    : 'border-line bg-ink-800/70 text-muted hover:border-line-strong hover:text-paper',
                )}
              >
                <span className="font-mono text-[9px] text-lavender">B</span> ตั้งจุดจบ
              </button>
              <button
                type="button"
                onClick={clearLoop}
                disabled={loopA === null && loopB === null}
                data-hint="ลบช่วงวนซ้ำออก แล้วเล่นทั้งเพลงตามปกติ"
                className="flex h-9 items-center justify-center rounded-lg border border-line bg-ink-800/70 text-[11px] font-semibold text-muted transition hover:border-line-strong hover:text-paper disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/70"
              >
                ล้างค่า
              </button>
            </div>
            {loopActive ? (
              <button
                type="button"
                onClick={() => jumpToStep(loopA!)}
                className="mt-2 w-full text-left text-[11px] leading-snug text-lavender/80 hover:text-lavender"
              >
                ไปที่ห้อง {loopA! + 1} · {song.steps[loopA!]?.chord}
              </button>
            ) : null}
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-black/20 px-3 py-2.5">
            <Icon name={learnAutoFit ? 'lock' : 'info'} size={13} className="mt-0.5 shrink-0 text-faint" />
            <p className="text-[10.5px] leading-snug text-faint">
              {learnAutoFit
                ? 'พอดี 25 คีย์เปิดอยู่ ทุกคอร์ดจะอยู่ในคีย์บอร์ด 25 คีย์เสมอ และถ้าเลื่อนอ็อกเทฟออกไป คีย์บอร์ดด้านล่างจะมีป้าย OCT ± บอก'
                : 'พอดี 25 คีย์ปิดอยู่ MIDI ที่นำเข้าจะเล่นในระดับเสียงเดิม ใช้ OCT − / + หากคอร์ดหลุดออกนอกคีย์บอร์ด'}
            </p>
          </div>
        </div>
      </AdvancedSection>
    </div>
  );
}
