import React from 'react';

export type IconName =
  | 'learn'
  | 'lab'
  | 'studio'
  | 'coach'
  | 'keyboard'
  | 'help'
  | 'play'
  | 'pause'
  | 'stop'
  | 'skipBack'
  | 'repeat'
  | 'record'
  | 'download'
  | 'search'
  | 'upload'
  | 'link'
  | 'sparkles'
  | 'arrowRight'
  | 'arrowLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'x'
  | 'check'
  | 'chevronDown'
  | 'chevronUp'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'flame'
  | 'sun'
  | 'orbit'
  | 'cassette'
  | 'bolt'
  | 'sparkle'
  | 'waves'
  | 'volume'
  | 'drums'
  | 'bass'
  | 'chords'
  | 'lead'
  | 'pad'
  | 'pluck'
  | 'mic'
  | 'clock'
  | 'lock'
  | 'wand'
  | 'message'
  | 'copy'
  | 'refresh'
  | 'plug'
  | 'info'
  | 'star'
  | 'ear'
  | 'loop'
  | 'wait'
  | 'sliders'
  | 'grid'
  | 'route';

const PATHS: Record<IconName, React.ReactNode> = {
  learn: (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>
  ),
  lab: (
    <>
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
      <path d="M1 14h6M9 8h6M17 16h6" />
    </>
  ),
  studio: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  coach: (
    <>
      <path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
      <path d="M12 6.5 12.8 8.7 15 9.5 12.8 10.3 12 12.5 11.2 10.3 9 9.5 11.2 8.7z" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <path d="M7 5.5v7M10.5 5.5v7M13.5 5.5v7M17 5.5v7M2.5 12.5h19" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.2 9a2.9 2.9 0 0 1 5.6 1c0 2-2.8 2.3-2.8 4" />
      <path d="M12 17.5h.01" />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  skipBack: (
    <>
      <path d="M6 5v14" />
      <path d="M19 5 9 12l10 7z" fill="currentColor" stroke="none" />
    </>
  ),
  repeat: (
    <>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  record: <circle cx="12" cy="12" r="6" fill="currentColor" stroke="none" />,
  download: (
    <>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 20h16" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M20 12H5" />
      <path d="m11 6-6 6 6 6" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 20V5" />
      <path d="m6 11 6-6 6 6" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M12 4v15" />
      <path d="m6 13 6 6 6-6" />
    </>
  ),
  x: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronUp: <path d="m6 15 6-6 6 6" />,
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  flame: (
    <>
      <path d="M12 22c4 0 7-2.7 7-7 0-3.5-2.2-6.2-5.3-9.5-.6 2-1.8 3.3-3.2 3.8C10 6.8 8.7 4.8 8 3c-.8 3.3-3 5.6-3 10 0 5.2 3 9 7 9z" />
      <path d="M12 18c1.7 0 3-1.2 3-3 0-1.5-1-2.5-2.5-4-1 1.6-3.5 2.6-3.5 5 0 1.3 1.2 2 3 2z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </>
  ),
  orbit: (
    <>
      <circle cx="12" cy="12" r="3" />
      <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)" />
      <circle cx="20.2" cy="8.2" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  cassette: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="8" cy="12" r="2.2" />
      <circle cx="16" cy="12" r="2.2" />
      <path d="M8 14.2h8M6 18v2M18 18v2" />
    </>
  ),
  bolt: <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" />,
  sparkle: (
    <>
      <path d="m12 2.5 2.3 6.7 6.7 2.3-6.7 2.3L12 20.5l-2.3-6.7L3 11.5l6.7-2.3z" />
    </>
  ),
  waves: (
    <>
      <path d="M2 8c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3" />
      <path d="M2 14c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3" />
      <path d="M2 20c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3l4.5-4v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12" />
    </>
  ),
  drums: (
    <>
      <ellipse cx="12" cy="8.5" rx="8.5" ry="3.8" />
      <path d="M3.5 8.5v7c0 2.1 3.8 3.8 8.5 3.8s8.5-1.7 8.5-3.8v-7" />
      <path d="M8 12v6.6M16 12v6.6" />
    </>
  ),
  bass: (
    <>
      <path d="M4.5 14v-4a1.5 1.5 0 0 1 1.5-1.5h2.5L12 4.5v15l-3.5-4H6a1.5 1.5 0 0 1-1.5-1.5z" />
      <path d="M15.5 9.5a4 4 0 0 1 0 5M18.5 7a7.5 7.5 0 0 1 0 10" />
    </>
  ),
  chords: (
    <>
      <path d="M9 18V6l11-2v12" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>
  ),
  lead: (
    <>
      <path d="M3 14c2-6 4-6 6 0s4 6 6 0 4-6 6 0" />
      <path d="M3 19h18" />
    </>
  ),
  pad: (
    <>
      <path d="M4 15c0-5 3.6-9 8-9s8 4 8 9" />
      <path d="M2.5 15h19M6 19h12" />
    </>
  ),
  pluck: (
    <>
      <path d="M4 18V8M9 18V4M14 18v-7M19 18V6" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2.5" />
    </>
  ),
  wand: (
    <>
      <path d="M15 4V2M15 10V8M11.5 6h-2M20.5 6h-2M18 3.5l1.4-1.4M18 8.5l1.4 1.4M12 3.5 10.6 2.1" />
      <path d="M3 21 14.5 9.5" />
    </>
  ),
  message: <path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L3 9" />
      <path d="M3 4v5h5" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L21 15" />
      <path d="M21 20v-5h-5" />
    </>
  ),
  plug: (
    <>
      <path d="M9 2v5M15 2v5M6 7h12v3a6 6 0 0 1-12 0zM12 16v6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 11v6M12 7.5h.01" />
    </>
  ),
  star: <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z" />,
  ear: (
    <>
      <path d="M6 9a6.5 6.5 0 1 1 12.5 2.2c-.8 2-2.7 3.1-4.2 4.3-1.2 1-1.8 2-1.8 3.5a2.5 2.5 0 0 1-5 0" />
      <path d="M9.5 9.5a2.7 2.7 0 0 1 5.2 1c0 1.5-1.6 2.1-2.2 3.3" />
    </>
  ),
  loop: (
    <>
      <path d="M17 2.5 21 7l-4 4.5" />
      <path d="M3 11V9a2 2 0 0 1 2-2h16" />
      <path d="M7 21.5 3 17l4-4.5" />
      <path d="M21 13v2a2 2 0 0 1-2 2H3" />
    </>
  ),
  wait: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
      <path d="M1 14h6M9 8h6M17 16h6" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  strokeWidth = 1.8,
  className,
  filled = false,
  style,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  filled?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1" width="38" height="38" rx="12" fill="#D6FF63" />
      <rect x="1" y="1" width="38" height="38" rx="12" stroke="rgba(255,255,255,.25)" strokeWidth="1" />
      <path
        d="M9 23.5c2.6 0 3.2-8 5.8-8s3 13 5.8 13 3.2-17 6-17 3 12.5 4.8 12.5"
        stroke="#0B0E08"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="31.4" cy="24" r="2.1" fill="#0B0E08" />
    </svg>
  );
}
