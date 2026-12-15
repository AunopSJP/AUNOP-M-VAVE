'use client';

import React from 'react';
import { useApp } from '@/lib/store';
import { GROOVES, getGroove } from '@/lib/grooves';
import { KEY_OPTIONS } from '@/lib/music';
import { TRACK_META } from '@/lib/project';
import type { Clip, Track, TrackKind } from '@/lib/types';
import { clamp, cn } from '@/lib/utils';
import { Icon, type IconName } from '../icons';
import { AdvancedSection } from '../ui';

const CLIP_WAVE = [5, 11, 7, 14, 9, 16, 6, 12, 8, 15, 10, 6, 13, 8, 11, 7, 14, 9];

function TrackIcon({ track }: { track: Track }) {
  const icon = (track.icon || TRACK_META[track.kind as TrackKind]?.icon || 'chords') as IconName;
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px]"
      style={{ backgroundColor: `${track.color}1e`, color: track.color, boxShadow: `inset 0 0 0 1px ${track.color}2e` }}
    >
      <Icon name={icon} size={14} strokeWidth={1.9} />
    </span>
  );
}

function HelperChip({
  active,
  onClick,
  icon,
  label,
  accent,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: IconName;
  label: string;
  accent: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      data-hint={hint}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-semibold tracking-[-0.01em] transition-all outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
        active ? 'text-paper' : 'border-line bg-ink-800/60 text-muted hover:border-line-strong hover:text-paper',
      )}
      style={
        active
          ? { borderColor: `${accent}55`, backgroundColor: `${accent}14`, boxShadow: `inset 0 0 0 1px ${accent}12` }
          : undefined
      }
    >
      <Icon name={icon} size={12} style={{ color: active ? accent : undefined }} />
      <span>{label}</span>
      <span
        className="relative ml-0.5 inline-flex h-[14px] w-[25px] items-center rounded-full transition-colors"
        style={{ backgroundColor: active ? accent : 'rgba(255,255,255,.13)' }}
        aria-hidden="true"
      >
        <span
          className={cn(
            'absolute top-[2px] h-[10px] w-[10px] rounded-full transition-all',
            active ? 'left-[12px] bg-ink-950' : 'left-[2px] bg-muted',
          )}
        />
      </span>
    </button>
  );
}

function ExportButton({
  label,
  hint,
  onClick,
  loading,
  disabled,
  accent = '#D6FF63',
}: {
  label: string;
  hint: string;
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
  accent?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-hint={hint}
      className="inline-flex h-10 min-w-[62px] items-center justify-center gap-1.5 rounded-xl border border-line bg-ink-800/80 px-3 text-[11.5px] font-bold tracking-[0.02em] text-paper transition hover:border-line-strong hover:bg-ink-750 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
      style={loading ? { borderColor: `${accent}66`, color: accent, backgroundColor: `${accent}10` } : undefined}
    >
      {loading ? (
        <span className="h-3 w-3 animate-spin rounded-full border-2 border-current/25 border-t-current" />
      ) : (
        <Icon name="download" size={13} />
      )}
      {loading ? '…' : label}
    </button>
  );
}

function EditTitle({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label="ชื่อเพลง"
      maxLength={60}
      spellCheck={false}
      data-hint="ชื่อเพลง — คลิกเพื่อเปลี่ยนชื่อ จะถูกใช้เป็นชื่อไฟล์ตอนส่งออกด้วย"
      className="w-[188px] truncate rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 font-display text-[19px] font-semibold tracking-[-0.02em] text-paper outline-none transition hover:border-line hover:bg-white/[0.025] focus:border-acid/40 focus:bg-ink-900/70 focus:ring-2 focus:ring-acid/15 xl:w-[218px] 2xl:w-[244px]"
    />
  );
}

export function StudioView() {
  const {
    project,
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
    setAutoQuantize,
    oneFingerChord,
    setOneFingerChord,
    selectedTrackId,
    setSelectedTrackId,
    toggleRecord,
    exportStudio,
    addTrack,
    removeTrack,
  } = useApp();

  const totalBars = project.bars;
  const beatInBar = Math.min(3, Math.floor((studioPlayhead % 1) * 4));
  const currentBar = Math.min(totalBars, studioBar + 1);
  const playheadPct = clamp((studioPlayhead / totalBars) * 100, 0, 100);
  const anyExporting = exporting !== null;
  const activeGroove = getGroove(project.grooveId);
  const optionalAvailable = project.tracks.length < 8;
  const hasFx = project.tracks.some((track) => track.kind === 'fx');
  const hasVox = project.tracks.some((track) => track.kind === 'vox');
  const selectedTrack = project.tracks.find((track) => track.id === selectedTrackId) ?? project.tracks[0];

  const handleClipClick = (event: React.MouseEvent<HTMLButtonElement>, trackId: string, clip: Clip) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 0.999);
    const offset = Math.floor(ratio * clip.lengthBars);
    toggleCell(trackId, clip.startBar + offset);
  };

  const trackSubLabel = (track: Track, meta: (typeof TRACK_META)[TrackKind] | undefined): string => {
    if (track.clips.length === 0) return 'ว่าง · คลิกช่องเพื่อเพิ่ม';
    if (track.clips.some((clip) => clip.takeNotes || clip.takeDrums)) return 'มีท่อนที่คุณอัดไว้';
    if (track.kind === 'drums') return activeGroove.name;
    switch (track.kind) {
      case 'chords':
        return 'คอร์ดซินธ์';
      case 'pad':
        return 'แพดอุ่น ๆ';
      case 'lead':
        return 'ลีดซินธ์';
      case 'pluck':
        return 'พลัคอาร์ป';
      case 'bass':
        return 'ซินธ์เบส';
      default:
        return meta?.name ?? 'เลเยอร์';
    }
  };

  const clipVariation = (clip: Clip): string => {
    const isTake = Boolean(clip.takeNotes?.length || clip.takeDrums?.length);
    if (isTake) return 'ท่อนของคุณ';
    if (clip.variant === 'b') return 'แบบ B';
    if (clip.kind === 'drums') return 'แพตเทิร์น';
    if (clip.kind === 'pad' || clip.kind === 'chords') return 'เสียงยาว';
    if (clip.kind === 'pluck') return 'อาร์เพจจิโอ';
    if (clip.kind === 'bass') return 'ไลน์เบส';
    return 'ทำนอง';
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5 p-3 sm:p-4">
      {/* Toolbar */}
      <div className="panel flex flex-none flex-col gap-2.5 rounded-[24px] px-3.5 py-3 2xl:px-4">
        {/* Row 1: project, transport, export */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-amber/15 text-amber">
              <Icon name="studio" size={18} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="eyebrow">ห้องทำเพลง</span>
                <span className="h-1 w-1 rounded-full bg-faint" />
                <span className="font-mono text-[9px] tracking-[0.04em] text-faint">สเก็ตช์สด</span>
              </div>
              <EditTitle value={project.title} onChange={setProjectTitle} />
            </div>
          </div>

          {/* Transport */}
          <div className="mx-auto flex items-center gap-1.5 rounded-full border border-line bg-ink-950/60 p-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,.35)]">
            <button
              type="button"
              onClick={toggleStudioPlay}
              data-hint={studioPlaying ? 'หยุดชั่วคราว — หยุดตรงจังหวะเดิม กดเล่นต่อเพื่อไปต่อ' : 'เล่น — ฟังเพลงของคุณวนพร้อมกลอง เบส และซินธ์จริง'}
              aria-label={studioPlaying ? 'หยุดชั่วคราว' : 'เล่น'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-acid text-[#0d1109] shadow-[0_0_20px_rgba(214,255,99,.25)] transition hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
            >
              <Icon name={studioPlaying ? 'pause' : 'play'} size={16} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={stopStudio}
              data-hint="หยุด — ปิดเสียงทั้งหมดและกลับไปเริ่มที่ห้องแรก"
              aria-label="หยุดและกลับไปเริ่มต้น"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-white/[0.06] hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
            >
              <Icon name="stop" size={13} />
            </button>
            <span className="mx-0.5 h-5 w-px bg-white/10" />
            <button
              type="button"
              onClick={toggleRecord}
              data-hint={recording ? 'หยุดอัดเสียง — ท่อนที่เล่นจะถูกจัดเข้าจังหวะและวางลงในแทร็กที่เลือก' : 'อัดเสียง — กดแล้วเล่นคีย์หรือตีแพดคลอไปกับลูป ระบบจะจัดจังหวะให้อัตโนมัติ'}
              aria-pressed={recording}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/70',
                recording ? 'bg-coral text-ink-950 shadow-[0_0_20px_rgba(255,125,107,.4)]' : 'text-muted hover:bg-white/[0.06] hover:text-paper',
              )}
            >
              <span className={cn('h-2 w-2 rounded-full', recording ? 'animate-pulse bg-ink-950' : 'bg-coral')} />
              {recording ? 'กำลังอัด' : 'อัดเสียง'}
            </button>
            <span className="mx-1 hidden flex-col items-end leading-none sm:flex">
              <span className="font-mono text-[10px] font-semibold tabular-nums text-paper">
                {String(currentBar).padStart(2, '0')}.{beatInBar + 1}
              </span>
              <span className="mt-0.5 text-[8px] text-faint">ห้อง·จังหวะ</span>
            </span>
          </div>

          {/* Export */}
          <div className="flex items-center gap-1.5" data-tour="studio-export">
            <span className="hidden items-center gap-1 pr-1 font-mono text-[9.5px] font-semibold tracking-[0.04em] text-faint 2xl:flex">
              <Icon name="download" size={12} /> ส่งออก
            </span>
            <ExportButton
              label="WAV"
              hint="ส่งออก WAV — ไฟล์เสียงคุณภาพเต็มของเพลงทั้ง 16 ห้อง เรนเดอร์ในเบราว์เซอร์ทันที"
              onClick={() => void exportStudio('wav')}
              loading={exporting === 'wav'}
              disabled={anyExporting}
              accent="#D6FF63"
            />
            <ExportButton
              label="MP3"
              hint="ส่งออก MP3 — ไฟล์ขนาดเล็ก 192 kbps ส่งต่อให้เพื่อนได้ง่าย ๆ"
              onClick={() => void exportStudio('mp3')}
              loading={exporting === 'mp3'}
              disabled={anyExporting}
              accent="#77E8FF"
            />
            <ExportButton
              label="MIDI"
              hint="ส่งออก MIDI — ทุกคลิปเป็นไฟล์ MIDI มาตรฐาน เปิดต่อในแอปดนตรีอื่นได้เลย"
              onClick={() => void exportStudio('midi')}
              loading={exporting === 'midi'}
              disabled={anyExporting}
              accent="#B8A1FF"
            />
          </div>
        </div>

        {/* Advanced drawer: tempo, key, loop, helpers, grooves, extra layers */}
        <AdvancedSection hint="ปรับความเร็ว คีย์ จังหวะกลอง ตัวช่วยอัจฉริยะ และเพิ่มแทร็กเสริม">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
            {/* Tempo */}
            <div className="flex h-10 items-center rounded-xl border border-line bg-ink-900/60 pl-1.5 pr-1" data-hint="ความเร็วเพลง — จำนวนจังหวะต่อนาที (BPM) กด − หรือ + เพื่อปรับทีละหนึ่ง">
              <button
                type="button"
                onClick={() => setProjectBpm(project.bpm - 1)}
                aria-label="ลดความเร็วเพลง"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.06] hover:text-paper"
              >
                <Icon name="minus" size={12} strokeWidth={2.2} />
              </button>
              <span className="flex min-w-[54px] flex-col items-center leading-none">
                <span className="font-mono text-[13px] font-semibold tabular-nums text-paper">{project.bpm}</span>
                <span className="mt-0.5 font-mono text-[8px] tracking-[0.08em] text-faint">BPM</span>
              </span>
              <button
                type="button"
                onClick={() => setProjectBpm(project.bpm + 1)}
                aria-label="เพิ่มความเร็วเพลง"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-white/[0.06] hover:text-paper"
              >
                <Icon name="plus" size={12} strokeWidth={2.2} />
              </button>
            </div>

            {/* Key */}
            <label
              className="relative flex h-10 items-center rounded-xl border border-line bg-ink-900/60"
              data-hint="คีย์เพลง — ล็อกคีย์ โหมดกดนิ้วเดียวเป็นคอร์ด และท่อนที่สร้างอัตโนมัติจะใช้คีย์นี้"
            >
              <span className="sr-only">คีย์เพลง</span>
              <Icon name="lock" size={12} className="pointer-events-none ml-2.5 text-faint" />
              <select
                value={project.keyName}
                onChange={(event) => setProjectKey(event.target.value)}
                className="h-full appearance-none bg-transparent py-0 pl-2 pr-7 text-[12px] font-semibold text-paper outline-none"
              >
                {KEY_OPTIONS.map((option) => (
                  <option key={option.name} value={option.name}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icon name="chevronDown" size={12} className="pointer-events-none absolute right-2.5 text-faint" />
            </label>

            <HelperChip
              active={studioLoop}
              onClick={toggleStudioLoop}
              icon="repeat"
              label="วนซ้ำ 16 ห้อง"
              accent="#B8A1FF"
              hint="วนซ้ำ — เล่นเพลง 16 ห้องวนไปเรื่อย ๆ เพื่อเพิ่มไอเดียซ้อนทับได้"
            />

            <span className="hidden h-6 w-px bg-white/10 md:block" />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="eyebrow mr-0.5 hidden sm:inline">ตัวช่วยอัจฉริยะ</span>
              <HelperChip
                active={project.scaleLock}
                onClick={() => setScaleLock(!project.scaleLock)}
                icon="lock"
                label="ล็อกคีย์"
                accent="#D6FF63"
                hint="ล็อกคีย์ — ประคองทุกโน้ตที่คุณเล่นให้อยู่ในคีย์ของเพลง จะได้ไม่มีเสียงหลุดคีย์"
              />
              <HelperChip
                active={oneFingerChord}
                onClick={() => setOneFingerChord(!oneFingerChord)}
                icon="chords"
                label="คอร์ดนิ้วเดียว"
                accent="#77E8FF"
                hint="คอร์ดนิ้วเดียว — กดคีย์เดียวก็ได้คอร์ดเต็ม ๆ ตามสเกลของเพลง (เปิด/ปิดได้เหนือคีย์บอร์ดด้านล่างเหมือนกัน)"
              />
              <HelperChip
                active={project.autoQuantize}
                onClick={() => setAutoQuantize(!project.autoQuantize)}
                icon="grid"
                label="จัดจังหวะอัตโนมัติ"
                accent="#FFC56B"
                hint="จัดจังหวะอัตโนมัติ — โน้ตที่คลาดเคลื่อนเล็กน้อยจะถูกจัดเข้าตาราง 1/16 ให้เรียบร้อยตอนอัดเสียง โดยยังคงความเป็นธรรมชาติ"
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="eyebrow mr-0.5 hidden sm:inline">จังหวะกลอง</span>
              {GROOVES.map((groove) => {
                const active = groove.id === project.grooveId;
                return (
                  <button
                    key={groove.id}
                    type="button"
                    onClick={() => setGroove(groove.id)}
                    data-hint={`จังหวะ${groove.name} — ${groove.blurb} คลิกเดียวเปลี่ยนทุกคลิปกลองให้เข้ากัน`}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[11.5px] font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                      active
                        ? 'border-transparent bg-paper text-ink-950'
                        : 'border-line bg-ink-800/60 text-muted hover:border-line-strong hover:text-paper',
                    )}
                    style={active ? { backgroundColor: groove.accent, color: '#0d110c' } : undefined}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? '#0d110c' : groove.accent }} />
                    {groove.name}
                  </button>
                );
              })}
            </div>

            {optionalAvailable ? (
              <div className="ml-auto flex items-center gap-1.5">
                {!hasFx ? (
                  <button
                    type="button"
                    onClick={() => addTrack('fx')}
                    data-hint="เพิ่มแทร็กเอฟเฟกต์ — เสียงแครชและเสียงทอมที่คอยเน้นจังหวะเข้าท่อนใหม่"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-line-strong px-3 text-[11px] font-semibold text-muted transition hover:border-rose/50 hover:text-rose"
                  >
                    <Icon name="plus" size={11} /> เอฟเฟกต์
                  </button>
                ) : null}
                {!hasVox ? (
                  <button
                    type="button"
                    onClick={() => addTrack('vox')}
                    data-hint="เพิ่มชั้นเสียงร้อง — ทำนองลอย ๆ นุ่ม ๆ ที่ลอยอยู่เหนือคอร์ด"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-line-strong px-3 text-[11px] font-semibold text-muted transition hover:border-paper/40 hover:text-paper"
                  >
                    <Icon name="plus" size={11} /> เสียงร้อง
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </AdvancedSection>
      </div>

      {/* Arrangement */}
      <div
        data-tour="studio-grid"
        className="panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-[26px]"
      >
        <div className="slim-scroll min-h-0 flex-1 overflow-auto">
          <div className="flex min-h-full min-w-[860px] flex-col lg:min-w-0">
            {/* Ruler */}
            <div className="sticky top-0 z-20 flex h-[30px] flex-none items-stretch border-b border-line bg-[#0c0f13]">
              <div className="flex w-[174px] flex-none items-center justify-between border-r border-line px-3.5 xl:w-[196px] 2xl:w-[216px]">
                <span className="eyebrow">แทร็ก</span>
                <span className="font-mono text-[8.5px] text-faint">{project.tracks.length}/8</span>
              </div>
              <div className="relative flex min-w-0 flex-1">
                {Array.from({ length: totalBars }, (_, bar) => (
                  <span
                    key={bar}
                    className={cn(
                      'relative flex flex-1 items-center justify-center border-r border-white/[0.035] font-mono text-[8.5px] font-medium last:border-r-0',
                      (bar + 1) % 4 === 0 && 'border-r-white/[0.09]',
                      studioPlaying && bar === studioBar ? 'font-bold text-acid' : bar % 4 === 0 ? 'text-muted/80' : 'text-faint/65',
                    )}
                  >
                    {bar + 1}
                  </span>
                ))}
                {studioPlaying || studioPlayhead > 0.02 ? (
                  <span
                    className="pointer-events-none absolute bottom-0 top-0 z-10 w-px bg-acid shadow-[0_0_10px_#D6FF63]"
                    style={{ left: `${playheadPct}%` }}
                  >
                    <span className="absolute -left-[4px] top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 rounded-[2px] bg-acid" />
                  </span>
                ) : null}
              </div>
            </div>

            {/* Tracks */}
            <div className="flex-1">
              {project.tracks.map((track) => {
                const selected = selectedTrack?.id === track.id;
                const isOptional = track.kind === 'fx' || track.kind === 'vox';
                const meta = TRACK_META[track.kind];
                return (
                  <div
                    key={track.id}
                    className={cn(
                      'group track-row flex h-[58px] flex-none items-stretch border-b border-white/[0.045] transition-colors',
                      track.muted && 'opacity-55',
                    )}
                    style={
                      selected
                        ? { background: `linear-gradient(90deg, ${track.color}0e 0%, rgba(255,255,255,.012) 45%, transparent 100%)` }
                        : undefined
                    }
                  >
                    {/* Track header */}
                    <div
                      className="relative flex w-[174px] flex-none items-center gap-2 border-r border-line py-1 pl-3 pr-2 xl:w-[196px] 2xl:w-[216px]"
                      style={selected ? { boxShadow: `inset 3px 0 0 ${track.color}` } : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedTrackId(track.id)}
                        data-hint={`${track.name} — ${meta?.description ?? 'เลือกแทร็กนี้'} คลิกเพื่อให้เป็นแทร็กที่คีย์ของคุณจะอัดลงไป`}
                        data-hint-pos="right"
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
                      >
                        <TrackIcon track={track} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-semibold tracking-[-0.01em] text-paper">{track.name}</span>
                            {selected ? (
                              <span
                                className="rounded-full px-1.5 py-[1px] font-mono text-[7.5px] font-bold tracking-[0.04em]"
                                style={{ backgroundColor: `${track.color}22`, color: track.color }}
                              >
                                {track.kind === 'drums' ? 'แพด' : 'คีย์'}
                              </span>
                            ) : null}
                          </span>
                          <span className="track-sub mt-0.5 block truncate text-[9px] text-faint">
                            {trackSubLabel(track, meta)}
                          </span>
                        </span>
                      </button>

                      {isOptional ? (
                        <button
                          type="button"
                          onClick={() => removeTrack(track.id)}
                          aria-label={`ลบแทร็ก ${track.name}`}
                          data-hint={`ลบแทร็ก ${track.name}`}
                          data-hint-pos="right"
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-faint opacity-0 transition hover:bg-white/[0.07] hover:text-coral group-hover:opacity-100"
                        >
                          <Icon name="x" size={10} />
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => toggleMute(track.id)}
                        aria-label={track.muted ? `เปิดเสียงแทร็ก ${track.name}` : `ปิดเสียงแทร็ก ${track.name}`}
                        aria-pressed={track.muted}
                        data-hint={track.muted ? `เปิดเสียงแทร็ก ${track.name}` : `ปิดเสียงแทร็ก ${track.name} — ปิดเสียงแทร็กนี้ชั่วคราวโดยไม่ลบคลิป`}
                        data-hint-pos="right"
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono text-[9px] font-bold transition outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
                          track.muted
                            ? 'border-coral/50 bg-coral/15 text-coral'
                            : 'border-line bg-ink-800/60 text-faint hover:border-line-strong hover:text-paper',
                        )}
                      >
                        M
                      </button>
                    </div>

                    {/* Lane */}
                    <div className="relative min-w-0 flex-1">
                      <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(0, 1fr))` }}>
                        {Array.from({ length: totalBars }, (_, bar) => {
                          const groupEven = Math.floor(bar / 4) % 2 === 0;
                          return (
                            <button
                              key={bar}
                              type="button"
                              onClick={() => toggleCell(track.id, bar)}
                              title={`${track.name} · ห้อง ${bar + 1} — คลิกเพื่อเพิ่มคลิป`}
                              aria-label={`เพิ่มคลิปแทร็ก ${track.name} ที่ห้อง ${bar + 1}`}
                              className={cn(
                                'cell-empty relative h-full border-r border-white/[0.035] outline-none transition focus-visible:bg-white/[0.05]',
                                (bar + 1) % 4 === 0 && 'border-r-white/[0.1]',
                                groupEven ? 'bg-white/[0.011]' : 'bg-transparent',
                              )}
                            />
                          );
                        })}
                      </div>

                      {track.clips.map((clip) => {
                        const left = (clip.startBar / totalBars) * 100;
                        const width = (clip.lengthBars / totalBars) * 100;
                        const isTake = Boolean(clip.takeNotes?.length || clip.takeDrums?.length);
                        const clipColor = track.color;
                        return (
                          <button
                            key={clip.id}
                            type="button"
                            onClick={(event) => handleClipClick(event, track.id, clip)}
                            title={`${clip.label} · ห้อง ${clip.startBar + 1}–${clip.startBar + clip.lengthBars} — คลิกเพื่อลบห้องนั้น`}
                            aria-label={`คลิป ${clip.label} บนแทร็ก ${track.name} ห้อง ${clip.startBar + 1} ถึง ${clip.startBar + clip.lengthBars} คลิกเพื่อลบหนึ่งห้อง`}
                            className="clip-block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                            style={{
                              left: `calc(${left}% + 2px)`,
                              width: `calc(${width}% - 4px)`,
                              background: `linear-gradient(140deg, ${clipColor} 0%, ${clipColor}dd 58%, ${clipColor}bb 100%)`,
                              color: '#0c1110',
                              boxShadow: selected
                                ? `inset 0 1px 0 rgba(255,255,255,.3), 0 0 0 1px rgba(255,255,255,.18), 0 4px 14px ${clipColor}38`
                                : `inset 0 1px 0 rgba(255,255,255,.24), 0 2px 7px rgba(0,0,0,.28)`,
                            }}
                          >
                            <span className="pointer-events-none relative flex h-full flex-col justify-between px-2 py-1.5">
                              <span className="flex items-center gap-1.5">
                                {isTake ? (
                                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#0c1110]/20">
                                    <Icon name="record" size={7} strokeWidth={2.4} />
                                  </span>
                                ) : null}
                                <span className="truncate text-[10.5px] font-bold leading-none tracking-[-0.015em] text-[#0b100d]">{clip.label}</span>
                              </span>
                              <span className="flex items-end justify-between gap-2">
                                <span className="truncate text-[8.5px] font-semibold text-[#0b100d]/65">
                                  {clipVariation(clip)}
                                  {clip.lengthBars > 1 ? ` · ${clip.lengthBars} ห้อง` : ''}
                                </span>
                                <span className="pointer-events-none hidden h-4 w-[42%] shrink-0 items-end justify-end gap-[2px] opacity-30 sm:flex">
                                  {CLIP_WAVE.slice(0, clip.lengthBars > 2 ? 16 : 10).map((height, index) => (
                                    <span
                                      key={index}
                                      className="min-w-[2px] flex-1 rounded-full bg-[#0b100d]"
                                      style={{ height: `${height + ((index * 7 + clip.startBar * 3) % 5)}px` }}
                                    />
                                  ))}
                                </span>
                              </span>
                            </span>
                          </button>
                        );
                      })}

                      {studioPlaying || studioPlayhead > 0.02 ? (
                        <span
                          className="pointer-events-none absolute bottom-0 top-0 z-20 w-px bg-acid shadow-[0_0_12px_#D6FF63]"
                          style={{ left: `${playheadPct}%` }}
                        >
                          <span className="absolute inset-y-0 -left-[2px] w-[5px] bg-acid/15" />
                        </span>
                      ) : null}

                      {track.clips.length === 0 ? (
                        <span className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center text-[10px] text-faint/60">
                          คลิกช่องว่างเพื่อเพิ่ม{track.kind === 'fx' ? 'เสียงประกาย' : 'ชั้นเสียงร้อง'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer hint */}
        <div className="flex h-[32px] flex-none items-center justify-between gap-3 border-t border-line bg-ink-950/35 px-3.5">
          <p className="truncate text-[11px] leading-none text-faint">
            <span className="text-muted">คลิกช่องว่าง</span> เพื่อเพิ่มคลิป · <span className="text-muted">คลิกคลิปสี</span> เพื่อลบห้องนั้น ·{' '}
            <span className="text-muted">คลิกชื่อแทร็ก</span> เพื่อเลือกว่าจะอัดคีย์ลงแทร็กไหน
          </p>
          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-[9.5px] font-semibold tracking-[0.02em] text-faint md:inline-flex">
            <span className={cn('h-1.5 w-1.5 rounded-full', recording ? 'animate-pulse bg-coral' : studioPlaying ? 'bg-acid' : 'bg-faint')} />
            {recording ? 'กำลังอัด · ' : studioPlaying ? 'กำลังเล่น · ' : 'หยุดอยู่ · '}
            {activeGroove.name}
          </span>
        </div>
      </div>
    </div>
  );
}
