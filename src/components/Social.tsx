import { INSTAGRAM_URL, STORE_URL } from '@/lib/data';

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.3" cy="6.7" r="1.25" fill="currentColor" />
    </svg>
  );
}

function StoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="currentColor" />
      <path d="M8 7h2.9l3.2 4.7V7H16v10h-2.9l-3.2-4.7V17H8z" fill="#fff" />
    </svg>
  );
}

const LINKS = [
  { href: INSTAGRAM_URL, label: '인스타그램', sub: '@remu.atelier', cls: 'ig', Icon: InstagramIcon },
  { href: STORE_URL, label: '스마트스토어', sub: '주문 · 리뷰', cls: 'ns', Icon: StoreIcon },
];

/**
 * 인스타그램 · 네이버 스마트스토어 바로가기
 * variant="pill": 아이콘 + 이름 (홈 첫 화면) / "icon": 동그란 아이콘만 (바닥글)
 */
export default function Social({ variant = 'pill', className = '' }: { variant?: 'pill' | 'icon'; className?: string }) {
  return (
    <div className={`social social-${variant} ${className}`}>
      {LINKS.map(({ href, label, sub, cls, Icon }) => (
        <a key={cls} href={href} target="_blank" rel="noopener" className={`social-a social-${cls}`} aria-label={`${label} (새 창)`} title={label}>
          <span className="social-ic"><Icon /></span>
          {variant === 'pill' && (
            <span className="social-t"><b>{label}</b><span>{sub}</span></span>
          )}
        </a>
      ))}
    </div>
  );
}
