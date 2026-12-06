'use client';
import { useEffect, useState } from 'react';
import { hearted, markHeart, sb, type Post } from '@/lib/community';

export default function Heart({ post, onHeart, small }: { post: Post; onHeart: (n: number) => void; small?: boolean }) {
  const [on, setOn] = useState(false);
  const [pop, setPop] = useState(false);
  useEffect(() => setOn(hearted().includes(post.id)), [post.id]);
  const click = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (on) return;
    setOn(true); setPop(true); markHeart(post.id); onHeart(post.hearts + 1);
    const { data } = await sb().rpc('heart', { p: post.id });
    if (typeof data === 'number') onHeart(data);
  };
  return (
    <button type="button" className={`cm-heart${small ? ' cm-heart-sm' : ''}`} data-on={on} data-pop={pop} onAnimationEnd={() => setPop(false)} onClick={click} aria-pressed={on} aria-label={`마음 보내기, 지금 ${post.hearts}개`}>
      <svg viewBox="0 0 24 24" aria-hidden><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.1 4.5c2.1 0 3.6 1.2 4.9 3 1.3-1.8 2.8-3 4.9-3 3.5 0 5.7 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" /></svg>
      <span>{post.hearts}</span>
    </button>
  );
}
