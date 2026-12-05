import type { Metadata } from 'next';
import PhotoAdmin from '@/components/admin/PhotoAdmin';

export const metadata: Metadata = { title: '사진 관리', robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="wrap"><PhotoAdmin /></div>
    </section>
  );
}
