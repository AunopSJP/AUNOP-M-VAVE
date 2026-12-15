'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, cn } from '@/lib/utils';
import { Icon, type IconName } from './icons';

export function Toggle({
  checked,
  onChange,
  accent = '#D6FF63',
  disabled = false,
  small = false,
  hint,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  accent?: string;
  disabled?: boolean;
  small?: boolean;
  hint?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-hint={hint}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70 disabled:cursor-not-allowed disabled:opacity-40',
        small ? 'h-5 w-9' : 'h-6 w-11',
        checked ? 'border-transparent' : 'border-line-strong bg-ink-800',
      )}
      style={checked ? { backgroundColor: accent, boxShadow: `0 0 18px -4px ${accent}88` } : undefined}
    >
      <span
        className={cn(
          'pointer-events-none inline-block rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,.35)] transition-transform duration-200',
          small ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5',
          checked ? (small ? 'translate-x-[18px]' : 'translate-x-[22px]') : 'translate-x-[3px]',
        )}
        style={checked ? { backgroundColor: '#0E110A' } : undefined}
      />
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: IconName;
  children: React.ReactNode;
  width?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="ปิดหน้าต่าง"
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-[6px] animate-[fade-in_.18s_ease-out]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative w-full overflow-hidden rounded-[28px] border border-line-strong bg-ink-850 shadow-[0_30px_90px_rgba(0,0,0,.65)] outline-none animate-[pop-in_.22s_cubic-bezier(.2,.9,.3,1.1)]',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 pb-5 pt-6">
          <div className="flex items-start gap-3">
            {icon ? (
              <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-acid/12 text-acid">
                <Icon name={icon} size={20} />
              </span>
            ) : null}
            <div>
              <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-paper">{title}</h2>
              {subtitle ? <p className="mt-1 text-[13px] leading-relaxed text-muted">{subtitle}</p> : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-ink-800 text-muted transition hover:border-line-strong hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70"
            aria-label="ปิด"
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="max-h-[72vh] overflow-y-auto px-6 py-5 slim-scroll">{children}</div>
      </div>
    </div>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  if (endDeg - startDeg <= 0.01) return '';
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export interface RotaryKnobProps {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  color?: string;
  disabled?: boolean;
  showTicks?: boolean;
  ariaLabel?: string;
  hint?: string;
  className?: string;
}

export function RotaryKnob({
  value,
  onChange,
  size = 56,
  color = '#D6FF63',
  disabled = false,
  showTicks = false,
  ariaLabel = 'ปุ่มหมุน',
  hint,
  className,
}: RotaryKnobProps) {
  const safeValue = clamp(value, 0, 100);
  const startAngle = 135;
  const sweep = 270;
  const endAngle = startAngle + (safeValue / 100) * sweep;
  const pointer = polarToCartesian(50, 50, 19, endAngle);
  const pointerInner = polarToCartesian(50, 50, 8, endAngle);
  const pointerOuter = polarToCartesian(50, 50, 24, endAngle);
  const valueArc = arcPath(50, 50, 39, startAngle, endAngle);
  const trackArc = arcPath(50, 50, 39, startAngle, startAngle + sweep);
  const dragRef = useRef<{ y: number; value: number } | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || disabled) return;
    const onWheel = (event: WheelEvent) => {
      if (!onChangeRef.current) return;
      event.preventDefault();
      const current = Number(node.getAttribute('aria-valuenow') ?? 0);
      const step = event.shiftKey ? 1 : 4;
      const delta = event.deltaY < 0 ? step : -step;
      onChangeRef.current(clamp(current + delta, 0, 100));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [disabled]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !onChange) return;
    event.preventDefault();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { y: event.clientY, value: safeValue };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !onChange) return;
    const delta = (dragRef.current.y - event.clientY) * (event.shiftKey ? 0.45 : 1.1);
    onChange(clamp(dragRef.current.value + delta, 0, 100));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors.
      }
    }
    dragRef.current = null;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onChange) return;
    const step = event.shiftKey ? 1 : 5;
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault();
      onChange(clamp(safeValue + step, 0, 100));
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault();
      onChange(clamp(safeValue - step, 0, 100));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onChange(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      onChange(100);
    }
  };

  const ticks: React.ReactNode[] = [];
  if (showTicks) {
    for (let i = 0; i <= 10; i += 1) {
      const angle = startAngle + (i / 10) * sweep;
      const inner = polarToCartesian(50, 50, 45.5, angle);
      const outer = polarToCartesian(50, 50, 48.5, angle);
      ticks.push(
        <line
          key={i}
          x1={inner.x}
          y1={inner.y}
          x2={outer.x}
          y2={outer.y}
          stroke={i / 10 <= safeValue / 100 ? color : '#3A4250'}
          strokeWidth={i % 5 === 0 ? 2 : 1.2}
          strokeLinecap="round"
          opacity={i / 10 <= safeValue / 100 ? 0.95 : 0.7}
        />,
      );
    }
  }

  return (
    <div
      ref={rootRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safeValue)}
      aria-disabled={disabled}
      data-hint={hint}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative inline-flex shrink-0 touch-none select-none items-center justify-center rounded-full outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-acid/80 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900',
        onChange && !disabled ? 'cursor-ns-resize' : 'cursor-default',
        className,
      )}
      style={{
        width: size,
        height: size,
        filter: `drop-shadow(0 0 ${Math.max(6, value * 0.1)}px ${color}${value > 6 ? '26' : '00'})`,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="overflow-visible">
        <defs>
          <radialGradient id={`knob-body-${color.replace('#', '')}`} cx="35%" cy="28%" r="80%">
            <stop offset="0%" stopColor="#3D4654" />
            <stop offset="55%" stopColor="#222832" />
            <stop offset="100%" stopColor="#111419" />
          </radialGradient>
          <linearGradient id={`knob-value-${color.replace('#', '')}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.72" />
          </linearGradient>
        </defs>
        {ticks}
        <path d={trackArc} fill="none" stroke="#2A303B" strokeWidth="6.5" strokeLinecap="round" />
        {valueArc ? (
          <path
            d={valueArc}
            fill="none"
            stroke={`url(#knob-value-${color.replace('#', '')})`}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        ) : null}
        <circle cx="50" cy="50" r="28.5" fill={`url(#knob-body-${color.replace('#', '')})`} stroke="#454E5D" strokeWidth="1.4" />
        <circle cx="50" cy="50" r="22" fill="none" stroke="rgba(255,255,255,.045)" strokeWidth="1" />
        <line x1={pointerInner.x} y1={pointerInner.y} x2={pointerOuter.x} y2={pointerOuter.y} stroke="#F5F7F2" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx={pointer.x} cy={pointer.y} r="3" fill={color} />
      </svg>
    </div>
  );
}

export function Badge({
  children,
  color = '#D6FF63',
  muted = false,
  className,
}: {
  children: React.ReactNode;
  color?: string;
  muted?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] font-mono text-[10px] font-medium uppercase tracking-[0.1em]',
        className,
      )}
      style={
        muted
          ? { borderColor: '#2A303B', color: '#98A2B3', backgroundColor: 'rgba(255,255,255,.025)' }
          : { borderColor: `${color}33`, color, backgroundColor: `${color}14` }
      }
    >
      {children}
    </span>
  );
}

export function PillButton({
  children,
  active,
  onClick,
  accent = '#D6FF63',
  hint,
  className,
  ariaLabel,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  accent?: string;
  hint?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active}
      data-hint={hint}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acid/70',
        active
          ? 'border-transparent bg-paper text-ink-950 shadow-[0_4px_16px_rgba(0,0,0,.25)]'
          : 'border-line bg-ink-800/70 text-muted hover:border-line-strong hover:text-paper',
        className,
      )}
      style={active ? { backgroundColor: accent, color: '#0D100A' } : undefined}
    >
      {children}
    </button>
  );
}

export function EmptyHint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">{children}</p>;
}

/**
 * Collapsible "ตั้งค่าเพิ่มเติม (Advanced)" drawer. Beginner Mode keeps the
 * screen calm and tucks fine-tuning controls in here until they are needed.
 */
export function AdvancedSection({
  children,
  label = 'ตั้งค่าเพิ่มเติม (Advanced)',
  defaultOpen = false,
  className,
  hint = 'ซ่อนตัวเลือกขั้นสูงไว้ที่นี่ กดเพื่อเปิดเมื่ออยากปรับละเอียด',
  tone = 'default',
}: {
  children: React.ReactNode;
  label?: string;
  defaultOpen?: boolean;
  className?: string;
  hint?: string;
  tone?: 'default' | 'xo';
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      data-advanced
      className={cn(
        'rounded-2xl border transition-colors',
        tone === 'xo'
          ? open
            ? 'border-fuchsia-400/35 bg-[#1c0b1f]/70'
            : 'border-fuchsia-400/20 bg-[#1a0a1c]/50'
          : open
            ? 'border-line-strong bg-ink-850/70'
            : 'border-line bg-ink-850/45',
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        data-hint={hint}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-3 px-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-acid/70',
          tone === 'xo' ? 'text-fuchsia-100' : 'text-paper',
        )}
      >
        <span className="flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[-0.01em]">
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full',
              tone === 'xo' ? 'bg-fuchsia-400/15 text-fuchsia-300' : 'bg-white/[0.06] text-muted',
            )}
          >
            <Icon name="sliders" size={14} />
          </span>
          {label}
        </span>
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition',
            tone === 'xo' ? 'border-fuchsia-400/25 text-fuchsia-200' : 'border-line text-muted',
          )}
        >
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={14} strokeWidth={2.2} />
        </span>
      </button>
      {open ? (
        <div className="animate-fade-in border-t border-white/[0.06] px-3.5 pb-3.5 pt-3">{children}</div>
      ) : null}
    </div>
  );
}

export function useCopyToClipboard(): [string | null, (text: string, label?: string) => void] {
  const [copied, setCopied] = React.useState<string | null>(null);
  const copy = useCallback((text: string, label = text) => {
    const finish = () => {
      setCopied(label);
      window.setTimeout(() => setCopied((current) => (current === label ? null : current)), 1800);
    };
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(finish).catch(() => finish());
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore.
      }
      area.remove();
      finish();
    }
  }, []);
  return [copied, copy];
}
