'use client';

import React, { useEffect, useRef } from 'react';
import type { SongStep } from '@/lib/types';
import { BASE_LOW, getStepLayout } from '@/lib/music';

const STEP_COLORS = ['#77E8FF', '#D6FF63', '#B8A1FF', '#FFC56B', '#FF8F6B', '#7BF0C8', '#FFA8D2'];

interface FallingNotesProps {
  steps: SongStep[];
  currentStep: number;
  progress: number;
  playing: boolean;
  waitMode: boolean;
  autoFit: boolean;
  octaveOffset: number;
  accent: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
  const value = parseInt(full, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function FallingNotes(props: FallingNotesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (now: number) => {
      const { steps, currentStep, progress, playing, waitMode, autoFit, octaveOffset, accent } = propsRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (width < 10 || height < 10) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const padX = 10;
      const padRight = 10;
      const hitY = height - 34;
      const laneArea = width - padX - padRight;
      const laneW = laneArea / 25;
      const lookaheadBeats = 11;
      const pxPerBeat = (hitY - 16) / lookaheadBeats;
      const t = now / 1000;

      // Soft top/bottom fade sheen.
      const topGlow = ctx.createRadialGradient(width * 0.52, hitY, 10, width * 0.52, hitY, width * 0.62);
      topGlow.addColorStop(0, hexToRgba(accent, 0.08));
      topGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, width, height);

      // Lanes for each semitone in C3–C5.
      for (let i = 0; i < 25; i += 1) {
        const note = BASE_LOW + i;
        const pc = note % 12;
        const isBlack = [1, 3, 6, 8, 10].includes(pc);
        const x = padX + i * laneW;
        ctx.fillStyle = isBlack ? 'rgba(255,255,255,0.012)' : 'rgba(255,255,255,0.032)';
        ctx.fillRect(x, 0, laneW, hitY);
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + laneW, 0);
        ctx.lineTo(x + laneW, hitY);
        ctx.stroke();
      }

      // Horizontal beat rails — 4 beats apart, faint.
      for (let b = 0; b <= 3; b += 1) {
        const y = hitY - b * 4 * pxPerBeat;
        if (y < 0) break;
        ctx.strokeStyle = b === 0 ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.055)';
        ctx.lineWidth = 1;
        ctx.setLineDash(b === 0 ? [] : [3, 6]);
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Upcoming note blocks, clipped just below the hit line so they "pass through" it.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, hitY + 5);
      ctx.clip();

      const maxIndex = Math.min(steps.length - 1, currentStep + 3);
      for (let stepIndex = currentStep; stepIndex <= maxIndex; stepIndex += 1) {
        const step = steps[stepIndex];
        if (!step) continue;
        const layout = getStepLayout(step, autoFit, octaveOffset);
        if (layout.virtualNotes.length === 0) continue;
        const relativeSteps = stepIndex - currentStep - (stepIndex === currentStep ? progress : 0);
        const beatsUntil = stepIndex === currentStep ? -progress * step.durationBeats : (stepIndex - currentStep - progress) * step.durationBeats;
        const bottomY = hitY - beatsUntil * pxPerBeat;
        const blockH = step.durationBeats * pxPerBeat * 0.9;
        const topY = bottomY - blockH;
        const isCurrent = stepIndex === currentStep;
        const distance = stepIndex - currentStep;
        const baseColor = STEP_COLORS[stepIndex % STEP_COLORS.length];
        const color = isCurrent ? accent : baseColor;
        const alpha = isCurrent ? 1 : distance === 1 ? 0.72 : distance === 2 ? 0.48 : 0.3;

        // Draw each pressed key as a luminous vertical bar in its lane.
        for (const note of layout.virtualNotes) {
          const lane = note - BASE_LOW;
          if (lane < 0 || lane > 24) continue;
          const x = padX + lane * laneW + 2;
          const w = Math.max(4, laneW - 4);
          const gradient = ctx.createLinearGradient(0, topY, 0, bottomY);
          gradient.addColorStop(0, hexToRgba(color, alpha * 0.34));
          gradient.addColorStop(0.35, hexToRgba(color, alpha * 0.82));
          gradient.addColorStop(1, hexToRgba(color, alpha * 0.96));
          ctx.save();
          if (isCurrent) {
            ctx.shadowColor = hexToRgba(color, 0.5 + Math.sin(t * 3.4) * 0.12);
            ctx.shadowBlur = 18;
          }
          roundRect(ctx, x, topY, w, blockH, Math.min(7, w * 0.42));
          ctx.fillStyle = gradient;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = isCurrent ? 'rgba(255,255,255,0.55)' : `rgba(255,255,255,${alpha * 0.28})`;
          ctx.lineWidth = isCurrent ? 1.2 : 1;
          ctx.stroke();
          // Top highlight line.
          ctx.fillStyle = `rgba(255,255,255,${alpha * 0.3})`;
          roundRect(ctx, x + 3, topY + 3, Math.max(1, w - 6), 2, 1);
          ctx.fill();
          ctx.restore();
        }

        // Chord tag above the group of bars.
        const firstLane = Math.max(0, Math.min(24, layout.virtualNotes[0] - BASE_LOW));
        const tagText = isCurrent ? `ตอนนี้ · ${step.chord}` : step.chord;
        ctx.font = `700 ${isCurrent ? 10.5 : 10}px "JetBrains Mono", ui-monospace, monospace`;
        const textW = ctx.measureText(tagText).width;
        const tagX = Math.min(width - padRight - textW - 12, Math.max(padX + 2, padX + firstLane * laneW));
        const tagY = topY - 8;
        if (tagY > 14 && topY + 22 < height) {
          ctx.fillStyle = isCurrent ? '#F3F5EF' : `rgba(243,245,239,${0.42 + alpha * 0.3})`;
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(tagText, tagX, tagY);
        }
      }
      ctx.restore();

      // Hit line.
      ctx.save();
      const lineGlow = ctx.createLinearGradient(padX, 0, width - padRight, 0);
      lineGlow.addColorStop(0, hexToRgba(accent, 0.1));
      lineGlow.addColorStop(0.5, hexToRgba(accent, 0.95));
      lineGlow.addColorStop(1, hexToRgba(accent, 0.1));
      ctx.shadowColor = hexToRgba(accent, 0.65);
      ctx.shadowBlur = 14 + (playing || waitMode ? Math.sin(t * 4) * 3 : 0);
      ctx.strokeStyle = lineGlow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, hitY);
      ctx.lineTo(width - padRight, hitY);
      ctx.stroke();
      ctx.restore();

      // Target pads on the hit line for the chord that should be pressed now.
      const current = steps[currentStep];
      if (current) {
        const layout = getStepLayout(current, autoFit, octaveOffset);
        if (layout.virtualNotes.length > 0) {
          for (const note of layout.virtualNotes) {
            const lane = note - BASE_LOW;
            if (lane < 0 || lane > 24) continue;
            const cx = padX + lane * laneW + laneW / 2;
            const pulse = waitMode ? 0.7 + Math.sin(t * 4) * 0.22 : 0.55 + Math.sin(t * 2.2) * 0.1;
            ctx.save();
            ctx.shadowColor = hexToRgba(accent, 0.8);
            ctx.shadowBlur = 12;
            ctx.fillStyle = hexToRgba(accent, pulse);
            roundRect(ctx, cx - laneW * 0.34, hitY - 3, laneW * 0.68, 6, 3);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // Bottom "keyboard rail" labels.
      ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(152,162,179,0.85)';
      [48, 60, 72].forEach((note) => {
        const cx = padX + (note - BASE_LOW) * laneW + laneW / 2;
        const label = note === 48 ? 'C3' : note === 60 ? 'C4' : 'C5';
        ctx.textAlign = note === 48 ? 'left' : note === 72 ? 'right' : 'center';
        ctx.fillText(label, note === 48 ? padX : note === 72 ? width - padRight : cx, hitY + 19);
      });
      ctx.textAlign = 'left';
      if (width > 360) {
        ctx.fillStyle = 'rgba(106,117,133,0.65)';
        ctx.fillText('เส้นกดคีย์', padX + 24, hitY + 19);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />;
}
