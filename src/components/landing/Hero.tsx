import Link from 'next/link';
import { nth, photoOr } from '@/lib/photos';

// 첫 화면: 천 조각들이 느리게 떠다니고, 바늘이 실을 끌며 한 줄을 꿰맵니다.
// 조각의 위치·속도는 고정값이라 서버와 브라우저 렌더가 같습니다.
const floats = [
  { f: 0, x: 6, y: 14, s: 86, r: -12, t: 15 }, { f: 5, x: 84, y: 10, s: 104, r: 9, t: 18 },
  { f: 7, x: 14, y: 68, s: 112, r: 8, t: 20 }, { f: 2, x: 78, y: 64, s: 92, r: -10, t: 16 },
  { f: 11, x: 44, y: 4, s: 58, r: 14, t: 14 }, { f: 3, x: 92, y: 40, s: 64, r: -6, t: 19 },
  { f: 14, x: 1, y: 42, s: 60, r: 11, t: 17 }, { f: 9, x: 60, y: 84, s: 70, r: -14, t: 21 },
  { f: 1, x: 30, y: 86, s: 54, r: 6, t: 15 }, { f: 12, x: 68, y: 2, s: 48, r: -8, t: 22 },
];

const THREAD = 'M-20 70 C 120 10, 220 120, 360 64 S 560 6, 660 66 S 800 128, 900 60 S 1080 4, 1220 58';

export default function Hero() {
  const title = [['옷은', '작아져도,'], ['그날은', '그대로.']];
  let w = 0;
  return (
    <section className="lp-hero">
      <div className="lp-floats" aria-hidden>
        {floats.map((p, i) => (
          <span
            key={i}
            className="lp-float"
            style={{ ...photoOr(nth('hero', i), p.f), left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, ['--r' as string]: `${p.r}deg`, ['--t' as string]: `${p.t}s`, ['--i' as string]: i }}
          />
        ))}
      </div>

      <div className="wrap lp-hero-in">
        <p className="lp-eyebrow">아기옷 리메이크 작업실 · 리뮤아틀리에</p>
        <h1 className="lp-title">
          {title.map((line, li) => (
            <span className="line" key={li}>
              {line.map((word) => (
                <span className="word" key={word} style={{ ['--w' as string]: w++ }}>{word}</span>
              ))}
            </span>
          ))}
        </h1>

        <svg className="lp-thread" viewBox="0 0 1200 130" preserveAspectRatio="xMidYMid meet" aria-hidden>
          <path id="lp-thread-path" d={THREAD} pathLength={1} className="lp-thread-line" />
          <g className="lp-needle">
            <path d="M0 0 L-46 -2.4 Q-50 0 -46 2.4 Z" fill="#8b90ad" />
            <ellipse cx="-40" cy="0" rx="3.4" ry="1" fill="#fffdf8" />
            <animateMotion dur="3.4s" begin="0.7s" fill="freeze" rotate="auto" calcMode="linear" keyPoints="0;1" keyTimes="0;1">
              <mpath href="#lp-thread-path" />
            </animateMotion>
          </g>
        </svg>

        <p className="lp-sub">
          처음 집에 오던 날의 배냇저고리, 걸음마를 떼던 날의 내복.
          차마 버리지 못한 그 옷들을 한 땀씩 이어, 다시 안을 수 있는 온기로 지어 드려요.
        </p>
        <div className="lp-cta">
          <Link className="btn" href="/studio">우리 아이 옷으로 미리 지어 보기</Link>
          <Link className="btn btn-line" href="/reserve">다음 바느질 알림 받기</Link>
        </div>
      </div>

      <div className="lp-blocks" aria-hidden>
        <span className="b1"><i /><i /></span>
        <span className="b2" />
        <span className="b3" />
        <span className="b4" />
      </div>
    </section>
  );
}
