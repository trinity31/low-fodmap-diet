import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: '포드맵 — 나에게 맞는 저포드맵 한 끼',
  description: '재료 목록을 바탕으로 한 끼 메뉴와 1인분 레시피를 고르는 모바일 웹앱 프로토타입',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
