import Swatch from '@/components/Swatch';
import ClothesCalculator from '@/components/ClothesCalculator';
import { products, productUrl, won, STORE_URL } from '@/lib/data';

export const metadata = { title: '작품' };

export default function Collection() {
  return (
    <>
      <section className="wrap page-head">
        <h1>세상에 한 벌뿐인 옷으로, 세상에 하나뿐인 것을</h1>
        <p className="lead">모든 작품은 보내 주신 옷으로만 지어요. 그래서 같은 담요는 어디에도 없고, 그 안의 계절은 오직 한 아이의 것입니다.</p>
      </section>

      <section className="section">
        <div className="wrap two">
          <div className="stack" style={{ gap: 12 }}>
            <h2>남겨 둔 옷은 몇 벌인가요?</h2>
            <p className="muted">차마 버리지 못한 옷의 수만큼 막대를 움직여 보세요. 단 한 벌이어도 간직할 방법이 있어요.</p>
          </div>
          <ClothesCalculator />
        </div>
      </section>

      <section className="section">
        <div className="wrap products">
          {products.map((p) => (
            <article key={p.id} className="product">
              <Swatch i={p.fabric} />
              <div className="product-meta">
                <b>{p.name}</b>
                <span className={p.open ? 'chip' : 'chip chip-closed'}>{p.open ? '주문 가능' : '다음 오픈 대기'}</span>
              </div>
              <p className="muted small">{p.clothes ? `옷 ${p.clothes}벌` : p.clothesNote} · {won(p.price)}</p>
              <p className="muted">{p.desc}</p>
              {p.no && <a className="small" href={productUrl(p.no)} target="_blank" rel="noopener">스마트스토어에서 보기 ›</a>}
            </article>
          ))}
        </div>
        <div className="wrap" style={{ marginTop: 32 }}>
          <p className="small muted">가격은 스마트스토어 할인가 기준이며 바뀔 수 있어요. <a href={STORE_URL} target="_blank" rel="noreferrer">스토어에서 확인하기</a></p>
        </div>
      </section>
    </>
  );
}
