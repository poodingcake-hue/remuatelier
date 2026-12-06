import type { Metadata } from 'next';
import Together from '@/components/community/Together';

export const metadata: Metadata = { title: '자랑방', description: '리뮤를 받은 가족들이 들려주는 우리 집 이야기' };

export default function TogetherPage() {
  return (
    <>
      <section className="wrap page-head">
        <p className="lp-eyebrow">자랑방</p>
        <h1>우리 집에 온 리뮤</h1>
        <p className="lead">작아진 옷이 다시 아이 곁으로 돌아온 날들을 모았어요. 마음을 누르고, 따뜻한 한마디를 남겨 주세요.</p>
      </section>
      <section className="section" style={{ paddingTop: 8 }}>
        <div className="wrap"><Together /></div>
      </section>
    </>
  );
}
