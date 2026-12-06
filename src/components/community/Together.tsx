'use client';
import { useCallback, useEffect, useState } from 'react';
import { ago, authorKey, photoUrl, POST_COLS, ready, sb, type Post } from '@/lib/community';
import { ReactionSummary } from './Reactions';
import ShopLink from './ShopLink';
import { storeItem } from '@/lib/data';
import PostForm from './PostForm';
import PostView from './PostView';

const PAGE = 18;

/** 자랑방 목록. limit 를 주면 홈페이지용 미리보기로 몇 개만 보여 줍니다. */
export default function Together({ limit, compact }: { limit?: number; compact?: boolean }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState(false);
  const [writing, setWriting] = useState(false);
  const [open, setOpen] = useState<Post | null>(null);

  const load = useCallback(async (from = 0) => {
    const size = limit ?? PAGE;
    const { data, error } = await sb().from('posts').select(`${POST_COLS}, comments(count)`).eq('status', 'approved')
      .order('created_at', { ascending: false }).range(from, from + size - 1);
    if (error) { setErr(true); return; }
    setPosts((cur) => (from ? [...(cur ?? []), ...(data as Post[])] : (data as Post[])));
    setMore(!limit && (data?.length ?? 0) === size);
  }, [limit]);

  useEffect(() => { if (ready()) load(); }, [load]);

  const patch = (id: string, p: Partial<Post>) => {
    setPosts((cur) => cur?.map((x) => (x.id === id ? { ...x, ...p } : x)) ?? cur);
    setOpen((o) => (o?.id === id ? { ...o, ...p } : o));
  };

  if (!ready()) return <p className="note">자랑방을 준비하고 있어요. 곧 열려요.</p>;

  return (
    <div className="stack" style={{ gap: 22 }}>
      {!compact && (
        <div className="cm-bar">
          <p className="muted">{posts ? `지금까지 ${posts.length}${more ? '+' : ''}개의 집에 리뮤가 도착했어요` : ' '}</p>
          <button className="btn" onClick={() => setWriting(true)}>우리 집 리뮤 자랑하기</button>
        </div>
      )}

      {err && <p className="note">자랑방을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</p>}
      {!err && posts === null && <div className="cm-grid" aria-busy>{Array.from({ length: limit ?? 6 }, (_, i) => <div key={i} className="cm-card cm-skel" />)}</div>}
      {posts?.length === 0 && (
        <div className="cm-empty">
          <p>아직 걸린 자랑이 없어요. 첫 번째 이야기를 들려주세요.</p>
          {compact && <button className="btn" onClick={() => setWriting(true)}>첫 자랑 남기기</button>}
        </div>
      )}

      {!!posts?.length && (
        <div className={`cm-grid${compact ? ' cm-grid-compact' : ''}`}>
          {posts.map((p, i) => (
            <article key={p.id} className="cm-card" style={{ ['--i' as string]: i % PAGE }}>
              <button className="cm-card-img" onClick={() => setOpen(p)} aria-label={`${p.nickname}님의 자랑 크게 보기`}>
                <img src={photoUrl(p.photos[0])} alt="" loading="lazy" />
                {p.photos.length > 1 && <span className="cm-count">{p.photos.length}</span>}
                {authorKey(p.id) && <span className="cm-mine">내 자랑</span>}
              </button>
              {/* 사진 위 '이 작품 보기' : 구경하던 분이 바로 상품으로 */}
              <a className="cm-photo-shop" href={storeItem(p.item).url} target="_blank" rel="noopener" aria-label={`${p.item} 스마트스토어에서 보기 (새 창)`}>
                이 작품 보기 ›
              </a>
              <div className="cm-card-body">
                <ShopLink item={p.item} />
                <p className="cm-card-story" onClick={() => setOpen(p)}>{p.story}</p>
                <div className="cm-card-meta">
                  <span className="small"><b>{p.nickname}</b></span>
                  <span className="cm-card-acts">
                    <button className="cm-cmt" onClick={() => setOpen(p)} aria-label={`댓글 ${p.comments?.[0]?.count ?? 0}개 보기`}>
                      <svg viewBox="0 0 24 24" aria-hidden><path d="M4 5h16v11H9l-5 4z" /></svg>{p.comments?.[0]?.count ?? 0}
                    </button>
                    <button className="cm-cmt" onClick={() => setOpen(p)}><ReactionSummary post={p} /></button>
                  </span>
                </div>
                <span className="small muted">{ago(p.created_at)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
      {more && <button className="btn btn-line" style={{ justifySelf: 'center' }} onClick={() => load(posts?.length ?? 0)}>더 보기</button>}

      {writing && <PostForm onClose={() => setWriting(false)} />}
      {open && (
        <PostView post={open} onClose={() => setOpen(null)} onReact={(r) => patch(open.id, { reactions: r })}
          onComment={() => patch(open.id, { comments: [{ count: (open.comments?.[0]?.count ?? 0) + 1 }] })} />
      )}
    </div>
  );
}
