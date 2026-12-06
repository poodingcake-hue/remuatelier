import type { Metadata } from 'next';
import Link from 'next/link';
import CommunityAdmin from '@/components/community/CommunityAdmin';

export const metadata: Metadata = { title: '자랑방 관리', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="wrap stack" style={{ gap: 20 }}>
        <Link href="/admin" className="small">← 홈페이지 사진 관리로</Link>
        <CommunityAdmin />
      </div>
    </section>
  );
}
