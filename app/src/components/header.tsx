'use client';

import React from 'react';
import { useApp } from '@/lib/store';
import type { TabId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icon, LogoMark, type IconName } from './icons';

const TABS: Array<{
  id: TabId;
  label: string;
  shortLabel: string;
  icon: IconName | null;
  hint: string;
  accent: string;
}> = [
  {
    id: 'learn',
    label: 'ฝึกเล่น',
    shortLabel: 'ฝึกเล่น',
    icon: 'learn',
    hint: 'ฝึกเล่น — กดตามคีย์ที่สว่างและฝึกเล่นเพลงทีละคอร์ด',
    accent: '#D6FF63',
  },
  {
    id: 'lab',
    label: 'คลังเสียงซิน',
    shortLabel: 'คลังเสียง',
    icon: 'lab',
    hint: 'คลังเสียงซิน — เลือกเสียงเด็ด ๆ แล้วปรับด้วยปุ่มง่าย ๆ 8 ปุ่ม',
    accent: '#77E8FF',
  },
  {
    id: 'studio',
    label: 'ทำเพลง',
    shortLabel: 'ทำเพลง',
    icon: 'studio',
    hint: 'ทำเพลง — แต่งเพลงจากคลิปสีสันแล้วส่งออกเป็นไฟล์เพลง',
    accent: '#FFC56B',
  },
  {
    id: 'xo',
    label: '🔥 โหมด The Weeknd',
    shortLabel: '🔥 The Weeknd',
    icon: null,
    hint: 'โหมดพิเศษ The Weeknd — คลังเสียงดังทุกยุค 8 แพด 8 ปุ่ม และโน้ตให้เล่นตาม',
    accent: '#FF3B5C',
  },
  {
    id: 'coach',
    label: 'ผู้ช่วย AI',
    shortLabel: 'ผู้ช่วย AI',
    icon: 'coach',
    hint: 'ผู้ช่วย AI — ถามเรื่องดนตรีให้จัดการให้ และเชื่อม AI ภายนอกผ่าน MCP',
    accent: '#B8A1FF',
  },
];

export function Header() {
  const { tab, setTab, midi, setMidiModalOpen, connectMidi, startTour, mcp } = useApp();

  const statusLabel =
    midi.status === 'connected'
      ? midi.deviceName ?? 'SMK-25 II'
      : midi.status === 'requesting'
        ? 'กำลังค้นหา MIDI…'
        : midi.status === 'unsupported'
          ? 'โหมดเดโม · ใช้เมาส์'
          : 'โหมดเดโม';
  const statusSub =
    midi.status === 'connected'
      ? 'เชื่อมต่อแล้ว · เล่นได้ทันที'
      : midi.status === 'requesting'
        ? 'กดอนุญาตในหน้าต่างเบราว์เซอร์'
        : midi.status === 'denied'
          ? 'ถูกบล็อก · คลิกเพื่อลองใหม่'
          : 'คลิกเพื่อเชื่อมต่อ';

  const handleMidiClick = () => {
    setMidiModalOpen(true);
    if (midi.status === 'demo' || midi.status === 'denied') void connectMidi();
  };

  return (
    <header className="relative z-30 flex h-[var(--header-h)] flex-none items-center justify-between gap-2 border-b border-white/[0.055] px-3 sm:gap-3 sm:px-5 xl:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setTab('learn')}
          data-hint="Keywave Studio — กลับหน้าฝึกเล่น"
          data-hint-pos="bottom"
          className="flex shrink-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
          aria-label="หน้าหลัก Keywave Studio"
        >
          <LogoMark size={32} />
          <span className="hidden flex-col leading-none lg:flex">
            <span className="font-display text-[19px] font-bold tracking-[-0.045em] text-paper">
              keywave<span className="text-acid">.</span>
            </span>
            <span className="mt-1 hidden font-mono text-[8px] font-medium uppercase tracking-[0.15em] text-faint 2xl:inline">
              สตูดิโอ SMK-25 II
            </span>
          </span>
        </button>
      </div>

      {/* Main navigation */}
      <nav
        data-tour="nav"
        aria-label="โหมดการทำงานหลัก"
        className="no-scrollbar flex min-w-0 shrink items-center gap-0.5 overflow-x-auto rounded-full border border-line bg-ink-850/85 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,.045),0_8px_24px_rgba(0,0,0,.28)] backdrop-blur-xl sm:gap-1"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          const isXo = item.id === 'xo';
          return (
            <button
              key={item.id}
              type="button"
              aria-label={isXo ? 'โหมด The Weeknd' : item.label}
              aria-current={active ? 'page' : undefined}
              data-hint={item.hint}
              data-hint-pos="bottom"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold tracking-[-0.01em] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-acid/70 sm:px-3.5',
                active
                  ? isXo
                    ? 'text-white'
                    : 'text-[#0e1209]'
                  : isXo
                    ? 'text-[#f0abfc] hover:bg-fuchsia-500/10 hover:text-white'
                    : 'text-muted hover:bg-white/[0.045] hover:text-paper',
              )}
              style={
                active
                  ? isXo
                    ? {
                        background: 'linear-gradient(135deg, #E11D48 0%, #B026FF 100%)',
                        boxShadow: '0 0 28px rgba(192,38,211,.45), inset 0 1px 0 rgba(255,255,255,.35)',
                      }
                    : {
                        backgroundColor: '#D6FF63',
                        boxShadow: '0 0 26px rgba(214,255,99,.24), inset 0 1px 0 rgba(255,255,255,.5)',
                      }
                  : undefined
              }
            >
              {item.icon ? <Icon name={item.icon} size={15} strokeWidth={active ? 2.2 : 1.8} /> : null}
              <span className="hidden md:inline">{item.label}</span>
              <span className="md:hidden">{item.shortLabel}</span>
              {item.id === 'coach' && mcp.status === 'connected' ? (
                <span
                  className={cn(
                    'absolute right-1 top-1 h-1.5 w-1.5 rounded-full sm:static sm:ml-0.5',
                    active ? 'bg-[#0e1209]' : 'bg-acid shadow-[0_0_8px_#D6FF63]',
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Status + help */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={handleMidiClick}
          data-hint="สถานะ MIDI — คลิกเพื่อเชื่อมต่อ SMK-25 II เปลี่ยนอุปกรณ์ หรือดูแผนผังปุ่มบนคีย์บอร์ด"
          data-hint-pos="bottom"
          aria-label={`สถานะ MIDI: ${statusLabel}`}
          className={cn(
            'group flex items-center gap-2.5 rounded-full border p-1 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-acid/70 sm:py-1.5 sm:pl-2.5 sm:pr-3',
            midi.status === 'connected'
              ? 'border-acid/30 bg-acid/[0.075] hover:bg-acid/[0.11]'
              : 'border-line bg-ink-850/80 hover:border-line-strong hover:bg-ink-800',
          )}
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-ink-950/60 sm:h-7 sm:w-7">
            <Icon
              name={midi.status === 'connected' ? 'plug' : 'keyboard'}
              size={14}
              className={midi.status === 'connected' ? 'text-acid' : 'text-amber'}
            />
            <span
              className={cn(
                'absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-ink-900',
                midi.status === 'connected' ? 'bg-acid shadow-[0_0_8px_#D6FF63]' : midi.status === 'requesting' ? 'animate-pulse bg-electric' : 'bg-amber',
              )}
            />
          </span>
          <span className="hidden min-w-0 flex-col leading-tight md:flex">
            <span className="max-w-[150px] truncate text-[12px] font-semibold tracking-[-0.01em] text-paper">{statusLabel}</span>
            <span className="max-w-[150px] truncate font-mono text-[8.5px] tracking-[0.04em] text-faint">{statusSub}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={startTour}
          data-hint="ทัวร์แนะนำ — พาชมทุกห้องแบบ 60 วินาที เปิดดูซ้ำได้ทุกเมื่อ"
          data-hint-pos="bottom"
          aria-label="เริ่มทัวร์แนะนำการใช้งาน"
          className="hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-ink-850/80 text-muted transition hover:border-line-strong hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70 sm:flex"
        >
          <Icon name="help" size={17} />
        </button>
      </div>
    </header>
  );
}
