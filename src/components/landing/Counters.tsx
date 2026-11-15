'use client';
import { useEffect, useRef, useState } from 'react';
import { openAt } from '@/lib/data';

/** 화면에 들어오면 0에서 목표 숫자까지 올라갑니다. */
export function CountUp({ to, decimals = 0 }: { to: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setV(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1600;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        setV(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{v.toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>;
}

/** 다음 예약 오픈까지 남은 시간 */
export function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(openAt() - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (left === null) return <div className="cd" aria-hidden />;
  if (left <= 0) return <p className="cd-open">지금 바느질 자리가 열려 있어요</p>;
  const s = Math.floor(left / 1000);
  const parts = [
    { n: Math.floor(s / 86400), l: '일' },
    { n: Math.floor((s % 86400) / 3600), l: '시간' },
    { n: Math.floor((s % 3600) / 60), l: '분' },
    { n: s % 60, l: '초' },
  ];
  return (
    <div className="cd" role="timer" aria-label={`다음 오픈까지 ${parts[0].n}일 ${parts[1].n}시간 ${parts[2].n}분`}>
      {parts.map((p) => (
        <div key={p.l} className="cd-cell"><b>{String(p.n).padStart(2, '0')}</b><span>{p.l}</span></div>
      ))}
    </div>
  );
}
