'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Logo from './Logo';
import Social from './Social';

const links = [
  { href: '/about', label: '이야기' },
  { href: '/collection', label: '작품' },
  { href: '/stories', label: '옷장 편지' },
  { href: '/together', label: '자랑방' },
  { href: '/studio', label: '미리 지어 보기' },
  { href: '/how', label: '맡기는 방법' },
  { href: '/reserve', label: '예약' },
];

/** 상단 메뉴: 로고 · 인스타그램/스마트스토어 · 햄버거 버튼 (모든 화면에서 열고 닫기) */
export default function Header({ logo }: { logo?: string | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);

  // 열려 있을 때: Esc로 닫기, 바깥 스크롤 잠금
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = ''; };
  }, [open]);

  return (
    <header className="header" data-open={open}>
      <div className="wrap header-in">
        <div className="header-brand">
          <Logo src={logo} />
          <Social variant="icon" className="header-social" />
        </div>
        <button ref={btn} className="menu-btn" aria-expanded={open} aria-controls="site-nav" aria-label={open ? '메뉴 닫기' : '메뉴 열기'} onClick={() => setOpen((v) => !v)}>
          <span className="menu-label">{open ? '닫기' : '메뉴'}</span>
          <span className="burger" aria-hidden><i /><i /><i /></span>
        </button>
      </div>
      <nav id="site-nav" className="nav" data-open={open} aria-label="주 메뉴" hidden={!open}>
        <div className="wrap nav-in">
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href || path === `${l.href}/` ? 'page' : undefined} style={{ ['--i' as string]: i }}>
              <span className="nav-no">{String(i + 1).padStart(2, '0')}</span>{l.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
