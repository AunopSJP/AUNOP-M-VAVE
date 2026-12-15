'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '@/lib/store';
import type { McpToolInfo } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Icon } from '../icons';
import { useCopyToClipboard } from '../ui';

const PROVIDERS = [
  { name: 'Claude', mark: 'Cl', color: '#FFAE72' },
  { name: 'ChatGPT', mark: 'Gp', color: '#7BF0C8' },
  { name: 'Gemini', mark: 'Ge', color: '#77E8FF' },
  { name: 'โมเดลในเครื่อง', mark: 'Ll', color: '#B8A1FF' },
];

const TOOL_PREVIEW: McpToolInfo[] = [
  { name: 'generate_progression', description: 'สร้างลำดับคอร์ดแล้วโหลดเข้าหน้าฝึกเล่น' },
  { name: 'load_into_learn', description: 'โหลดคอร์ดหรือเพลงที่อธิบายไว้เข้าหน้าฝึกเล่น' },
  { name: 'tweak_synth', description: 'หมุนปุ่มปรับเสียง 8 ตัวด้วยชื่อ ค่าตัวเลข หรือคำสั่งภาษาง่าย ๆ' },
  { name: 'create_preset', description: 'ออกแบบเสียงใหม่จากคำอธิบายในคลังเสียงซิน' },
  { name: 'add_bassline', description: 'เพิ่มไลน์เบสให้เข้ากับคอร์ดในห้องทำเพลง' },
  { name: 'set_groove', description: 'เปลี่ยนจังหวะกลอง: ซินธ์เวฟ ป็อป ฮิปฮอป หรือโลไฟล์' },
  { name: 'analyze_playing', description: 'วิเคราะห์โน้ต MIDI ที่กำลังเล่นและบอกชื่อคอร์ด' },
  { name: 'get_state', description: 'รายงานสถานะหน้าฝึกเล่น คลังเสียงซิน โหมด The Weeknd และห้องทำเพลง' },
  { name: 'set_one_finger_chord', description: 'เปิด/ปิดโหมดกดนิ้วเดียวเป็นคอร์ด (1-Finger Chord)' },
  { name: 'set_weeknd_preset', description: 'เลือกเสียง The Weeknd 8 แบบและสลับไปโหมด The Weeknd' },
  { name: 'set_weeknd_knobs', description: 'ปรับปุ่มเสียง The Weeknd ทั้ง 8 ตัวด้วยชื่อไทยหรือค่าตัวเลข' },
  { name: 'play_song_starter', description: 'เลือกท่อนเริ่มต้นในโหมด The Weeknd แล้วเล่นคอร์ดพร้อมไลน์เบส' },
];

export function McpHub() {
  const { mcp, mcpConnectTo, mcpDisconnect } = useApp();
  const [endpoint, setEndpoint] = useState(mcp.endpoint);
  const [copied, copy] = useCopyToClipboard();

  useEffect(() => {
    if (mcp.status === 'connected') setEndpoint(mcp.endpoint);
  }, [mcp.endpoint, mcp.status]);

  const connected = mcp.status === 'connected';
  const connecting = mcp.status === 'connecting';
  const tools = connected && mcp.tools.length > 0 ? mcp.tools : TOOL_PREVIEW;
  const statusInfo = connected
    ? { label: 'เชื่อมต่อแล้ว', color: '#D6FF63', pulse: true }
    : connecting
      ? { label: 'กำลังเชื่อมต่อ', color: '#77E8FF', pulse: true }
      : mcp.status === 'error'
        ? { label: 'ติดต่อไม่ได้', color: '#FF7D6B', pulse: false }
        : { label: 'บริดจ์ออฟไลน์', color: '#FFC56B', pulse: false };

  const handleConnect = () => {
    if (connected) return;
    void mcpConnectTo(endpoint);
  };

  return (
    <div className="flex min-h-0 flex-col gap-2.5">
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <span className="eyebrow" style={{ color: '#B8A1FF' }}>
            ศูนย์รวม AI หลายค่าย
          </span>
          <h2 className="mt-0.5 font-display text-[18px] font-semibold tracking-[-0.02em] text-paper">เชื่อม AI ของคุณเองผ่าน MCP</h2>
        </div>
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lavender/15 text-lavender">
          <Icon name="route" size={16} />
        </span>
      </div>

      <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2.5">
          {/* Providers */}
          <div className="grid grid-cols-2 gap-1.5">
            {PROVIDERS.map((provider) => (
              <div
                key={provider.name}
                className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.028] px-2.5 py-1.5"
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[8.5px] font-bold"
                  style={{ backgroundColor: `${provider.color}1c`, color: provider.color, boxShadow: `inset 0 0 0 1px ${provider.color}25` }}
                >
                  {provider.mark}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-semibold leading-tight text-paper">{provider.name}</span>
                  <span className="mt-0.5 flex items-center gap-1 font-mono text-[8px] font-medium tracking-[0.02em] text-faint">
                    <span className={cn('h-1 w-1 rounded-full', connected ? 'bg-acid' : 'bg-faint/60')} />
                    {connected ? 'พร้อมผ่าน MCP' : 'ผ่านบริดจ์ MCP'}
                  </span>
                </span>
              </div>
            ))}
          </div>

          {/* Bridge */}
          <div className="rounded-2xl border border-white/[0.08] bg-ink-900/55 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-paper">
                <Icon name="plug" size={13} className="text-lavender" />
                บริดจ์ Keywave MCP
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-[3px] font-mono text-[9px] font-semibold tracking-[0.02em]"
                style={{ borderColor: `${statusInfo.color}35`, backgroundColor: `${statusInfo.color}10`, color: statusInfo.color }}
              >
                <span
                  className={cn('h-1.5 w-1.5 rounded-full', statusInfo.pulse && 'animate-pulse')}
                  style={{ backgroundColor: statusInfo.color, boxShadow: `0 0 8px ${statusInfo.color}` }}
                />
                {statusInfo.label}
              </span>
            </div>

            <form
              className="mt-2.5 flex items-center gap-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                handleConnect();
              }}
            >
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">ที่อยู่บริดจ์ MCP</span>
                <Icon name="link" size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  value={endpoint}
                  onChange={(event) => setEndpoint(event.target.value)}
                  disabled={connected || connecting}
                  spellCheck={false}
                  placeholder="http://localhost:8787"
                  className="h-9 w-full rounded-lg border border-line bg-ink-950/70 pl-7 pr-2 font-mono text-[10.5px] text-paper placeholder:text-faint outline-none transition focus:border-lavender/45 focus:ring-2 focus:ring-lavender/15 disabled:opacity-65"
                />
              </label>
              {connected ? (
                <button
                  type="button"
                  onClick={mcpDisconnect}
                  className="h-9 shrink-0 rounded-lg border border-line-strong bg-ink-800 px-3 text-[11.5px] font-semibold text-muted transition hover:border-coral/40 hover:text-coral"
                >
                  ตัดการเชื่อมต่อ
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={connecting}
                  className="h-9 shrink-0 rounded-lg bg-lavender px-4 text-[12px] font-bold text-ink-950 transition hover:brightness-105 disabled:opacity-60"
                >
                  {connecting ? '…' : 'เชื่อมต่อ'}
                </button>
              )}
            </form>

            {connected ? (
              <div className="mt-2.5 rounded-xl border border-acid/20 bg-acid/[0.055] px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[10px] font-semibold text-acid">{mcp.serverName}</span>
                  <span className="shrink-0 font-mono text-[8.5px] text-faint">{mcp.protocolVersion}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  ใช้งานได้ {mcp.tools.length} เครื่องมือ AI ภายนอกสั่งงานหน้าฝึกเล่น คลังเสียงซิน ห้องทำเพลง โหมด The Weeknd และโหมดกดนิ้วเดียวเป็นคอร์ดได้ทันทีขณะเปิดแท็บนี้อยู่
                </p>
                <button
                  type="button"
                  onClick={() => copy(`${mcp.endpoint}/mcp`, 'mcp')}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-900/60 px-2 py-1 font-mono text-[9px] text-muted transition hover:border-acid/35 hover:text-paper"
                >
                  <Icon name={copied === 'mcp' ? 'check' : 'copy'} size={11} />
                  {copied === 'mcp' ? 'คัดลอกที่อยู่แล้ว' : `${mcp.endpoint}/mcp`}
                </button>
              </div>
            ) : (
              <div className="mt-2.5">
                <ol className="grid gap-1.5 text-[11px] leading-relaxed text-muted">
                  <li className="flex items-start gap-2">
                    <span className="mt-[1px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-mono text-[8px] font-bold text-paper">1</span>
                    <span>
                      เปิดบริดจ์ในโฟลเดอร์โปรเจกต์ด้วยคำสั่ง:
                      <button
                        type="button"
                        onClick={() => copy('npm run mcp', 'cmd')}
                        className="ml-1 inline-flex items-center gap-1 rounded-md border border-line bg-ink-950/70 px-1.5 py-[1px] font-mono text-[9.5px] text-electric transition hover:border-electric/40"
                      >
                        npm run mcp <Icon name={copied === 'cmd' ? 'check' : 'copy'} size={9} />
                      </button>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-[1px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-mono text-[8px] font-bold text-paper">2</span>
                    <span>กดปุ่มเชื่อมต่อด้านบน แล้วชี้ Claude, ChatGPT, Gemini หรือโมเดลในเครื่องมาที่ที่อยู่นี้</span>
                  </li>
                </ol>
                {mcp.error ? (
                  <p className="mt-2 rounded-lg border border-coral/20 bg-coral/[0.06] px-2.5 py-2 text-[11px] leading-snug text-coral/90">
                    {mcp.error}
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Exposed tools */}
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.022] p-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="eyebrow">เครื่องมือ MCP ที่เปิดให้ใช้</span>
            <span className="rounded-full border border-line bg-ink-900/60 px-1.5 py-[1px] font-mono text-[8px] font-semibold text-faint">
              {tools.length} เครื่องมือ
            </span>
          </div>
          <div className="mt-1.5 grid gap-0.5">
            {tools.map((tool) => (
              <div key={tool.name} className="group flex items-start gap-2 rounded-lg px-1.5 py-[5px] transition hover:bg-white/[0.035]">
                <span className="mt-[2px] flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] bg-lavender/12 text-lavender">
                  <Icon name="bolt" size={9} strokeWidth={2.2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-[9.5px] font-semibold leading-tight text-paper/90">{tool.name}</span>
                  <span className="mt-0.5 line-clamp-1 block text-[10px] leading-snug text-faint">{tool.description}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-1.5 flex items-start gap-1.5 px-1 text-[10px] leading-relaxed text-faint">
            <Icon name="info" size={10} className="mt-[2px] shrink-0" />
            AI ทุกตัวได้ความสามารถเท่ากับนอวา โมเดลบนคลาวด์เข้าถึงบริดจ์ในเครื่องได้ผ่านอุโมงค์ (tunnel)
          </p>
        </div>
      </div>
    </div>
  );
}
