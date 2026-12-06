'use client';
import { useEffect, useRef, useState } from 'react';
import { ago, sb, photoUrl, type Comment, type Post } from '@/lib/community';
import Heart from './Heart';

/** 글 하나 크게 보기: 사진 넘기기, 사연, 댓글 */
export default function PostView({ post, onClose, onHeart, onComment }: { post: Post; onClose: () => void; onHeart: (n: number) => void; onComment: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [nickname, setNickname] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    sb().from('comments').select('*').eq('post_id', post.id).order('created_at').then(({ data }) => setComments((data as Comment[]) ?? []));
  }, [post.id]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true); setErr(null);
    const row = { id: crypto.randomUUID(), post_id: post.id, nickname: nickname.trim(), body: body.trim() };
    const { error } = await sb().from('comments').insert(row);
    setSending(false);
    if (error) { setErr('댓글을 남기지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
    setComments((c) => [...(c ?? []), { ...row, created_at: new Date().toISOString(), status: 'approved' }]);
    setBody(''); onComment();
  };

  const n = post.photos.length;
  return (
    <dialog ref={dialog} className="cm-dialog cm-view" onClose={onClose} aria-label={`${post.nickname}님의 자랑`}>
      <div className="cm-view-in">
        <div className="cm-view-photo">
          <img src={photoUrl(post.photos[i])} alt={`${post.nickname}님의 ${post.item} 사진 ${i + 1}`} />
          {n > 1 && (
            <>
              <button className="cm-nav cm-prev" aria-label="이전 사진" onClick={() => setI((i - 1 + n) % n)}>‹</button>
              <button className="cm-nav cm-next" aria-label="다음 사진" onClick={() => setI((i + 1) % n)}>›</button>
              <div className="cm-dots">{post.photos.map((_, k) => <span key={k} data-on={k === i} />)}</div>
            </>
          )}
        </div>
        <div className="cm-view-side">
          <div className="cm-dialog-head">
            <div>
              <b>{post.nickname}</b>
              <span className="small muted"> · {post.item} · {ago(post.created_at)}</span>
            </div>
            <button type="button" className="cm-x" aria-label="닫기" onClick={() => dialog.current?.close()}>×</button>
          </div>
          <p className="cm-story">{post.story}</p>
          <Heart post={post} onHeart={onHeart} />

          <div className="cm-comments">
            <p className="small" style={{ fontWeight: 600 }}>따뜻한 한마디 {comments?.length ?? ''}</p>
            {comments === null ? <p className="small muted">불러오는 중…</p>
              : comments.length === 0 ? <p className="small muted">첫 마음을 남겨 주세요.</p>
              : comments.map((c) => (
                <p key={c.id} className="cm-comment"><b>{c.nickname}</b> {c.body} <span className="muted">{ago(c.created_at)}</span></p>
              ))}
          </div>
          <form className="cm-comment-form" onSubmit={send}>
            <input aria-label="이름" placeholder="이름" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} required />
            <input aria-label="댓글" placeholder="따뜻한 한마디" value={body} onChange={(e) => setBody(e.target.value)} maxLength={300} required />
            <button className="btn btn-sm" disabled={sending}>남기기</button>
          </form>
          {err && <p className="small" role="alert">{err}</p>}
        </div>
      </div>
    </dialog>
  );
}
