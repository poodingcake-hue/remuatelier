import Link from 'next/link';
import Swatch from '@/components/Swatch';
import Reveal from '@/components/landing/Reveal';

export const metadata = { title: '이야기' };

const values = [
  { t: '기억', b: '옷 한 조각이 그날의 장면이에요. 애먹이던 똑딱이, 자꾸 풀리던 리본, 이유식 얼룩까지. 지우지 않고 이야기로 남깁니다.', f: 1 },
  { t: '온기', b: '서랍 속에 넣어 두는 추억보다, 오늘 밤 아이가 덮고 안는 물건을 지어요. 매일 닿아야 기억도 따뜻하니까요.', f: 6 },
  { t: '손', b: '한 벌씩 받아 한 장씩 꿰매요. 남의 아이 옷이 아니라 한 가족의 시간이라, 한 달에 손이 닿는 만큼만 받습니다.', f: 8 },
  { t: '이어짐', b: '오늘의 담요는 동생에게 이어지고, 언젠가 다 자란 아이에게 건네는 선물이 됩니다. “네가 이만했단다” 하고요.', f: 10 },
];

export default function About() {
  return (
    <>
      <section className="wrap page-head">
        <h1>옷은 작아져도, 그날은 그대로</h1>
        <p className="lead">리뮤(REMU)는 다시(Re) 쓰이는 무늬(Mu)라는 뜻을 담았어요.</p>
      </section>

      <section className="section">
        <div className="wrap two">
          <div className="prose">
            <p>
              {/* TODO: 작가님이 직접 쓰는 시작 이야기로 교체 */}
              아이가 자라는 속도만큼 옷장은 빠르게 차올라요. 몇 번 입히지도 못하고 작아진 배냇저고리, 처음 걸음마를 뗀 날 입었던 내복.
              옷장을 정리하다 그 옷들 앞에서 한참을 앉아 있던 날, 이 일을 시작했습니다. 버리자니 미안하고 두자니 짐이 되는 옷이 아니라,
              아이의 가장 작았던 시간이라는 걸 알았으니까요.
            </p>
            <p>
              리뮤아틀리에는 그 옷들을 다시 아이 곁으로 돌려보내는 작은 작업실이에요.
              보내 주신 옷의 무늬를 하나하나 펼쳐 놓고, 함께 온 사연을 읽고, 어떤 조각이 어디에 놓일지 오래 고민한 뒤에야 가위를 듭니다.
              한 번 자르면 되돌릴 수 없는, 세상에 한 벌뿐인 옷이니까요.
            </p>
          </div>
          <Swatch i={13} style={{ aspectRatio: '4 / 3', borderRadius: 14 }} />
        </div>
      </section>

      <section className="quote-band">
        <div className="wrap">
          <Reveal>
            <p>아이는 그 시절을 기억하지 못해요.<br />그래서 엄마가, 대신 간직해 두는 거예요.</p>
          </Reveal>
        </div>
      </section>

      <section className="section" style={{ borderTop: 0 }}>
        <div className="wrap stack" style={{ gap: 28 }}>
          <h2>작업대 위에서 지키는 것</h2>
          <div className="products">
            {values.map((v) => (
              <div key={v.t} className="stack" style={{ gap: 10 }}>
                <Swatch i={v.f} style={{ height: 10, borderRadius: 5 }} />
                <h3>{v.t}</h3>
                <p className="muted">{v.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap stack" style={{ gap: 16, justifyItems: 'start' }}>
          <h2>옷장 속 그 옷, 어떤 모습이 될지 먼저 보세요</h2>
          <p className="lead">사진 한 장이면 우리 아이 옷으로 담요를 미리 지어 볼 수 있어요.</p>
          <Link href="/studio" className="btn">미리 지어 보기</Link>
        </div>
      </section>
    </>
  );
}
