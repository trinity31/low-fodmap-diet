import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: '속편한끼 — 나에게 맞는 저포드맵 한 끼',
  description: '속편한끼, 재료 목록을 바탕으로 나에게 맞는 저포드맵 한 끼 메뉴와 1인분 레시피를 골라보세요.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
