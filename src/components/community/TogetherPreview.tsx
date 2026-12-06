'use client';
import dynamic from 'next/dynamic';

// 홈페이지 첫 로딩을 가볍게: 자랑방 미리보기는 화면이 뜬 뒤에 불러옵니다.
const Together = dynamic(() => import('./Together'), {
  ssr: false,
  loading: () => <div className="cm-grid" aria-busy>{Array.from({ length: 3 }, (_, i) => <div key={i} className="cm-card cm-skel" />)}</div>,
});

export default function TogetherPreview() {
  return <Together limit={6} compact />;
}
