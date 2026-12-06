import Link from 'next/link';

/**
 * 사이트 로고.
 * public/photos/brand/logo.(png|jpg) 가 있으면 그 로고 이미지(글자 포함)를, 없으면 색 블록 마크 + 이름을 보여 줘요.
 * 로고 파일은 사진 관리(/admin)의 '로고' 칸에서 바꿀 수 있어요.
 */
export default function Logo({ src }: { src?: string | null }) {
  return (
    <Link href="/" className="logo-wrap" aria-label="리뮤아틀리에 홈">
      {src ? (
        <img className="logo-img" src={src} alt="REMU 리뮤아틀리에" height={40} />
      ) : (
        <>
          <span className="logo" aria-hidden>
            <span style={{ background: 'var(--mustard)' }}>R</span>
            <span style={{ background: 'var(--brick)' }}>E</span>
            <span style={{ background: 'var(--olive)' }}>M</span>
            <span style={{ background: 'var(--navy)' }}>U</span>
          </span>
          <span className="logo-name">리뮤아틀리에</span>
        </>
      )}
    </Link>
  );
}
