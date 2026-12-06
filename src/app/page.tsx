import Link from 'next/link';
import Hero from '@/components/landing/Hero';
import TimeScene from '@/components/landing/TimeScene';
import Reveal from '@/components/landing/Reveal';
import { CountUp, Countdown } from '@/components/landing/Counters';
import StoryCard from '@/components/StoryCard';
import TogetherPreview from '@/components/community/TogetherPreview';
import Social from '@/components/Social';
import Swatch from '@/components/Swatch';
import { fabric } from '@/lib/fabrics';
import { NEXT_OPEN, openLabel, stories, STATS } from '@/lib/data';
import { nth, photo } from '@/lib/photos';

const sizes = [
  { n: 1, name: '패브릭 바구니', line: '차마 못 버린 단 한 벌', f: 2, photo: 'sizes/basket' },
  { n: 3, name: '복주머니', line: '명절마다 꺼내 보는 세 벌', f: 14, photo: 'sizes/pouch' },
  { n: 7, name: '작은 담요', line: '신생아 시절의 일곱 벌', f: 0, photo: 'sizes/blanket-small' },
  { n: 17, name: '큰 담요', line: '첫 사계절의 열일곱 벌', f: 7, photo: 'sizes/blanket-large' },
];

const demoCells = [0, 5, 7, 2, 11, 3, 14, 1, 9];

export default function Home() {
  return (
    <>
      <Hero />
      <TimeScene photos={Array.from({ length: 12 }, (_, i) => photo(nth('scene', i)))} />

      {/* 마음을 건네는 문장 */}
      <section className="lp-words">
        <div className="wrap">
          <Reveal><p className="lp-word">버리려고 꺼냈다가,<br />다시 곱게 개어 넣은 옷이 있지요.</p></Reveal>
          <Reveal delay={120}><p className="lp-word">그건 옷이 아니라<br /><em>그 옷을 입던 아이의 시간</em>이니까요.</p></Reveal>
          <Reveal delay={240}><p className="lp-word">리뮤는 그 시간을, 서랍 속이 아니라<br />매일 덮고 안는 자리로 돌려드려요.</p></Reveal>
        </div>
      </section>

      {/* 숫자 */}
      <section className="lp-stats">
        <div className="wrap lp-stats-in">
          <Reveal className="lp-stat"><b><CountUp to={STATS.reviews} /></b><span>상자를 연 날 남겨 주신 이야기</span></Reveal>
          <Reveal className="lp-stat" delay={120}><b><CountUp to={STATS.rating} decimals={1} /></b><span>받아 본 분들의 평균 별점 (5점 만점)</span></Reveal>
          <Reveal className="lp-stat" delay={240}><b><CountUp to={STATS.fans} /></b><span>다음 바느질을 기다리는 분들</span></Reveal>
        </div>
        <p className="wrap small muted lp-stats-note">네이버 스마트스토어 리뷰 수 · 평점 · 관심고객 수 기준</p>
      </section>

      {/* 옷장 편지 */}
      <section className="section lp-letters">
        <div className="wrap stack" style={{ gap: 10 }}>
          <Reveal><h2>상자를 여는 순간, 그날이 돌아와요</h2></Reveal>
          <Reveal delay={100}><p className="lead">옷을 맡겨 주신 분들이 받은 날 남겨 주신 옷장 편지예요.</p></Reveal>
        </div>
        <div className="lp-marquee" aria-label="옷장 편지 모음">
          <div className="lp-marquee-track">
            {[...stories, ...stories].map((s, i) => (
              <div key={i} className="lp-marquee-item" aria-hidden={i >= stories.length}><StoryCard s={s} n={(i % stories.length) + 1} /></div>
            ))}
          </div>
        </div>
        <div className="wrap"><Link href="/stories" className="btn btn-line">편지 더 읽기</Link></div>
      </section>

      {/* 자랑방 미리보기 */}
      <section className="section">
        <div className="wrap stack" style={{ gap: 24 }}>
          <Reveal className="stack" style={{ gap: 10 }}>
            <p className="lp-eyebrow">자랑방</p>
            <h2>지금, 우리 집에 온 리뮤</h2>
            <p className="lead">리뮤를 받은 가족들이 직접 올려 주신 사진이에요. 우리 집 이야기도 들려주세요.</p>
          </Reveal>
          <TogetherPreview />
          <Link href="/together" className="btn btn-line" style={{ justifySelf: 'start' }}>자랑방 구경하기</Link>
        </div>
      </section>

      {/* 미리 지어 보기 */}
      <section className="section">
        <div className="wrap two" style={{ alignItems: 'center' }}>
          <Reveal className="stack" style={{ gap: 14 }}>
            <h2>맡기기 전에, 우리 아이 옷으로 먼저 지어 보세요</h2>
            <p className="lead">
              옷 사진을 올리고 좋아하는 무늬를 직접 오려 보세요. 조각을 놓는 대로 담요가 지어지고,
              손끝으로 돌려 가며 입체로 볼 수 있어요.
            </p>
            <ul className="lp-points">
              <li>옷 호수에 맞춰 조각의 실제 크기를 가늠해요</li>
              <li>담요는 펼쳐서도, 걸쳐서도 볼 수 있어요</li>
              <li>사진은 기기 밖으로 나가지 않아요</li>
            </ul>
            <Link href="/studio" className="btn" style={{ justifySelf: 'start', marginTop: 6 }}>미리 지어 보기</Link>
          </Reveal>
          <Reveal delay={150}>
            <div className="lp-demo" aria-hidden>
              <div className="lp-demo-photo">
                <span className="ts-cloth lp-demo-cloth" style={fabric(5)} />
                <span className="lp-demo-cut" />
              </div>
              <svg className="lp-demo-arrow" viewBox="0 0 60 24"><path d="M2 12 H52 M44 4 L54 12 L44 20" /></svg>
              <div className="lp-demo-quilt">
                {demoCells.map((f, i) => <span key={i} style={{ ...fabric(f), ['--i' as string]: i }} />)}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 옷 수 */}
      <section className="section">
        <div className="wrap stack" style={{ gap: 28 }}>
          <Reveal className="stack" style={{ gap: 10 }}>
            <h2>남겨 둔 옷이 몇 벌인가요?</h2>
            <p className="lead">단 한 벌이어도 괜찮아요. 가진 옷의 수만큼, 간직하는 방법이 있어요.</p>
          </Reveal>
          <div className="products" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16 }}>
            {sizes.map((s, i) => (
              <Reveal key={s.n} delay={i * 90}>
                <Link href="/collection" style={{ textDecoration: 'none' }} className="product lp-size">
                  <Swatch i={s.f} photo={s.photo} style={{ aspectRatio: '1', borderRadius: 10 }} />
                  <div className="product-meta"><b>{s.n}벌</b><span className="muted small">{s.name}</span></div>
                  <span className="small muted">{s.line}</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 과정 */}
      <section className="section">
        <div className="wrap two">
          <Reveal className="stack" style={{ gap: 12, alignContent: 'start' }}>
            <h2>옷과 함께, 그날의 이야기도 보내 주세요</h2>
            <p className="lead">“이 옷 입고 처음 웃었어요.” 그 한 줄이 조각의 자리를 정해요. 예약부터 손편지가 담긴 상자를 여는 날까지, 한 달 남짓의 여정이에요.</p>
            <Link href="/how" className="btn btn-line" style={{ justifySelf: 'start', marginTop: 8 }}>맡기는 방법 보기</Link>
          </Reveal>
          <ol className="steps">
            <li><h3>예약하기</h3><p className="muted">한 달에 한 번, 손이 닿는 만큼만 받아요.</p></li>
            <li><h3>옷과 사연 보내기</h3><p className="muted">세탁한 옷에 그날의 메모를 함께 넣어 주세요.</p></li>
            <li><h3>작업 일지로 지켜보기</h3><p className="muted">재단과 바느질 사진을 단계마다 올려 드려요.</p></li>
            <li><h3>상자를 여는 날</h3><p className="muted">완성품과 작가의 손편지가 함께 도착합니다.</p></li>
          </ol>
        </div>
      </section>

      {/* 마지막 초대 */}
      <section className="lp-final">
        <div className="wrap lp-final-in">
          <Reveal><p className="lp-eyebrow">다음 바느질 자리 · {NEXT_OPEN.slots}자리</p></Reveal>
          <Reveal delay={100}><h2>아이는 다시 작아지지 않지만,<br />그날은 곁에 둘 수 있어요.</h2></Reveal>
          <Reveal delay={200}><p className="lp-final-date">{openLabel()}에 열려요</p></Reveal>
          <Reveal delay={280}><Countdown /></Reveal>
          <Reveal delay={360} className="lp-cta" style={{ justifyContent: 'center' }}>
            <Link className="btn btn-cotton" href="/reserve">오픈 알림 받기</Link>
            <Link className="btn btn-ghost" href="/studio">먼저 미리 지어 보기</Link>
          </Reveal>
          <Reveal delay={440}><Social className="social-dark" /></Reveal>
        </div>
      </section>
    </>
  );
}
