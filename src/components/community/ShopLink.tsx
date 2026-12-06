'use client';
import { storeItem } from '@/lib/data';

/** 작품 이름 → 스마트스토어 상품 페이지 (새 창) */
export default function ShopLink({ item, big }: { item: string; big?: boolean }) {
  const s = storeItem(item);
  if (big) {
    return (
      <a className="cm-shop-big" href={s.url} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>
        <span className="cm-shop-emoji" aria-hidden>{s.emoji}</span>
        <span className="cm-shop-txt">
          <b>{s.known ? `${s.label}, 우리 아이 옷으로도` : '리뮤 작품, 우리 아이 옷으로도'}</b>
          <span>스마트스토어에서 보기 · 주문하기</span>
        </span>
        <span className="cm-shop-arrow" aria-hidden>→</span>
      </a>
    );
  }
  return (
    <a className="cm-shop" href={s.url} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}
      aria-label={`${s.label} 스마트스토어에서 보기 (새 창)`}>
      <span aria-hidden>{s.emoji}</span>{s.label}<span className="cm-shop-go" aria-hidden>›</span>
    </a>
  );
}
