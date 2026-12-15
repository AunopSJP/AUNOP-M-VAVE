import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Kanit, Noto_Sans_Thai } from 'next/font/google';
import './globals.css';

const display = Kanit({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-kanit',
  display: 'swap',
});

const sans = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-thai',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Keywave Studio — เรียนเล่นดนตรีและทำเพลงบน SMK-25 II',
  description:
    'สตูดิโอเรียนดนตรีและทำเพลงสำหรับมือใหม่บน M-VAVE SMK-25 II: ฝึกเล่นเพลงทีละคอร์ด ปรับเสียงง่าย ๆ ทำเพลงจากคลิปสีสัน โหมดพิเศษ The Weeknd ผู้ช่วย AI และบริดจ์ MCP ในเครื่อง',
};

export const viewport: Viewport = {
  themeColor: '#0B0E12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
