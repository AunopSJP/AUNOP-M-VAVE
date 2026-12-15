'use client';

import React, { useEffect, useState } from 'react';
import { TOUR_STEPS, useApp } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icons';
import { AdvancedSection, Modal } from './ui';

const MAP_ROWS = [
  { keys: '25 คีย์', value: 'C3–C5 (จัดแนวอัตโนมัติ)', note: 'กดค้างเพื่อเล่นโน้ตซินธ์ที่มีชีวิตชีวา ล็อกคีย์และโหมดกดนิ้วเดียวเป็นคอร์ดใช้ได้ในหน้าทำเพลง' },
  { keys: '8 แพด', value: 'ช่อง 10 · โน้ต 40–43 และ 48–51', note: 'ชุดกลองในหน้าทำเพลง · เสียงกลองและเสียงร้องช็อปในโหมด The Weeknd · คอร์ดในหน้าฝึกเล่น' },
  { keys: '8 ปุ่มหมุน', value: 'CC 30–37', note: 'จับคู่อัตโนมัติกับปุ่มปรับเสียง 8 ตัวของแต่ละหน้า (ในโหมด The Weeknd จะเป็นปุ่มเสียงสไตล์ The Weeknd)' },
  { keys: 'แถบสัมผัส', value: 'พิทช์เบนด์ + CC 1', note: 'แถบพิทช์ทำให้เสียงสูงต่ำขึ้นได้ถึงหนึ่งโทน ส่วนแถบมอดูเลชันเพิ่มเสียงสั่นและเปิดความสว่าง' },
];

export function MidiModal() {
  const {
    midiModalOpen,
    setMidiModalOpen,
    midi,
    connectMidi,
    refreshMidi,
    selectMidiInput,
    setKnobMode,
    setMidiKeyRange,
    disconnectMidi,
    simulateMidiMessage,
    toast,
  } = useApp();
  const [busy, setBusy] = useState(false);

  const handleConnect = async () => {
    setBusy(true);
    await connectMidi();
    setBusy(false);
  };

  const runDemo = (label: string, messages: number[][], delayMs: number) => {
    toast('ส่งสัญญาณ MIDI ทดสอบแล้ว', label, 'info');
    messages.forEach((message, index) => {
      window.setTimeout(() => simulateMidiMessage(message), index * delayMs);
    });
  };

  const connected = midi.status === 'connected';

  return (
    <Modal
      open={midiModalOpen}
      onClose={() => setMidiModalOpen(false)}
      title="SMK-25 II ของคุณ"
      subtitle="เสียบปุ๊บ เล่นได้เลย แล้วให้ไฟบนจอขยับตาม คีย์บอร์ดของคุณถูกตรวจพบอัตโนมัติผ่าน WebMIDI"
      icon="keyboard"
      width="max-w-2xl"
    >
      <div className="grid gap-4">
        {/* Live status */}
        <div
          className={cn(
            'flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between',
            connected ? 'border-acid/25 bg-acid/[0.06]' : 'border-line bg-ink-800/60',
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                connected ? 'bg-acid/15 text-acid' : 'bg-amber/10 text-amber',
              )}
            >
              <Icon name={connected ? 'plug' : 'keyboard'} size={21} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', connected ? 'bg-acid shadow-[0_0_10px_#D6FF63]' : 'bg-amber')} />
                <p className="text-[14px] font-semibold text-paper">
                  {connected ? midi.deviceName ?? 'เชื่อมต่อคีย์บอร์ด MIDI แล้ว' : busy || midi.status === 'requesting' ? 'กำลังค้นหาคีย์บอร์ดของคุณ…' : 'กำลังเล่นในโหมดเดโม'}
                </p>
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                {connected
                  ? 'แผนผังแบบเสียบปุ๊บเล่นปั๊บทำงานอยู่ ทุกคีย์ ทุกแพด และทุกปุ่มหมุนซิงก์กับคีย์บอร์ดจำลองด้านล่างแล้ว'
                  : 'ยังไม่ได้เชื่อมต่ออุปกรณ์ MIDI — ใช้เมาส์กดคีย์ แพด และปุ่มหมุนบนจอได้ หรือจะเสียบคีย์บอร์ด SMK-25 II ก็ได้'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {connected ? (
              <>
                <button
                  type="button"
                  onClick={refreshMidi}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-ink-800 px-4 text-[12.5px] font-semibold text-paper transition hover:border-acid/40"
                >
                  <Icon name="refresh" size={13} /> ค้นหาใหม่
                </button>
                <button
                  type="button"
                  onClick={disconnectMidi}
                  className="h-10 rounded-full border border-line px-4 text-[12.5px] font-semibold text-muted transition hover:border-line-strong hover:text-paper"
                >
                  ตัดการเชื่อมต่อ
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleConnect()}
                disabled={busy || midi.status === 'requesting' || midi.status === 'unsupported'}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-acid px-5 text-[13px] font-bold text-[#0e1209] shadow-[0_4px_20px_rgba(214,255,99,.22)] transition hover:brightness-105 disabled:opacity-50"
              >
                <Icon name="plug" size={14} />
                {midi.status === 'requesting' ? 'กำลังรอ…' : midi.status === 'unsupported' ? 'MIDI ใช้ไม่ได้' : 'เชื่อมต่อ SMK-25 II'}
              </button>
            )}
          </div>
        </div>

        {midi.error ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber/25 bg-amber/[0.07] px-4 py-3 text-[12.5px] leading-relaxed text-amber">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" />
            <span>{midi.error}</span>
          </div>
        ) : null}

        {/* Inputs */}
        {midi.inputs.length > 0 ? (
          <div>
            <p className="eyebrow mb-2">อุปกรณ์ MIDI ที่พบ</p>
            <div className="grid gap-1.5">
              {midi.inputs.map((input) => {
                const selected = input.id === midi.deviceId;
                const isSmk = /smk[\s_-]?25|m[\s_-]?vave|sinco/i.test(`${input.name} ${input.manufacturer}`);
                return (
                  <button
                    key={input.id}
                    type="button"
                    onClick={() => selectMidiInput(input.id)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition',
                      selected ? 'border-acid/45 bg-acid/[0.07]' : 'border-line bg-ink-800/50 hover:border-line-strong',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', selected ? 'bg-acid shadow-[0_0_8px_#D6FF63]' : 'bg-faint')} />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-paper">{input.name}</span>
                        <span className="block truncate font-mono text-[9px] tracking-[0.04em] text-faint">
                          {input.manufacturer || 'อุปกรณ์ MIDI'}
                        </span>
                      </span>
                    </span>
                    {isSmk ? (
                      <span className="shrink-0 rounded-full bg-acid/15 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-acid">
                        SMK-25 II
                      </span>
                    ) : selected ? (
                      <span className="shrink-0 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-acid">ใช้งานอยู่</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Advanced: hardware map, calibration, MIDI monitor */}
        <AdvancedSection hint="แผนผังปุ่มบนคีย์บอร์ด การตั้งค่าช่วงคีย์ โหมดปุ่มหมุน และบันทึกสัญญาณ MIDI">
          <div className="grid gap-3.5">
            <div className="rounded-2xl border border-line bg-ink-850/70">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <p className="text-[12.5px] font-semibold text-paper">แผนผังปุ่มบนคีย์บอร์ด (Plug &amp; Play)</p>
                <span className="role-badge bg-white/[0.04] text-faint">โปรไฟล์ SMK-25 II</span>
              </div>
              <div className="grid divide-y divide-line/70">
                {MAP_ROWS.map((row) => (
                  <div key={row.keys} className="grid grid-cols-[78px_1fr] gap-2.5 px-4 py-2.5 sm:grid-cols-[88px_170px_1fr]">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.04em] text-muted">{row.keys}</span>
                    <span className="text-[12px] font-semibold text-paper">{row.value}</span>
                    <span className="col-span-2 text-[11.5px] leading-relaxed text-faint sm:col-span-1">{row.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-ink-850/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-paper">คีย์ซ้ายสุดของคุณส่งโน้ตอะไร?</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint">
                  โหมดอัตโนมัติจะจัดไฟให้ตรงเมื่อคุณเริ่มเล่น ถ้าไฟสว่างเหลื่อมไปหนึ่งอ็อกเทฟ ให้เลือกช่วงคีย์ที่พิมพ์อยู่บนปุ่มจริง: C3–C5 หรือ C4–C6
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-ink-900 p-1">
                {(
                  [
                    { id: 'auto', label: 'อัตโนมัติ' },
                    { id: 'c3', label: 'C3–C5' },
                    { id: 'c4', label: 'C4–C6' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setMidiKeyRange(option.id)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-[10.5px] font-semibold transition',
                      midi.keyRange === option.id ? 'bg-paper text-ink-950' : 'text-muted hover:text-paper',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-ink-850/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[12.5px] font-semibold text-paper">ปุ่มหมุนของคุณส่งค่าการหมุนแบบไหน?</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint">
                  ปล่อยไว้ที่ค่าเริ่มต้นหากปุ่มหมุนส่งค่าต่อเนื่อง 0–127 ถ้าแต่ละคลิกส่งค่า +1 / −1 ค่อยเปลี่ยนเป็นแบบสัมพัทธ์
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-ink-900 p-1">
                {(
                  [
                    { id: 'absolute', label: 'ค่าตรง (Absolute)' },
                    { id: 'relative', label: 'ค่าสัมพัทธ์ (Relative)' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setKnobMode(option.id)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-[10.5px] font-semibold transition',
                      midi.knobMode === option.id ? 'bg-paper text-ink-950' : 'text-muted hover:text-paper',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-line-strong bg-ink-900/40 px-4 py-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[12.5px] font-semibold text-paper">ไม่มีคีย์บอร์ดอยู่ใกล้ ๆ? ลองบัส MIDI จำลอง</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint">ส่งข้อความ MIDI จริงผ่านตัวแปลสัญญาณชุดเดียวกับที่คีย์บอร์ดใช้</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => runDemo('ตีแพด 1 (ช่อง 10 โน้ต 40)', [[0x99, 40, 118]], 0)}
                    className="h-8 rounded-full border border-line-strong bg-ink-800 px-3 text-[11px] font-semibold text-paper transition hover:border-acid/40"
                  >
                    ตีแพด 1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runDemo(
                        'หมุนปุ่มที่ 1 — ความอุ่นเพิ่มขึ้น',
                        [
                          [0xb0, 30, 70],
                          [0xb0, 30, 110],
                        ],
                        90,
                      )
                    }
                    className="h-8 rounded-full border border-line-strong bg-ink-800 px-3 text-[11px] font-semibold text-paper transition hover:border-acid/40"
                  >
                    หมุนปุ่ม 1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runDemo(
                        'กดและปล่อยโน้ต C4 ตรงกลาง',
                        [
                          [0x90, 60, 104],
                          [0x80, 60, 0],
                        ],
                        280,
                      )
                    }
                    className="h-8 rounded-full border border-line-strong bg-ink-800 px-3 text-[11px] font-semibold text-paper transition hover:border-acid/40"
                  >
                    แตะโน้ต C4
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-ink-900/60 px-4 py-3">
              <span className="text-[12px] font-semibold text-muted">บันทึกสัญญาณ MIDI ล่าสุด</span>
              <span className="truncate font-mono text-[11px] text-electric">{midi.lastMessage ?? 'ยังไม่มีสัญญาณ'}</span>
            </div>

            <p className="text-[11px] leading-relaxed text-faint">
              ใช้ได้ดีที่สุดใน Chrome หรือ Edge ผ่านสาย USB-C บลูทูธก็ใช้ได้แต่สายจะให้จังหวะที่นิ่งกว่า ถ้าใช้คีย์บอร์ดรุ่นอื่นก็ยังจับคู่คีย์ แพดช่อง 10 และปุ่มหมุน CC 30–37 ได้เหมือนกัน
            </p>
          </div>
        </AdvancedSection>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setMidiModalOpen(false)}
            className="h-10 rounded-full bg-paper px-5 text-[13px] font-bold text-ink-950 transition hover:brightness-95"
          >
            กลับไปเล่นดนตรี
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed right-4 top-[74px] z-[110] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 sm:right-6" aria-live="polite">
      {toasts.map((item) => {
        const accent = item.tone === 'warn' ? '#FFC56B' : item.tone === 'info' ? '#77E8FF' : '#D6FF63';
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line-strong bg-ink-850/95 p-3.5 shadow-[0_18px_50px_rgba(0,0,0,.5)] backdrop-blur-xl animate-fade-up"
          >
            <span
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: `${accent}1c`, color: accent }}
            >
              <Icon name={item.tone === 'warn' ? 'info' : 'check'} size={14} strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold leading-snug text-paper">{item.title}</p>
              {item.detail ? <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.detail}</p> : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-faint transition hover:bg-white/[0.06] hover:text-paper"
            >
              <Icon name="x" size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

const TOUR_ICONS: Record<string, IconName> = {
  nav: 'sparkles',
  'learn-stage': 'learn',
  'learn-practice': 'wait',
  dock: 'keyboard',
  'lab-macros': 'sliders',
  'studio-grid': 'grid',
  'xo-vault': 'flame',
  'coach-chat': 'coach',
};

export function GuidedTour() {
  const { tourStep, nextTour, skipTour } = useApp();

  useEffect(() => {
    if (tourStep === null) return;
    const stepDef = TOUR_STEPS[tourStep];
    if (!stepDef) return;
    const targets = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${stepDef.target}"]`));
    targets.forEach((el) => {
      el.classList.add('tour-glow');
      if (stepDef.target === 'dock') el.classList.add('tour-glow-dock');
    });
    return () => {
      targets.forEach((el) => {
        el.classList.remove('tour-glow');
        el.classList.remove('tour-glow-dock');
      });
    };
  }, [tourStep]);

  if (tourStep === null) return null;
  const total = TOUR_STEPS.length;
  const step = TOUR_STEPS[Math.min(tourStep, total - 1)];
  const isLast = tourStep >= total - 1;
  const icon = TOUR_ICONS[step.target] ?? 'sparkles';

  return (
    <aside
      className="tour-card fixed right-5 z-[60] w-[356px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[26px] border border-acid/30 bg-[#131820]/96 shadow-[0_26px_70px_rgba(0,0,0,.65),0_0_0_1px_rgba(255,255,255,.04)] backdrop-blur-xl animate-pop-in"
      style={{ bottom: 'calc(var(--dock-h) + 16px)' }}
      aria-label="ทัวร์แนะนำการใช้งาน"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-70"
        style={{ background: 'radial-gradient(260px 90px at 20% 0%, rgba(214,255,99,.18), transparent 70%)' }}
      />
      <div className="relative p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow flex items-center gap-2 text-acid/90">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-acid shadow-[0_0_8px_#D6FF63]" />
            ทัวร์เร็ว · {tourStep + 1} / {total}
          </span>
          <button
            type="button"
            onClick={skipTour}
            className="rounded-full px-2 py-1 text-[11px] font-semibold text-faint transition hover:bg-white/[0.05] hover:text-paper"
          >
            ข้ามทัวร์
          </button>
        </div>

        <div className="mt-4 flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-acid/25 bg-acid/10 text-acid shadow-[0_0_24px_rgba(214,255,99,.12)]">
            <Icon name={icon} size={21} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-paper">{step.title}</h2>
            <p className="mt-1.5 text-[12.5px] leading-[1.7] text-muted">{step.text}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: total }, (_, index) => (
              <span
                key={index}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  index === tourStep ? 'w-5 bg-acid' : index < tourStep ? 'w-1.5 bg-acid/50' : 'w-1.5 bg-white/15',
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={skipTour}
              className="h-9 rounded-full px-3 text-[12px] font-semibold text-muted transition hover:text-paper"
            >
              {tourStep === 0 ? 'ฉันรู้ทางแล้ว' : 'ปิด'}
            </button>
            <button
              type="button"
              onClick={nextTour}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-acid px-5 text-[13px] font-bold text-[#0e1209] shadow-[0_4px_20px_rgba(214,255,99,.25)] transition hover:brightness-105 active:scale-[.98]"
            >
              {isLast ? 'ไปเล่นกันเลย!' : 'ถัดไป'}
              <Icon name="arrowRight" size={14} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
