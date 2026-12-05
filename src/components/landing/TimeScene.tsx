'use client';
import { useEffect, useRef, useState } from 'react';
import { fabric } from '@/lib/fabrics';

// 스크롤에 따라 옷이 걸리고 → 작아지고 → 조각으로 오려지고 → 한 장의 담요로 꿰매어지는 장면.
const FABRICS = [0, 5, 2, 7, 11, 3, 14, 1, 9, 12, 8, 6];
const TILT = [-7, 5, -4, 8, -6, 4, 6, -8, 3, -5, 7, -3];
const TAGS: Record<number, string> = { 0: '처음 집에 오던 날', 3: '백일', 7: '뒤집기 성공한 날', 10: '첫 걸음마' };

const CAPTIONS = [
  { h: '옷장에는 옷이 아니라, 날들이 걸려 있어요.', p: '조리원을 나서던 날의 배냇저고리, 백일 사진 속 그 옷. 한 벌 한 벌이 그날의 장면이에요.' },
  { h: '아이는 매일 자라고, 옷은 금세 작아져요.', p: '언제 이렇게 컸을까. 옷을 개다 말고 한참 들여다본 적, 있으시죠.' },
  { h: '버리기엔 미안하고, 두기엔 아까운 그 옷에서', p: '가장 예쁜 무늬를, 가장 많이 안아 주던 자리를 한 조각씩 오려요.' },
  { h: '한 땀씩 이어, 다시 안을 수 있는 온기로.', p: '지나간 계절들이 한 장의 담요가 됩니다. 오늘 밤 아이가 덮고 잘 수 있도록.' },
];

export default function TimeScene({ photos = [] }: { photos?: (string | null)[] }) {
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      el.style.setProperty('--p', p.toFixed(4));
      setStage(Math.min(3, Math.floor(p * 4.2)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section ref={ref} className="ts" data-stage={stage} aria-label="옷이 담요가 되기까지">
      <div className="ts-sticky">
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

        <div className="ts-progress" aria-hidden><span /></div>
      </div>
    </section>
  );
}
