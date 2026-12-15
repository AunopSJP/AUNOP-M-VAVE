'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/lib/store';
import { identifyChord, noteName } from '@/lib/music';
import type { CoachMessage, TabId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from '../icons';
import { AdvancedSection } from '../ui';
import { McpHub } from './mcp-hub';

const TAB_LABELS: Record<TabId, string> = {
  learn: 'ไปหน้าฝึกเล่น',
  lab: 'ไปคลังเสียงซิน',
  studio: 'ไปทำเพลง',
  xo: 'ไปโหมด The Weeknd',
  coach: 'อยู่หน้านี้',
};

const QUICK_ASKS: Array<{ prompt: string; icon: IconName; label: string }> = [
  { prompt: 'ทำไมเพลงนี้ฟังดูเศร้า?', icon: 'ear', label: 'ทำไมเพลงนี้ฟังดูเศร้า?' },
  { prompt: 'ขอไลน์เบสหน่อย', icon: 'bass', label: 'ขอไลน์เบสหน่อย' },
  { prompt: 'ทำให้เสียงวินเทจขึ้น', icon: 'cassette', label: 'ทำให้เสียงวินเทจขึ้น' },
  { prompt: 'ตอนนี้ฉันกำลังเล่นอะไร?', icon: 'lead', label: 'ตอนนี้ฉันกำลังเล่นอะไร?' },
  { prompt: 'ทำแพดซินธ์ฝัน ๆ แบบ The Weeknd', icon: 'sparkles', label: 'ออกแบบแพดฝัน ๆ' },
  { prompt: 'เปิดโหมด The Weeknd เล่นสไตล์ Blinding Lights', icon: 'flame', label: 'เปิดเสียง The Weeknd' },
];

const COMPOSER_SUGGESTIONS = [
  'ทำไมเพลงนี้ฟังดูเศร้า?',
  'ขอไลน์เบสหน่อย',
  'ทำให้เสียงวินเทจขึ้น',
  'ลองจังหวะโลไฟล์',
];

function MessageBubble({
  message,
  thinking,
  onChip,
  onOpenTab,
}: {
  message: CoachMessage;
  thinking: boolean;
  onChip: (chip: string) => void;
  onOpenTab: (tab: TabId) => void;
}) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end animate-fade-up">
        <div className="chat-bubble-user max-w-[82%] rounded-2xl rounded-tr-md px-3.5 py-2.5 text-[12.5px] font-semibold leading-relaxed">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 animate-fade-up">
      <span className="coach-orb mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-ink-950">
        N
      </span>
      <div className="min-w-0 max-w-[90%]">
        <div className="chat-bubble-assistant rounded-2xl rounded-tl-md px-3.5 py-3">
          <p className="text-[12.5px] leading-[1.7] text-paper/92">{message.text}</p>
        </div>

        {message.action ? (
          <div className="mt-2 rounded-2xl border border-white/[0.075] bg-black/25 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acid/15 text-acid">
                  <Icon name="check" size={11} strokeWidth={2.6} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold leading-snug text-paper">{message.action.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{message.action.detail}</p>
                </div>
              </div>
              {message.action.tab && message.action.tab !== 'coach' ? (
                <button
                  type="button"
                  onClick={() => onOpenTab(message.action!.tab as TabId)}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.045] px-3 text-[11px] font-semibold text-paper transition hover:border-acid/40 hover:bg-acid/[0.08] hover:text-acid"
                >
                  {TAB_LABELS[message.action.tab]}
                  <Icon name="arrowRight" size={11} />
                </button>
              ) : null}
            </div>

            {message.action.chips && message.action.chips.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                {message.action.chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={thinking}
                    onClick={() => onChip(chip)}
                    className="rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-muted transition hover:border-acid/35 hover:bg-acid/[0.07] hover:text-paper disabled:opacity-45"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CoachView() {
  const {
    messages,
    coachThinking,
    askCoach,
    setTab,
    recentNotes,
    preset,
    mcp,
  } = useApp();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, coachThinking]);

  const handleSend = (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || coachThinking) return;
    setDraft('');
    void askCoach(text);
    inputRef.current?.focus();
  };

  const listening = useMemo(() => {
    const recent = recentNotes.slice(-6);
    if (recent.length === 0) return { has: false, names: [] as string[], chord: null as null | { symbol: string; plain: string } };
    const pitchClasses = Array.from(new Set(recent.map((note) => note % 12)));
    const pseudoNotes = pitchClasses.map((pc) => 48 + pc);
    return {
      has: true,
      names: pitchClasses.slice(0, 5).map((pc) => noteName(48 + pc)),
      chord: identifyChord(pseudoNotes),
    };
  }, [recentNotes]);

  return (
    <div className="flex h-full min-h-0 gap-3 p-3 sm:p-4 xl:gap-4">
      {/* Coach profile & quick asks */}
      <aside className="hidden w-[218px] flex-none flex-col xl:flex 2xl:w-[238px]">
        <div className="panel slim-scroll flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[26px] p-4">
          <span className="eyebrow" style={{ color: '#B8A1FF' }}>
            ผู้ช่วย AI ด้านดนตรี
          </span>
          <div className="mt-2.5 flex items-center gap-2.5">
            <span className="coach-orb relative flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full font-display text-[19px] font-bold text-ink-950">
              N
              <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-ink-850 bg-acid text-ink-950">
                <Icon name="sparkle" size={9} filled strokeWidth={1.5} />
              </span>
            </span>
            <div>
              <h2 className="font-display text-[21px] font-semibold leading-none tracking-[-0.02em] text-paper">นอวา (Nova)</h2>
              <p className="mt-1 text-[11.5px] font-medium text-muted">ครูและโปรดิวเซอร์คู่ใจ</p>
            </div>
          </div>
          <div className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-acid/25 bg-acid/[0.07] px-2.5 py-1 text-[9.5px] font-semibold text-acid">
            <span className="h-1.5 w-1.5 rounded-full bg-acid shadow-[0_0_8px_#D6FF63]" />
            ในเครื่อง · ทำงานออฟไลน์
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">
            เราอธิบายดนตรีแบบไม่มีศัพท์ยาก ๆ และเปลี่ยนเสียง คอร์ด หรือแทร็กให้คุณได้ทันที
          </p>

          <div className="mt-3.5">
            <span className="eyebrow">ลองถามดู</span>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {QUICK_ASKS.map((item) => (
                <button
                  key={item.prompt}
                  type="button"
                  disabled={coachThinking}
                  onClick={() => handleSend(item.prompt)}
                  className="group flex w-full items-center gap-2 rounded-xl border border-white/[0.065] bg-white/[0.025] px-2.5 py-2 text-left text-[11.5px] font-medium text-muted transition hover:border-lavender/35 hover:bg-lavender/[0.07] hover:text-paper disabled:opacity-50"
                >
                  <Icon name={item.icon} size={13} className="shrink-0 text-lavender/80" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="coach-side-extra mt-auto pt-3">
            <div className="rounded-2xl border border-white/[0.07] bg-black/20 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                  <Icon name="ear" size={11} className="text-electric" /> กำลังฟังเสียงอยู่
                </span>
              </div>
              {listening.has ? (
                <>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {listening.names.map((name) => (
                      <span key={name} className="rounded-md bg-electric/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-electric">
                        {name}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-muted">
                    ฟังเหมือนคอร์ด <span className="font-semibold text-paper">{listening.chord?.plain}</span> ({listening.chord?.symbol})
                  </p>
                </>
              ) : (
                <p className="mt-1.5 text-[11px] leading-snug text-faint">
                  กดคีย์สักสองสามปุ่ม แล้วเราจะบอกว่าคุณกำลังเล่นคอร์ดอะไร
                </p>
              )}
            </div>
            <p className="mt-1.5 truncate px-1 text-[10.5px] leading-snug text-faint">
              กำลังเล่นด้วยเสียง <span className="text-muted">{preset.name}</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Chat + advanced MCP hub */}
      <section data-tour="coach-chat" className="slim-scroll flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
        <div className="panel flex min-h-[400px] flex-1 flex-col overflow-hidden rounded-[26px]">
          {/* Header */}
          <div className="flex flex-none items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="coach-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold text-ink-950 xl:hidden">
                N
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[18px] font-semibold leading-tight tracking-[-0.015em] text-paper">คุยกับนอวา (Nova)</h1>
                <p className="truncate text-[11.5px] text-faint">พิมพ์เป็นภาษาพูดได้เลย — นอวาอธิบาย ปรับเสียง และแต่งเพลงให้ทันที</p>
              </div>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
                mcp.status === 'connected'
                  ? 'border-lavender/30 bg-lavender/12 text-lavender'
                  : 'border-acid/25 bg-acid/[0.07] text-acid',
              )}
            >
              <span className={cn('mr-1.5 inline-block h-1.5 w-1.5 rounded-full', mcp.status === 'connected' ? 'bg-lavender' : 'bg-acid')} />
              {mcp.status === 'connected' ? 'MCP ออนไลน์' : 'ในเครื่อง'}
            </span>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="slim-scroll flex min-h-[220px] flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-4">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                thinking={coachThinking}
                onChip={(chip) => handleSend(chip)}
                onOpenTab={(nextTab) => setTab(nextTab)}
              />
            ))}
            {coachThinking ? (
              <div className="flex items-start gap-2.5 animate-fade-up">
                <span className="coach-orb mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-ink-950">N</span>
                <div className="chat-bubble-assistant inline-flex items-center gap-2 rounded-2xl rounded-tl-md px-3.5 py-3">
                  <span className="flex items-center gap-1">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-lavender"
                        style={{ animation: `marquee-dot 1s ease-in-out ${dot * 0.16}s infinite` }}
                      />
                    ))}
                  </span>
                  <span className="text-[11.5px] font-medium text-muted">นอวากำลังคิด…</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Composer */}
          <div className="flex-none border-t border-line bg-ink-950/30 px-3.5 pb-3.5 pt-2.5">
            {messages.length < 5 ? (
              <div className="no-scrollbar mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="shrink-0 text-[10px] font-semibold text-faint">ลองถาม</span>
                {COMPOSER_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={coachThinking}
                    onClick={() => handleSend(suggestion)}
                    className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-muted transition hover:border-lavender/35 hover:text-paper disabled:opacity-45"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                handleSend();
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Icon name="message" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="ถามนอวาได้ทุกเรื่อง… เช่น ขอไลน์เบสให้เข้ากับคอร์ดหน่อย"
                  aria-label="พิมพ์ข้อความถึงนอวา"
                  disabled={coachThinking}
                  className="h-12 w-full rounded-2xl border border-line bg-ink-900/75 pl-9 pr-3 text-[13px] text-paper placeholder:text-faint outline-none transition focus:border-lavender/45 focus:ring-2 focus:ring-lavender/15 disabled:opacity-65"
                />
              </div>
              <button
                type="submit"
                disabled={!draft.trim() || coachThinking}
                aria-label="ส่งข้อความ"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-acid text-[#0e1209] shadow-[0_5px_20px_rgba(214,255,99,.22)] transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="arrowUp" size={18} strokeWidth={2.3} />
              </button>
            </form>
            <p className="mt-1.5 px-1 text-[10.5px] text-faint">
              นอวาทำงานอยู่ภายใน Keywave ไม่มีการส่งข้อมูลออกอินเทอร์เน็ต เว้นแต่คุณจะเชื่อม AI ภายนอกเอง
            </p>
          </div>
        </div>

        {/* Advanced: MCP hub for external AIs */}
        <AdvancedSection
          className="flex-none"
          hint="ศูนย์รวม AI หลายค่าย การเชื่อมต่อบริดจ์ MCP และรายการเครื่องมือสำหรับ AI ภายนอก"
        >
          <McpHub />
        </AdvancedSection>
      </section>
    </div>
  );
}
