'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '@/lib/store';
import {
  AI_SOUND_SUGGESTIONS,
  ICONIC_PRESETS,
  MACRO_DEFS,
  PRESET_CATEGORIES,
} from '@/lib/presets';
import type { Preset } from '@/lib/types';
import { cn, sleep } from '@/lib/utils';
import { Icon } from '../icons';
import { AdvancedSection, Badge, PillButton, RotaryKnob } from '../ui';
import { SoundVisualizer } from './sound-visualizer';

function PresetTile({ preset, selected }: { preset: Preset; selected?: boolean }) {
  return (
    <span
      className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[13px] border"
      style={{
        borderColor: selected ? `${preset.color}80` : `${preset.color}3d`,
        background: `radial-gradient(26px 22px at 78% 15%, ${preset.color}40, transparent 72%), linear-gradient(155deg, #252c37 0%, #11151b 100%)`,
      }}
    >
      <span className="flex items-end gap-[3px]">
        {[11, 18, 8, 22, 14].map((height, index) => (
          <span
            key={index}
            className="w-[3px] rounded-full"
            style={{ height, backgroundColor: preset.color, opacity: 0.55 + index * 0.09 }}
          />
        ))}
      </span>
      {preset.custom ? (
        <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-electric text-ink-950">
          <Icon name="sparkles" size={8} strokeWidth={2.4} />
        </span>
      ) : null}
    </span>
  );
}

function MacrosPanel() {
  const { macros, setMacroValue, activeKnobIndex, preset } = useApp();
  return (
    <div data-tour="lab-macros" className="panel flex h-full w-full flex-col rounded-[26px] p-3.5">
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <span className="eyebrow" style={{ color: preset.color }}>
            ปุ่มปรับเสียงแบบง่าย
          </span>
          <p className="mt-1 text-[11.5px] leading-snug text-faint">
            ภาษาไทยล้วน 8 ปุ่ม ตรงกับปุ่มหมุนบน SMK-25 II ของคุณ
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line bg-white/[0.03] px-2 py-1 font-mono text-[8.5px] font-semibold uppercase tracking-[0.1em] text-faint">
          CC 30–37
        </span>
      </div>

      <div className="slim-scroll mt-2.5 grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto pr-0.5">
        {MACRO_DEFS.map((def, index) => {
          const value = macros[def.id];
          const active = activeKnobIndex === index;
          return (
            <div
              key={def.id}
              className={cn(
                'macro-card relative flex min-h-[100px] flex-col items-center justify-between overflow-hidden rounded-2xl border px-2 pb-1.5 pt-1.5',
                active ? 'bg-white/[0.05]' : 'border-white/[0.065] bg-white/[0.024]',
              )}
              style={
                active
                  ? {
                      borderColor: `${def.color}70`,
                      background: `linear-gradient(180deg, ${def.color}18 0%, rgba(255,255,255,.028) 100%)`,
                      boxShadow: `0 0 26px ${def.color}1c`,
                    }
                  : undefined
              }
            >
              <div className="flex w-full items-center justify-between gap-1.5 px-0.5">
                <span className="truncate text-[12px] font-semibold tracking-[-0.01em] text-paper">{def.label}</span>
                <span className="font-mono text-[10px] font-semibold tabular-nums" style={{ color: def.color }}>
                  {Math.round(value)}
                </span>
              </div>
              <RotaryKnob
                value={value}
                onChange={(next) => setMacroValue(def.id, next)}
                size={50}
                color={def.color}
                showTicks
                hint={`${def.label} — ${def.description} ลากขึ้น-ลง หมุนล้อเมาส์ หรือกดปุ่มลูกศรก็ได้`}
                ariaLabel={`${def.label} (ปุ่มปรับเสียง)`}
              />
              <p className="macro-desc line-clamp-2 text-center text-[9.5px] leading-[1.4] text-muted/80 xl:text-[10px]">{def.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SoundLabView() {
  const {
    presetId,
    preset,
    customPresets,
    selectPreset,
    applyAiSound,
    pressedKeys,
    macros,
    toast,
  } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ทั้งหมด');
  const [aiPrompt, setAiPrompt] = useState('');
  const [designing, setDesigning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const allPresets = useMemo(() => [...customPresets, ...ICONIC_PRESETS], [customPresets]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPresets.filter((item) => {
      const matchesCategory = category === 'ทั้งหมด' || item.category === category || item.tags.some((tag) => tag.toLowerCase() === category.toLowerCase());
      const matchesQuery =
        !q ||
        [item.name, item.inspiredBy, item.category, item.vibe, ...item.tags].some((field) => field.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [allPresets, category, query]);

  const handleDesign = async (override?: string) => {
    if (designing) return;
    const prompt = (override ?? aiPrompt).trim() || 'ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd';
    setDesigning(true);
    await sleep(1050);
    const designed = applyAiSound(prompt);
    setDesigning(false);
    setAiPrompt('');
    toast(`ออกแบบ “${designed.name}” แล้ว`, 'ปุ่มทั้ง 8 ถูกตั้งค่าไว้พร้อมแล้ว — กดคีย์ด้านล่างเพื่อฟังเสียงได้เลย', 'success');
  };

  const isPlaying = pressedKeys.length > 0;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3 sm:p-4 lg:flex-row xl:gap-4">
      {/* Preset library */}
      <aside className="hidden w-[276px] flex-none flex-col xl:flex 2xl:w-[312px]">
        <div className="panel flex min-h-0 flex-1 flex-col rounded-[26px] p-3.5">
          <div className="flex items-center justify-between px-1">
            <span className="eyebrow">คลังเสียงซิน</span>
            <span className="rounded-full border border-line bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] font-semibold text-faint">
              {allPresets.length} เสียง
            </span>
          </div>
          <h2 className="mt-1 px-1 font-display text-[19px] font-semibold tracking-[-0.02em] text-paper">เสียงเด็ด ๆ ที่เล่นง่าย</h2>

          <label className="relative mt-3 block">
            <span className="sr-only">ค้นหาเสียง</span>
            <Icon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ค้นหาเสียงหรืออารมณ์…"
              className="h-10 w-full rounded-xl border border-line bg-ink-900/70 pl-8 pr-3 text-[12.5px] text-paper placeholder:text-faint outline-none transition focus:border-electric/45 focus:ring-2 focus:ring-electric/15"
            />
          </label>

          <AdvancedSection
            className="mt-2.5"
            label="ตั้งค่าเพิ่มเติม (Advanced)"
            hint="ตัวกรองหมวดเสียงและหมายเหตุเกี่ยวกับเสียงแรงบันดาลใจ"
          >
            <div className="-mx-1 flex flex-wrap gap-1.5 px-1">
              {PRESET_CATEGORIES.map((item) => (
                <PillButton
                  key={item}
                  active={category === item}
                  accent={preset.color}
                  onClick={() => setCategory(item)}
                  className="!shrink-0 !py-1.5 !text-[11.5px]"
                >
                  {item}
                </PillButton>
              ))}
            </div>
            <p className="mt-2.5 flex items-start gap-2 text-[11px] leading-snug text-faint">
              <Icon name="info" size={13} className="mt-0.5 shrink-0 text-electric" />
              เสียงที่บอกว่าแรงบันดาลใจจากเพลงใด เป็นการสร้างสรรค์ใหม่ทั้งหมด ไม่ได้ตัดไฟล์เสียงจากเพลงจริง
            </p>
          </AdvancedSection>

          <div className="slim-scroll -mx-1 mt-2.5 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-1 pb-1">
            {filtered.map((item) => {
              const active = item.id === presetId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectPreset(item.id)}
                  aria-pressed={active}
                  className={cn(
                    'preset-card flex w-full items-start gap-2.5 rounded-2xl border px-2.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                    active ? 'bg-white/[0.06]' : 'border-transparent bg-white/[0.018]',
                  )}
                  style={
                    active
                      ? {
                          borderColor: `${item.color}55`,
                          background: `linear-gradient(100deg, ${item.color}17 0%, rgba(255,255,255,.035) 100%)`,
                          boxShadow: `inset 3px 0 0 ${item.color}`,
                        }
                      : undefined
                  }
                >
                  <PresetTile preset={item} selected={active} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold leading-tight tracking-[-0.01em] text-paper">{item.name}</span>
                      {active ? (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${item.color}22`, color: item.color }}>
                          <Icon name="check" size={10} strokeWidth={2.8} />
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-[11px] leading-[1.45] text-faint">{item.inspiredBy}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      {item.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-white/[0.07] bg-white/[0.03] px-1.5 py-[1px] text-[9px] font-medium text-muted/80"
                        >
                          {tag}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-[12px] text-faint">
                ไม่พบเสียงที่ตรงกับ “{query}”
                <button type="button" onClick={() => { setQuery(''); setCategory('ทั้งหมด'); }} className="mt-2 block w-full font-semibold text-electric hover:underline">
                  แสดงเสียงทั้งหมด
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </aside>

      {/* Center stage */}
      <section className="flex min-w-0 flex-1 flex-col gap-3">
        {/* Compact preset picker below xl */}
        <div className="flex items-center gap-2 xl:hidden">
          <div className="relative min-w-0 flex-1">
            <Icon name="lab" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <select
              value={presetId}
              onChange={(event) => selectPreset(event.target.value)}
              aria-label="เลือกเสียง"
              className="h-10 w-full appearance-none rounded-xl border border-line bg-ink-850 pl-8 pr-8 text-[12.5px] font-semibold text-paper outline-none focus:border-electric/45"
            >
              {[...customPresets, ...ICONIC_PRESETS].map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {item.category}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-faint" />
          </div>
          <span className="hidden shrink-0 rounded-xl border border-line bg-ink-850 px-3 py-2 font-mono text-[10px] font-semibold text-faint sm:inline">
            {allPresets.length} เสียง
          </span>
        </div>

        {/* Hero / visualizer */}
        <div className="panel relative flex min-h-[232px] flex-1 flex-col overflow-hidden rounded-[28px]">
          <div className="absolute inset-0">
            <SoundVisualizer color={preset.color} macros={macros} seed={preset.id} thinking={designing} />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0c1015] via-[#0c1015]/85 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0b0e13]/70 to-transparent" />

          <div className="relative z-10 flex h-full flex-1 flex-col justify-between gap-4 p-5 xl:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="eyebrow" style={{ color: preset.color }}>
                  เสียงที่เลือกอยู่
                </span>
                <span className="h-1 w-1 rounded-full bg-faint" />
                <span className="font-mono text-[10px] font-medium tracking-[0.04em] text-faint">
                  {preset.category} · {preset.custom ? 'เสียงใหม่จาก AI' : 'เสียงแรงบันดาลใจ'}
                </span>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.04em] text-muted backdrop-blur-md sm:inline-flex">
                <span className={cn('h-1.5 w-1.5 rounded-full', isPlaying ? 'animate-pulse bg-acid' : 'bg-faint')} />
                {isPlaying ? 'กำลังเล่นเสียง' : 'ซินธ์หลายเสียง · สด'}
              </span>
            </div>

            <div className="max-w-[78%]">
              <p className="max-w-md text-[11.5px] font-semibold leading-snug text-muted/90">{preset.inspiredBy}</p>
              <h1 className="mt-1.5 font-display text-[31px] font-bold leading-[1.05] tracking-[-0.03em] text-paper xl:text-[38px] 2xl:text-[42px]">
                {preset.name}
              </h1>
              <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-muted">{preset.vibe}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {preset.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                    style={{ borderColor: `${preset.color}33`, backgroundColor: `${preset.color}12`, color: preset.color }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 backdrop-blur-md">
                <span className="flex h-5 items-end gap-[2px]" aria-hidden="true">
                  {[9, 15, 7, 17, 11, 14].map((height, index) => (
                    <span
                      key={index}
                      className="w-[2.5px] rounded-full"
                      style={{
                        height: `${isPlaying ? height : height * 0.55}px`,
                        backgroundColor: preset.color,
                        animation: `eq-bounce ${0.65 + index * 0.08}s ease-in-out ${isPlaying ? 'infinite' : 'paused'}`,
                        transformOrigin: 'bottom',
                        opacity: 0.85,
                      }}
                    />
                  ))}
                </span>
                <span className="text-[11.5px] font-medium text-paper/90">
                  กดคีย์ด้านล่างเพื่อลองเสียง — หมุนปุ่มใดก็ได้เพื่อปรับเสียงสด ๆ
                </span>
              </div>
              {designing ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-electric/35 bg-electric/10 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.04em] text-electric">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-electric/25 border-t-electric" />
                  กำลังออกแบบเสียง…
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* AI Sound Designer */}
        <div className="panel relative overflow-hidden rounded-[24px] border-electric/20 p-4">
          <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-electric/10 blur-3xl" />
          <div className="relative flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric/15 text-electric">
                  <Icon name="sparkles" size={16} />
                </span>
                <div>
                  <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-paper">AI ออกแบบเสียง</h2>
                  <p className="text-[11.5px] text-faint">อธิบายเสียงที่คุณจินตนาการด้วยคำง่าย ๆ</p>
                </div>
              </div>
              <Badge color="#77E8FF" className="hidden sm:inline-flex">ในเครื่อง · ไม่ต้องใช้คีย์</Badge>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Icon name="wand" size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-electric/80" />
                <input
                  ref={inputRef}
                  value={aiPrompt}
                  onChange={(event) => setAiPrompt(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void handleDesign();
                  }}
                  placeholder="เช่น ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd…"
                  className="h-12 w-full rounded-xl border border-line bg-ink-900/80 pl-9 pr-3 text-[13px] text-paper placeholder:text-faint outline-none transition focus:border-electric/55 focus:ring-2 focus:ring-electric/15"
                />
              </div>
              <button
                type="button"
                disabled={designing}
                onClick={() => void handleDesign()}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-electric px-5 text-[13px] font-bold text-ink-950 shadow-[0_6px_24px_rgba(119,232,255,.2)] transition hover:brightness-105 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {designing ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-950/30 border-t-ink-950" />
                    กำลังออกแบบ…
                  </>
                ) : (
                  <>
                    <Icon name="wand" size={15} />
                    ออกแบบเสียง
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {AI_SOUND_SUGGESTIONS.map((hint) => (
                <button
                  key={hint}
                  type="button"
                  disabled={designing}
                  onClick={() => {
                    setAiPrompt(hint);
                    void handleDesign(hint);
                  }}
                  className="rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-[11px] font-medium leading-none text-muted transition hover:border-electric/35 hover:text-paper disabled:opacity-50"
                >
                  {hint}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Macros on tablets / phones */}
        <div className="lg:hidden">
          <MacrosPanel />
        </div>
      </section>

      {/* Macros on desktop */}
      <aside className="hidden w-[316px] flex-none lg:flex xl:w-[336px] 2xl:w-[360px]">
        <MacrosPanel />
      </aside>
    </div>
  );
}
