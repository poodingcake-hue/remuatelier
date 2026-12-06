'use client';
import { useEffect, useRef, useState } from 'react';
import { fabric } from '@/lib/fabrics';

// 릴스처럼 저절로 넘어가는 장면: 옷이 걸리고 → 작아지고 → 조각으로 오려지고 → 한 장의 담요로.
// 화면을 누르면 다음 장면, 왼쪽을 누르면 이전 장면, 꾹 누르고 있으면 멈춰요.
const FABRICS = [0, 5, 2, 7, 11, 3, 14, 1, 9, 12, 8, 6];
const TILT = [-7, 5, -4, 8, -6, 4, 6, -8, 3, -5, 7, -3];
const TAGS: Record<number, string> = { 0: '처음 집에 오던 날', 3: '백일', 7: '뒤집기 성공한 날', 10: '첫 걸음마' };

const CAPTIONS = [
  { h: '옷장에는 옷이 아니라, 날들이 걸려 있어요.', p: '조리원을 나서던 날의 배냇저고리, 백일 사진 속 그 옷. 한 벌 한 벌이 그날의 장면이에요.' },
  { h: '아이는 매일 자라고, 옷은 금세 작아져요.', p: '언제 이렇게 컸을까. 옷을 개다 말고 한참 들여다본 적, 있으시죠.' },
  { h: '버리기엔 미안하고, 두기엔 아까운 그 옷에서', p: '가장 예쁜 무늬를, 가장 많이 안아 주던 자리를 한 조각씩 오려요.' },
  { h: '한 땀씩 이어, 다시 안을 수 있는 온기로.', p: '지나간 계절들이 한 장의 담요가 됩니다. 오늘 밤 아이가 덮고 잘 수 있도록.' },
];

// 장면마다 머무는 시간 (밀리초). 마지막 담요 장면은 조금 더 오래 보여 줘요.
const DUR = [3600, 3200, 3400, 4600];

export default function TimeScene({ photos = [] }: { photos?: (string | null)[] }) {
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0); // 진행 막대 애니메이션을 다시 시작시키는 값

  // 화면에 보일 때만 재생 (릴스처럼)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || paused) return;
    // 움직임 줄이기 설정이면 저절로 넘기지 않고, 눌러서 넘겨요
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => { setStage((s) => (s + 1) % 4); setRound((r) => r + 1); }, DUR[stage]);
    return () => clearTimeout(t);
  }, [stage, visible, paused, round]);

  const go = (n: number) => { setStage((n + 4) % 4); setRound((r) => r + 1); };

  return (
    <section ref={ref} className="ts" data-stage={stage} data-playing={visible && !paused} aria-label="옷이 담요가 되기까지">
      <div
        className="ts-sticky"
        onPointerDown={() => setPaused(true)}
        onPointerUp={(e) => {
          setPaused(false);
          const r = e.currentTarget.getBoundingClientRect();
          go(e.clientX - r.left < r.width * 0.3 ? stage - 1 : stage + 1);
        }}
        onPointerLeave={() => setPaused(false)}
      >
        <div className="ts-bars" role="tablist" aria-label="장면">
          {DUR.map((d, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={stage === i}
              aria-label={`${i + 1}번째 장면`}
              className="ts-bar"
              data-state={i < stage ? 'done' : i === stage ? 'now' : 'next'}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => go(i)}
            >
              <span key={i === stage ? round : 'x'} style={{ animationDuration: `${d}ms` }} />
            </button>
          ))}
        </div>
        <div className="ts-caps">
          {CAPTIONS.map((c, i) => (
            <div key={i} className="ts-cap" data-on={stage === i} aria-hidden={stage !== i}>
              <h2>{c.h}</h2>
              <p>{c.p}</p>
            </div>
          ))}
        </div>

        <div className="ts-stage" aria-hidden>
          <svg className="ts-lines" viewBox="0 0 100 125" preserveAspectRatio="none">
            <path d="M0 15 Q50 21 100 15" /><path d="M0 47 Q50 53 100 47" />
          </svg>
          {FABRICS.map((f, i) => {
            const row = Math.floor(i / 6), col = i % 6;
            const gr = Math.floor(i / 3), gc = i % 3;
            return (
              <div
                key={i}
                className="ts-item"
                style={{
                  ['--hx' as string]: `${3.5 + col * 16}%`, ['--hy' as string]: `${row ? 49 : 17}%`,
                  ['--gx' as string]: `${17 + gc * 22}%`, ['--gy' as string]: `${13 + gr * 17.6}%`,
                  ['--r' as string]: `${TILT[i]}deg`, ['--i' as string]: i,
                }}
              >
                <span className="ts-cloth" style={photos[i] ? { background: `url("${photos[i]}") center / cover no-repeat, #efe7d6` } : fabric(f)} />
                {TAGS[i] && <span className="ts-tag">{TAGS[i]}</span>}
              </div>
            );
          })}
          <p className="ts-done">옷 열두 조각, 작은 담요 한 장</p>
        </div>

      </div>
    </section>
  );
}
