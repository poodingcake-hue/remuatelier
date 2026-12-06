import type { Metadata, Viewport } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { photo } from '@/lib/photos';

// 로고: public/photos/brand/logo.(jpg|png) — 사진 관리(/admin)에서 올릴 수 있어요
const LOGO = photo('brand/logo');
// 브라우저 탭 아이콘: brand/icon 이 있으면 그것, 없으면 로고
const ICON = photo('brand/icon') ?? LOGO;

export const metadata: Metadata = {
  title: { default: '리뮤아틀리에 — 옷은 작아져도, 그날은 그대로', template: '%s · 리뮤아틀리에' },
  description: '차마 버리지 못한 아이 옷을 한 땀씩 이어, 다시 안을 수 있는 담요와 가방, 인형으로 지어 드리는 아기옷 리메이크 작업실.',
  ...(ICON ? { icons: { icon: ICON, apple: ICON } } : {}),
};

export const viewport: Viewport = { themeColor: '#fffdf8', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gowun+Batang:wght@400;700&display=swap" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <Header logo={LOGO} />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
