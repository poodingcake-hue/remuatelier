import Studio from '@/components/studio/Studio';

export const metadata = { title: '미리 만들어 보기' };

export default function StudioPage() {
  return (
    <>
      <section className="wrap page-head">
        <h1>우리 아이 옷으로, 먼저 지어 보세요</h1>
        <p className="lead">옷 사진을 올리고, 간직하고 싶은 무늬를 직접 오려 보세요. 조각을 놓는 대로 담요와 가방이 입체로 지어져요.</p>
      </section>
      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap"><Studio /></div>
      </section>
    </>
  );
}
