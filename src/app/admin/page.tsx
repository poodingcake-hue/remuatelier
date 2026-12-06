import type { Metadata } from 'next';
import Link from 'next/link';
import PhotoAdmin from '@/components/admin/PhotoAdmin';

export const metadata: Metadata = { title: '사진 관리', robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="wrap stack" style={{ gap: 20 }}>
        <Link href="/admin/community" className="small">자랑방 관리 (승인·숨기기) →</Link>
        <PhotoAdmin />
      </div>
    </section>
  );
}
