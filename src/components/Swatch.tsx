import type { CSSProperties } from 'react';
import { photoOr } from '@/lib/photos';

/** 바느질 점선이 들어간 천 조각. photo 이름의 사진이 있으면 사진을, 없으면 i번 천 무늬를 보여 줍니다. */
export default function Swatch({ i, photo, className = '', style }: { i: number; photo?: string; className?: string; style?: CSSProperties }) {
  const bg = photoOr(photo ?? '', i);
  return <div className={`fabric ${className}`} style={{ ...bg, ...style }} aria-hidden />;
}
