'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import {
  WEEKND_PRESETS,
  WEEKND_STARTERS,
  XO_ERAS,
  chordKeyGuide,
  getWeekndStarter,
  type WeekndPreset,
  type WeekndStarter,
} from '@/lib/weeknd';
import { cn } from '@/lib/utils';
import { Icon } from '../icons';

function EraBadge({ eraId }: { eraId: string }) {
  const era = XO_ERAS.find((item) => item.id === eraId) ?? XO_ERAS[0];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold"
      style={{ borderColor: `${era.color}55`, backgroundColor: `${era.color}1c`, color: '#FFE4F0' }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: era.color, boxShadow: `0 0 8px ${era.color}` }} />
      {era.title}
    </span>
  );
}

function chooseXoPreset(
  presetId: string,
  selectWeekndPreset: (id: string) => void,
  selectWeekndStarter: (id: string) => void,
) {
  const matchingStarter = WEEKND_STARTERS.find((item) => item.presetId === presetId);
  if (matchingStarter) {
    // Loading a starter also loads its matching preset and restarts the jam if one is running.
    selectWeekndStarter(matchingStarter.id);
  } else {
    selectWeekndPreset(presetId);
  }
}

function PresetRow({ preset, index }: { preset: WeekndPreset; index: number }) {
  const { weekndPresetId, selectWeekndPreset, selectWeekndStarter } = useApp();
  const active = preset.id === weekndPresetId;
  return (
    <button
      type="button"
      onClick={() => chooseXoPreset(preset.id, selectWeekndPreset, selectWeekndStarter)}
      aria-pressed={active}
      className={cn(
        'xo-preset-card group flex w-full items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-fuchsia-400/70',
        active ? 'xo-preset-active' : 'border-white/[0.06] bg-white/[0.025] hover:border-fuchsia-400/30 hover:bg-white/[0.05]',
      )}
    >
      <span
        className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-[15px] font-bold text-white"
        style={{
          borderColor: `${preset.color}66`,
          background: `radial-gradient(24px 20px at 75% 20%, ${preset.color2}80, transparent 72%), linear-gradient(150deg, ${preset.color}cc 0%, #1a0b1f 100%)`,
          boxShadow: active ? `0 0 18px ${preset.color}55` : undefined,
        }}
      >
        <span className="font-display leading-none">{String(index + 1).padStart(2, '0')}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold leading-tight text-paper">{preset.name}</span>
        <span className="mt-0.5 block truncate text-[11px] text-fuchsia-100/65">{preset.thaiLabel}</span>
      </span>
      <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full', active ? 'bg-fuchsia-400 text-[#1a0714]' : 'text-fuchsia-200/50')}>
        <Icon name={active ? 'check' : 'play'} size={active ? 11 : 10} strokeWidth={2.4} />
      </span>
    </button>
  );
}

function StarterCard({ starter, index }: { starter: WeekndStarter; index: number }) {
  const {
    weekndStarterId,
    selectWeekndStarter,
    xoJamming,
    xoJamStep,
    toggleXoJam,
    stopXoJam,
    weekndPresetId,
  } = useApp();
  const [pick, setPick] = useState(0);
  const active = weekndStarterId === starter.id;
  const jamIndex = xoJamming && active ? xoJamStep % starter.chords.length : -1;
  const guideIndex = jamIndex >= 0 ? jamIndex : pick;
  const guideChord = starter.chords[guideIndex] ?? starter.chords[0];
  const usingOwnPreset = starter.presetId === weekndPresetId;

  return (
    <div
      className={cn(
        'xo-starter-card relative flex flex-col rounded-2xl border p-3 transition',
        active ? 'border-fuchsia-400/45 bg-[#210b22]/80 shadow-[0_0_30px_rgba(192,38,211,.16)]' : 'border-white/[0.07] bg-white/[0.028]',
      )}
    >
      <button
        type="button"
        onClick={() => selectWeekndStarter(starter.id)}
        className="flex w-full items-start justify-between gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400/70 rounded-lg"
      >
        <span className="flex min-w-0 items-start gap-2">
          <span
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${starter.color} 0%, ${starter.color2} 100%)` }}
          >
            {index + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold leading-tight text-paper">{starter.title}</span>
            <span className="mt-0.5 block truncate text-[11px] text-fuchsia-100/70">
              {starter.styleHint} · {starter.keyName} · {starter.bpm} BPM
            </span>
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold',
            active ? 'bg-fuchsia-400/20 text-fuchsia-200' : 'bg-white/[0.05] text-faint',
          )}
        >
          {active ? 'เลือกอยู่' : 'เลือก'}
        </span>
      </button>

      <div className="mt-2 flex flex-wrap gap-1">
        {starter.chords.map((chord, idx) => {
          const isCurrent = idx === guideIndex;
          return (
            <button
              key={`${chord}-${idx}`}
              type="button"
              onClick={() => {
                setPick(idx);
                if (active && xoJamming) stopXoJam();
              }}
              title={`ท่อน ${idx + 1}: ${chord} — กด ${chordKeyGuide(chord)}`}
              className={cn(
                'h-7 rounded-lg border px-2 font-mono text-[10.5px] font-semibold transition',
                isCurrent
                  ? 'border-transparent bg-gradient-to-r from-[#ff3b5c] to-[#b026ff] text-white shadow-[0_0_14px_rgba(225,29,72,.35)]'
                  : 'border-white/10 bg-black/25 text-fuchsia-100/70 hover:border-fuchsia-400/40 hover:text-white',
              )}
            >
              {chord}
            </button>
          );
        })}
      </div>

      <div className="mt-2 rounded-xl border border-white/[0.05] bg-black/25 px-2.5 py-2">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className="text-[10.5px] text-fuchsia-100/60">
            {jamIndex >= 0 ? `กำลังเล่นท่อน ${guideIndex + 1}` : `ท่อน ${guideIndex + 1}`} · กดพร้อมกัน
          </span>
          <span className="font-mono text-[11.5px] font-semibold tracking-[0.02em] text-amber-200">{chordKeyGuide(guideChord)}</span>
        </div>
        <p className="mt-1 text-[11px] leading-[1.55] text-fuchsia-50/70">
          <span className="text-fuchsia-300/80">ไลน์เบส:</span> {starter.bassGuide}
        </p>
        <p className="mt-1 text-[11px] leading-[1.55] text-fuchsia-50/60">💡 {starter.tip}</p>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        {active ? (
          <button
            type="button"
            onClick={() => {
              if (xoJamming) stopXoJam();
              else toggleXoJam();
            }}
            className={cn(
              'inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[12px] font-bold transition active:scale-[.98]',
              xoJamming
                ? 'border border-fuchsia-300/40 bg-fuchsia-400/15 text-fuchsia-100 hover:bg-fuchsia-400/25'
                : 'bg-gradient-to-r from-[#ff3b5c] to-[#b026ff] text-white shadow-[0_4px_18px_rgba(192,38,211,.35)] hover:brightness-110',
            )}
          >
            <Icon name={xoJamming ? 'stop' : 'play'} size={13} strokeWidth={2.3} />
            {xoJamming ? 'หยุดท่อนนี้ (Stop)' : 'เล่นท่อนนี้เลย (Play)'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => selectWeekndStarter(starter.id)}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-400/[0.08] px-3 text-[12px] font-semibold text-fuchsia-100 transition hover:bg-fuchsia-400/15"
          >
            <Icon name="play" size={12} strokeWidth={2.2} />
            โหลดท่อนนี้ + เสียงที่ตรงกัน
          </button>
        )}
        {active ? (
          <span className={cn('shrink-0 rounded-full px-2 py-1 font-mono text-[9px] font-semibold', usingOwnPreset ? 'bg-acid/15 text-acid' : 'bg-amber/15 text-amber')}>
            {usingOwnPreset ? 'เสียงตรงกับท่อนนี้' : 'ใช้เสียงที่คุณเลือก'}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function XoView() {
  const {
    weekndPreset,
    weekndPresetId,
    selectWeekndPreset,
    selectWeekndStarter,
    weekndStarterId,
    xoJamming,
    xoJamStep,
    toggleXoJam,
  } = useApp();
  const starter = getWeekndStarter(weekndStarterId) ?? WEEKND_STARTERS[0];
  const era = XO_ERAS.find((item) => item.id === weekndPreset.eraId) ?? XO_ERAS[0];
  const jamIndex = xoJamming ? xoJamStep % starter.chords.length : -1;
  const guideChord = starter.chords[jamIndex >= 0 ? jamIndex : 0] ?? starter.chords[0];
  const presetsWithIndex = WEEKND_PRESETS.map((preset, index) => ({ preset, index }));

  return (
    <div className="xo-vault flex h-full min-h-0 gap-3 p-3 sm:p-4 xl:gap-4" data-tour="xo-vault">
      {/* Left: hero + quick-play starters */}
      <section className="slim-scroll flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
        {/* Hero */}
        <div className="xo-hero relative flex-none overflow-hidden rounded-[28px] border p-5 xl:p-6">
          <span className="xo-watermark pointer-events-none absolute -right-2 -top-6 select-none font-display text-[190px] font-bold leading-none tracking-[-0.06em]">
            XO
          </span>
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="xo-eyebrow inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.04em]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ff3b5c] shadow-[0_0_10px_#ff3b5c]" />
                โหมดพิเศษ · XO / The Weeknd Sound Vault
              </span>
              <EraBadge eraId={weekndPreset.eraId} />
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-[560px]">
                <p className="text-[11.5px] font-semibold" style={{ color: presetAccent(weekndPreset) }}>
                  {weekndPreset.thaiLabel}
                </p>
                <h1 className="mt-1 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.03em] text-white xl:text-[36px]">
                  {weekndPreset.name}
                </h1>
                <p className="mt-2 text-[12.5px] leading-[1.7] text-fuchsia-50/75">{weekndPreset.description}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {weekndPreset.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-medium text-fuchsia-50/85">
                      {tag}
                    </span>
                  ))}
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-medium text-fuchsia-50/85">
                    อัลบั้ม {era.title}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row lg:flex-col lg:items-end">
                <button
                  type="button"
                  onClick={toggleXoJam}
                  data-hint="เริ่มเล่นลีดคอร์ดและไลน์เบสของท่อนที่เลือก ด้วยเสียง The Weeknd ที่คุณเลือกอยู่"
                  data-hint-pos="bottom"
                  className="start-button inline-flex h-13 min-h-[52px] items-center justify-center gap-2.5 rounded-full px-7 text-[15.5px] font-bold text-[#06210f] transition hover:brightness-105 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
                >
                  <Icon name={xoJamming ? 'stop' : 'play'} size={18} strokeWidth={2.4} />
                  {xoJamming ? 'หยุดเล่น (Stop)' : 'เริ่มเล่นเลย (Start)'}
                </button>
                <span className="text-center text-[11px] text-fuchsia-100/60 lg:text-right">
                  ท่อน: <span className="font-semibold text-fuchsia-50">{starter.title}</span> · {starter.bpm} BPM
                </span>
              </div>
            </div>

            {/* Live chord strip */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.07] bg-black/30 px-3 py-2.5 backdrop-blur-sm">
              <span className="shrink-0 font-mono text-[10px] font-semibold tracking-[0.04em] text-fuchsia-200/70">
                {xoJamming ? 'กำลังเล่น' : 'โน้ตให้เล่น'}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                {starter.chords.map((chord, idx) => (
                  <span
                    key={`${chord}-${idx}`}
                    className={cn(
                      'rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold transition-all',
                      idx === jamIndex
                        ? 'scale-110 bg-gradient-to-r from-[#ff3b5c] to-[#b026ff] text-white shadow-[0_0_16px_rgba(225,29,72,.5)]'
                        : 'bg-white/[0.06] text-fuchsia-100/65',
                    )}
                  >
                    {chord}
                  </span>
                ))}
              </div>
              <span className="shrink-0 rounded-lg bg-amber-300/15 px-2 py-1 font-mono text-[11px] font-semibold text-amber-200">
                กด: {chordKeyGuide(guideChord)}
              </span>
            </div>
          </div>
        </div>

        {/* Preset picker on tablets / phones (desktop shows the era column on the right) */}
        <div className="xo-panel flex flex-none flex-col gap-2 rounded-[22px] p-3 xl:hidden">
          <label htmlFor="xo-mobile-preset" className="xo-eyebrow text-[10px] font-semibold tracking-[0.06em]">
            เลือกเสียงตามอัลบั้มและเพลงดัง
          </label>
          <div className="relative">
            <select
              id="xo-mobile-preset"
              value={weekndPresetId}
              onChange={(event) => chooseXoPreset(event.target.value, selectWeekndPreset, selectWeekndStarter)}
              aria-label="เลือกเสียง The Weeknd"
              className="h-11 w-full appearance-none rounded-xl border border-fuchsia-400/30 bg-[#1b0a1e] pl-3 pr-9 text-[13px] font-semibold text-white outline-none focus:border-fuchsia-400/60"
            >
              {XO_ERAS.map((item) => (
                <optgroup key={item.id} label={`${item.title} — ${item.subtitle}`}>
                  {WEEKND_PRESETS.filter((p) => p.eraId === item.id).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fuchsia-200" />
          </div>
        </div>

        {/* Quick-play starters */}
        <div className="xo-panel flex flex-none flex-col rounded-[26px] p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="xo-eyebrow text-[10px] font-semibold tracking-[0.06em]">ท่อนเริ่มต้นเล่นตาม (Quick-Play Song Starters)</span>
              <h2 className="mt-0.5 font-display text-[19px] font-semibold tracking-[-0.015em] text-white">ลีดคอร์ด & ไลน์เบสให้เล่นตาม</h2>
            </div>
            <p className="text-[11.5px] text-fuchsia-100/60">
              แตะชื่อท่อนเพื่อโหลดเสียงและคีย์ให้อัตโนมัติ · แตะคอร์ดเพื่อดูว่าต้องกดคีย์ไหน
            </p>
          </div>
          <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
            {WEEKND_STARTERS.map((item, index) => (
              <StarterCard key={item.id} starter={item} index={index} />
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-fuchsia-100/45">
            * เสียงทั้งหมดเป็นการสร้างสรรค์ใหม่ในสไตล์ของแต่ละยุคด้วย Web Audio ไม่ได้ใช้ไฟล์เสียงจากเพลงจริง และลีดคอร์ด/ไลน์เบสเป็นแนวทางต้นฉบับสำหรับฝึกเล่น
          </p>
        </div>
      </section>

      {/* Right: era-based preset selector */}
      <aside className="hidden w-[368px] flex-none flex-col xl:flex 2xl:w-[398px]">
        <div className="xo-panel flex min-h-0 flex-1 flex-col rounded-[26px] p-3.5">
          <div className="flex items-center justify-between px-1">
            <span className="xo-eyebrow text-[10px] font-semibold tracking-[0.06em]">เลือกเสียงตามอัลบั้มและเพลงดัง</span>
            <span className="rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-fuchsia-100">
              {WEEKND_PRESETS.length} เสียง
            </span>
          </div>
          <h2 className="mt-0.5 px-1 font-display text-[20px] font-semibold tracking-[-0.015em] text-white">คลังเสียง The Weeknd</h2>

          <div className="slim-scroll -mx-1 mt-2.5 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 pb-1">
            {XO_ERAS.map((item) => {
              const rows = presetsWithIndex.filter((entry) => entry.preset.eraId === item.id);
              return (
                <div key={item.id}>
                  <div className="mb-1.5 flex items-center gap-2 px-1">
                    <span
                      className="h-7 w-1 shrink-0 rounded-full"
                      style={{ background: `linear-gradient(180deg, ${item.color}, ${item.color2})`, boxShadow: `0 0 12px ${item.color}88` }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-[13px] font-semibold leading-tight text-white">{item.title}</p>
                      <p className="truncate text-[10.5px] text-fuchsia-100/55">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {rows.map(({ preset, index }) => (
                      <PresetRow key={preset.id} preset={preset} index={index} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-start gap-2 rounded-2xl border border-fuchsia-400/20 bg-fuchsia-500/[0.07] px-3 py-2.5">
            <Icon name="sliders" size={14} className="mt-0.5 shrink-0 text-fuchsia-300" />
            <p className="text-[11px] leading-[1.6] text-fuchsia-50/75">
              <span className="font-semibold text-fuchsia-100">ปุ่มหมุน 8 ตัวด้านล่าง</span> ถูกจับคู่ใหม่อัตโนมัติ: อุ่นยุค 80s · สั่นเทปเก่า · ก้องอวกาศ · พุ่งของซิน · ประสานหนา · เบสกระแทก · เสียงแตก · ความดัง
            </p>
          </div>

        </div>
      </aside>
    </div>
  );
}

function presetAccent(preset: WeekndPreset): string {
  return preset.color;
}
