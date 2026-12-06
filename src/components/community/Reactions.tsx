'use client';
import { useEffect, useState } from 'react';
import { EMOJIS, myReactions, sb, type Post } from '@/lib/community';

/** 이모티콘 반응 줄. 같은 반응은 한 번만, 다시 누르면 취소돼요. */
export default function Reactions({ post, onChange }: { post: Post; onChange: (r: Record<string, number>) => void }) {
  const [mine, setMine] = useState<Record<string, boolean>>({});
  const [pop, setPop] = useState<string | null>(null);
  useEffect(() => setMine(Object.fromEntries(EMOJIS.map(({ e }) => [e, myReactions.has(`${post.id}:${e}`)]))), [post.id]);

  const toggle = async (e: string) => {
    const on = !mine[e];
    setMine((m) => ({ ...m, [e]: on })); myReactions.set(`${post.id}:${e}`, on);
    if (on) setPop(e);
    const cur = post.reactions ?? {};
    onChange({ ...cur, [e]: Math.max(0, (cur[e] ?? 0) + (on ? 1 : -1)) });
    const { data } = await sb().rpc('react', { p: post.id, e, d: on ? 1 : -1 });
    if (data && typeof data === 'object') onChange(data as Record<string, number>);
  };

  return (
    <div className="cm-reacts" role="group" aria-label="마음 남기기">
      {EMOJIS.map(({ e, label }) => {
        const n = post.reactions?.[e] ?? 0;
        return (
          <button key={e} type="button" className="cm-react" data-on={!!mine[e]} data-pop={pop === e} onAnimationEnd={() => setPop(null)}
            onClick={() => toggle(e)} aria-pressed={!!mine[e]} aria-label={`${label} ${n}개`} title={label}>
            <span className="cm-react-e" aria-hidden>{e}</span>
            <span className="cm-react-l">{label}</span>
            {n > 0 && <b>{n}</b>}
          </button>
        );
      })}
    </div>
  );
}

/** 카드에 붙는 작은 요약: 많이 받은 이모티콘 3개와 합계 */
export function ReactionSummary({ post }: { post: Post }) {
  const list = Object.entries(post.reactions ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = list.reduce((a, [, n]) => a + n, 0);
  if (!total) return <span className="cm-sum cm-sum-empty">마음 남기기</span>;
  return <span className="cm-sum" aria-label={`마음 ${total}개`}><span aria-hidden>{list.slice(0, 3).map(([e]) => e).join('')}</span>{total}</span>;
}
