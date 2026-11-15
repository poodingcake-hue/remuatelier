'use client';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/** 화면에 들어올 때 한 번, 아래에서 살짝 떠오르며 나타납니다. */
export default function Reveal({ children, delay = 0, className = '', style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.dataset.in = 'true'; io.disconnect(); }
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ ...style, ['--d' as string]: `${delay}ms` }}>
      {children}
    </div>
  );
}
