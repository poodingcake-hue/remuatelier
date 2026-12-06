'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ago, authorKey, blockedMsg, COMMENT_COLS, deviceId, myLikes, photoUrl, sb, type Comment, type Post } from '@/lib/community';
import Reactions from './Reactions';
import ShopLink from './ShopLink';

const BADGE = { author: '글쓴이', atelier: '작가', guest: '' } as const;

/** 글 하나 크게 보기: 사진 넘기기, 사연, 이모티콘 반응, 댓글과 답글 */
export default function PostView({ post, onClose, onReact, onComment }: {
  post: Post; onClose: () => void; onReact: (r: Record<string, number>) => void; onComment: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [i, setI] = useState(0);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [nickname, setNickname] = useState('');
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [role, setRole] = useState<'guest' | 'author' | 'atelier'>('guest');
  const key = useMemo(() => authorKey(post.id), [post.id]);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    sb().from('comments').select(COMMENT_COLS).eq('post_id', post.id).order('created_at').then(({ data }) => {
      const list = (data as Comment[]) ?? [];
      setComments(list);
      setLiked(Object.fromEntries(list.map((c) => [c.id, myLikes.has(c.id)])));
    });
    // 이 기기에서 쓴 글인지, 작가님이 로그인해 있는지 확인
    (async () => {
      const admin = await sb().rpc('is_admin');
      if (admin.data) return setRole('atelier');
      if (key) { const a = await sb().rpc('is_author', { p_post: post.id, p_key: key }); if (a.data) setRole('author'); }
    })();
  }, [post.id, key]);

  // 댓글 → 그 아래 답글 순서로 묶기 (답글의 답글은 같은 댓글 아래로)
  const threads = useMemo(() => {
    const tops = (comments ?? []).filter((c) => !c.parent_id);
    return tops.map((t) => ({ top: t, replies: (comments ?? []).filter((c) => c.parent_id === t.id) }));
  }, [comments]);

  const reply = (c: Comment) => {
    setReplyTo(c.parent_id ? (comments ?? []).find((x) => x.id === c.parent_id) ?? c : c);
    setTimeout(() => field.current?.focus(), 0);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true); setErr(null);
    const { data, error } = await sb().rpc('add_comment', {
      p_post: post.id, p_parent: replyTo?.id ?? null, p_nickname: nickname.trim() || '손님', p_body: body.trim(), p_key: key, p_device: deviceId(),
    });
    setSending(false);
    if (error || !data) { setErr(blockedMsg(error) ?? '댓글을 남기지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
    setComments((c) => [...(c ?? []), data as Comment]);
    setBody(''); setReplyTo(null); onComment();
  };

  const like = async (c: Comment) => {
    const on = !liked[c.id];
    setLiked((l) => ({ ...l, [c.id]: on })); myLikes.set(c.id, on);
    setComments((cs) => cs?.map((x) => (x.id === c.id ? { ...x, likes: Math.max(0, x.likes + (on ? 1 : -1)) } : x)) ?? cs);
    await sb().rpc('like_comment', { c: c.id, d: on ? 1 : -1 });
  };

  const Line = ({ c, isReply }: { c: Comment; isReply?: boolean }) => (
    <div className={`cm-cline${isReply ? ' cm-reply' : ''}`} data-role={c.role}>
      <p className="cm-comment">
        <b>{c.nickname}</b>
        {c.role !== 'guest' && <span className="cm-badge" data-role={c.role}>{BADGE[c.role]}</span>}
        {' '}{c.body}
      </p>
      <div className="cm-cacts">
        <span>{ago(c.created_at)}</span>
        <button type="button" onClick={() => like(c)} data-on={!!liked[c.id]} aria-pressed={!!liked[c.id]}>♥ {c.likes > 0 ? c.likes : '좋아요'}</button>
        <button type="button" onClick={() => reply(c)}>답글</button>
      </div>
    </div>
  );

  const n = post.photos.length;
  const count = comments?.length ?? 0;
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
              <span className="small muted"> · {ago(post.created_at)}</span>
            </div>
            <button type="button" className="cm-x" aria-label="닫기" onClick={() => dialog.current?.close()}>×</button>
          </div>
          <ShopLink item={post.item} />
          <p className="cm-story">{post.story}</p>
          <Reactions post={post} onChange={onReact} />
          <ShopLink item={post.item} big />

          <div className="cm-comments">
            <p className="small" style={{ fontWeight: 600 }}>따뜻한 한마디 {count || ''}</p>
            {comments === null ? <p className="small muted">불러오는 중…</p>
              : count === 0 ? <p className="small muted">첫 마음을 남겨 주세요.</p>
              : threads.map(({ top, replies }) => (
                <div key={top.id} className="cm-thread">
                  <Line c={top} />
                  {replies.map((r) => <Line key={r.id} c={r} isReply />)}
                </div>
              ))}
          </div>

          <form className="cm-comment-box" onSubmit={send}>
            {replyTo && (
              <p className="cm-replying small">
                <b>{replyTo.nickname}</b>님께 답글
                <button type="button" className="linklike" onClick={() => setReplyTo(null)}>취소</button>
              </p>
            )}
            {role !== 'guest' && <p className="small muted"><span className="cm-badge" data-role={role}>{BADGE[role]}</span> 표시로 남겨져요</p>}
            <div className={`cm-comment-form${role !== 'guest' ? ' cm-comment-form-me' : ''}`}>
              {role === 'guest' && <input aria-label="이름" placeholder="이름" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} required />}
              <input ref={field} aria-label={replyTo ? '답글' : '댓글'} placeholder={replyTo ? '답글 남기기' : '따뜻한 한마디'} value={body} onChange={(e) => setBody(e.target.value)} maxLength={300} required />
              <button className="btn btn-sm" disabled={sending}>남기기</button>
            </div>
          </form>
          {err && <p className="small" role="alert">{err}</p>}
        </div>
      </div>
    </dialog>
  );
}
