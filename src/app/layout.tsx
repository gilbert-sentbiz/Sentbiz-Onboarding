import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '센트비즈 계약 온보딩',
  description: '계약 서류 제출 및 온보딩 플랫폼',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
