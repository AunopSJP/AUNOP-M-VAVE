'use client';

import React, { useEffect, useRef } from 'react';
import type { MacroValues } from '@/lib/types';
import { soundEngine } from '@/lib/audio-engine';

interface SoundVisualizerProps {
  color: string;
  macros: MacroValues;
  seed: string;
  thinking?: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
  const value = parseInt(full, 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function SoundVisualizer({ color, macros, seed, thinking = false }: SoundVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ color, macros, seed, thinking });
  propsRef.current = { color, macros, seed, thinking };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let raf = 0;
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
      const { color: accent, macros: m, seed: currentSeed, thinking: busy } = propsRef.current;
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const level = soundEngine.getLevel();
      const seedNum = currentSeed.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 7);

      // Warm radial wash on the right-hand side.
      const wash = ctx.createRadialGradient(width * 0.68, height * 0.46, 10, width * 0.68, height * 0.46, Math.max(width * 0.62, height * 1.1));
      wash.addColorStop(0, hexToRgba(accent, 0.2 + level * 0.15));
      wash.addColorStop(0.45, hexToRgba(accent, 0.06));
      wash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      // Slow halo rings behind the waves.
      const haloX = width * 0.7;
      const haloY = height * 0.46;
      const haloR = Math.min(height * 0.36, width * 0.22) + Math.sin(t * 0.8) * 4 + level * 14;
      for (let ring = 0; ring < 3; ring += 1) {
        ctx.beginPath();
        ctx.arc(haloX, haloY, haloR * (1 - ring * 0.22), 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(accent, 0.1 - ring * 0.024);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // Orbiting dot on the halo.
      const orbitAngle = t * (0.4 + m.retro / 180) + seedNum;
      ctx.beginPath();
      ctx.arc(haloX + Math.cos(orbitAngle) * haloR, haloY + Math.sin(orbitAngle) * haloR, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accent, 0.85);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Drifting particles driven by Space and Shimmer.
      const particleCount = Math.round(15 + (m.space / 100) * 18 + (m.shimmer / 100) * 14);
      for (let i = 0; i < particleCount; i += 1) {
        const phase = i * 12.9898 + seedNum * 0.017;
        const px = ((Math.sin(phase) * 0.5 + 0.5) * width + t * (4 + (m.shimmer / 100) * 9) * (i % 2 === 0 ? 1 : 0.6)) % (width + 30) - 15;
        const py = (Math.cos(phase * 1.7) * 0.5 + 0.5) * height * 0.96 + Math.sin(t * 0.6 + i) * 8;
        const size = 0.8 + (i % 5) * 0.38 + (m.shimmer / 100) * 1.2;
        const blink = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * (0.5 + (m.wildness / 100) * 1.8) + i * 1.3));
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(i % 4 === 0 ? '#FFFFFF' : accent, blink * (0.35 + m.space / 220));
        ctx.fill();
      }

      // Flowing ribbons — one of them is the "main" voice, others are softly colored echoes.
      const layerColors = [accent, '#77E8FF', '#B8A1FF', '#FFC56B'];
      const waveShift = (m.retro / 100) * 0.8 + (m.wildness / 100) * 0.55;
      const baseAmp = 9 + (m.brightness / 100) * 18 + (m.wildness / 100) * 26 + (m.space / 100) * 13 + level * 76 + (busy ? 16 : 0);
      const phaseSpeed = 0.45 + waveShift + (m.punch / 100) * 0.3 + level * 1.6;

      for (let layer = 0; layer < 4; layer += 1) {
        const amp = baseAmp * (1 - layer * 0.16);
        const freq = 0.0085 + layer * 0.0024 + (m.brightness / 100) * 0.004 - (m.warmth / 100) * 0.002 + (m.wildness / 100) * 0.003;
        const yBase = height * (0.47 + layer * 0.065);
        const phase = t * phaseSpeed * (layer % 2 === 0 ? 1 : -0.72) + layer * 1.4 + seedNum * 0.1;
        const layerColor = layerColors[layer % layerColors.length];
        const alpha = (layer === 0 ? 0.72 : 0.28 - layer * 0.045) + level * 0.15;
        const lineColor = layer === 0 ? accent : layerColor;

        ctx.beginPath();
        for (let x = -20; x <= width + 20; x += 6) {
          const mod = Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.53 - phase * 0.8 + layer) * amp * 0.38;
          const pinch = 0.72 + 0.28 * Math.sin((x / Math.max(1, width)) * Math.PI);
          const y = yBase + mod * pinch;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexToRgba(lineColor, alpha);
        ctx.lineWidth = layer === 0 ? 2.6 : 1.3;
        ctx.shadowColor = hexToRgba(lineColor, layer === 0 ? 0.7 : 0.35);
        ctx.shadowBlur = layer === 0 ? 18 : 8;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (layer === 0) {
          // Soft filled body beneath the main ribbon.
          ctx.lineTo(width + 20, height + 20);
          ctx.lineTo(-20, height + 20);
          ctx.closePath();
          const fill = ctx.createLinearGradient(0, yBase - amp, 0, height);
          fill.addColorStop(0, hexToRgba(accent, 0.14 + level * 0.08));
          fill.addColorStop(1, hexToRgba(accent, 0));
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }

      // Tiny bottom frequency bars (reactive when audio is playing).
      const barCount = Math.max(18, Math.floor(width / 22));
      const barW = (width - 40) / barCount;
      for (let i = 0; i < barCount; i += 1) {
        const env = 0.5 + 0.5 * Math.sin(i * 1.9 + seedNum);
        const energy = env * (0.25 + (m.brightness / 100) * 0.35 + (m.punch / 100) * 0.2 + level * 2.6);
        const barH = Math.min(height * 0.16, 2 + energy * 22 * (0.6 + 0.4 * Math.abs(Math.sin(t * 1.6 + i * 0.7))));
        ctx.fillStyle = hexToRgba(accent, 0.12 + energy * 0.2);
        ctx.beginPath();
        ctx.roundRect(20 + i * barW, height - 12 - barH, Math.max(2, barW - 3.5), barH, 2);
        ctx.fill();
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
