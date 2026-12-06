'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ago, BUCKET, COMMENT_COLS, photoUrl, POST_COLS, ready, sb, totalReactions, type Comment, type Post } from '@/lib/community';

type Block = { id: string; created_at: string; ips: string[]; device_id: string | null; nickname: string | null; note: string | null };
// IP는 앞부분만 보여 줘요 (예: 121.134.*.*)
const mask = (ip: string) => ip.includes(':') ? ip.split(':').slice(0, 2).join(':') + ':…' : ip.split('.').slice(0, 2).join('.') + '.*.*';

type Tab = 'pending' | 'approved' | 'hidden' | 'comments' | 'blocks';
const TABS: { id: Tab; label: string }[] = [
  { id: 'pending', label: '승인 기다림' }, { id: 'approved', label: '공개 중' }, { id: 'hidden', label: '숨김' }, { id: 'comments', label: '최근 댓글' }, { id: 'blocks', label: '차단 목록' },
];

export default function CommunityAdmin() {
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('pending');
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<(Comment & { posts?: { nickname: string } })[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!ready()) return;
    sb().auth.getSession().then(({ data }) => { setSession(data.session); setChecked(true); });
    const { data } = sb().auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setAdmin(null); return; }
    sb().rpc('is_admin').then(({ data }) => setAdmin(Boolean(data)));
  }, [session]);

  const load = useCallback(async () => {
    const pc = await sb().from('posts').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    setPendingCount(pc.count ?? 0);
    if (tab === 'blocks') {
      const { data } = await sb().from('blocks').select('*').order('created_at', { ascending: false });
      setBlocks((data as Block[]) ?? []);
    } else if (tab === 'comments') {
      const { data } = await sb().from('comments').select(`${COMMENT_COLS}, posts(nickname)`).order('created_at', { ascending: false }).limit(60);
      setComments((data as unknown as typeof comments) ?? []);
    } else {
      const { data } = await sb().from('posts').select(POST_COLS).eq('status', tab).order('created_at', { ascending: false }).limit(60);
      setPosts((data as Post[]) ?? []);
    }
  }, [tab]);

  useEffect(() => { if (admin) load(); }, [admin, load]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password: pw });
    if (error) setErr('이메일이나 비밀번호가 맞지 않아요.');
  };

  const setStatus = async (p: Post, status: Post['status']) => {
    const { error } = await sb().from('posts').update({ status }).eq('id', p.id);
    if (error) return setErr(error.message);
    setPosts((cur) => cur.filter((x) => x.id !== p.id));
    if (p.status === 'pending' || status === 'pending') setPendingCount((n) => n + (status === 'pending' ? 1 : -1));
  };
  const destroy = async (p: Post) => {
    if (!window.confirm(`${p.nickname}님의 글과 사진을 완전히 지울까요? 되돌릴 수 없어요.`)) return;
    await sb().storage.from(BUCKET).remove(p.photos);
    const { error } = await sb().from('posts').delete().eq('id', p.id);
    if (error) return setErr(error.message);
    setPosts((cur) => cur.filter((x) => x.id !== p.id));
    if (p.status === 'pending') setPendingCount((n) => n - 1);
  };
  // 이 글/댓글을 쓴 사람 차단
  const block = async (kind: 'post' | 'comment', id: string, who: string) => {
    if (!window.confirm(`${who}님을 차단할까요?\n\n차단하면 같은 기기와 인터넷 주소(IP)에서 글과 댓글을 쓸 수 없어요. 차단 목록에서 언제든 풀 수 있어요.`)) return;
    const note = window.prompt('차단 이유를 짧게 적어 두세요 (선택)', '') ?? '';
    const hideAll = window.confirm('이 사람이 쓴 다른 글과 댓글도 모두 숨길까요?\n\n확인 = 모두 숨기기 / 취소 = 차단만');
    const { data, error } = await sb().rpc('block_author', { p_kind: kind, p_id: id, p_note: note, p_hide_all: hideAll });
    if (error) return setErr(error.message);
    setNotice(`${who}님을 차단했어요.${hideAll ? ` 글과 댓글 ${data ?? 0}개를 숨겼어요.` : ''}`);
    load();
  };
  const unblock = async (b: Block) => {
    if (!window.confirm(`${b.nickname ?? '이 사람'}님의 차단을 풀까요? 숨긴 글은 자동으로 다시 보이지 않아요.`)) return;
    const { error } = await sb().from('blocks').delete().eq('id', b.id);
    if (error) return setErr(error.message);
    setBlocks((cur) => cur.filter((x) => x.id !== b.id));
  };
  const removeComment = async (c: Comment) => {
    if (!window.confirm(`${c.nickname}님의 댓글을 완전히 지울까요? 달린 답글도 함께 지워져요.`)) return;
    const { error } = await sb().from('comments').delete().eq('id', c.id);
    if (error) return setErr(error.message);
    setComments((cur) => cur.filter((x) => x.id !== c.id && x.parent_id !== c.id));
  };

  const toggleComment = async (c: Comment) => {
    const status = c.status === 'approved' ? 'hidden' : 'approved';
    const { error } = await sb().from('comments').update({ status }).eq('id', c.id);
    if (error) return setErr(error.message);
    setComments((cur) => cur.map((x) => (x.id === c.id ? { ...x, status } : x)));
  };

  if (!ready()) return <p className="note">자랑방 연결 설정이 아직 없어요 (src/lib/community.ts).</p>;
  if (!checked) return <p className="muted">확인하는 중…</p>;

  if (!session) {
    return (
      <div className="admin-gate">
        <h1>자랑방 관리</h1>
        <p className="muted">Supabase에서 만든 관리자 계정으로 들어가세요.</p>
        <form className="stack" style={{ gap: 10 }} onSubmit={login}>
          <div className="field"><label htmlFor="ad-email">이메일</label><input id="ad-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="field"><label htmlFor="ad-pw">비밀번호</label><input id="ad-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></div>
          <button className="btn">들어가기</button>
        </form>
        {err && <p className="admin-err" role="alert">{err}</p>}
      </div>
    );
  }

  if (admin === false) {
    return (
      <div className="admin-gate">
        <h1>자랑방 관리</h1>
        <p className="admin-err">이 계정({session.user.email})은 관리자로 등록되어 있지 않아요. 설정 SQL 마지막 줄의 이메일을 확인해 주세요.</p>
        <button className="btn btn-line" onClick={() => sb().auth.signOut()}>나가기</button>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="admin-top">
        <div className="stack" style={{ gap: 6 }}>
          <h1>자랑방 관리</h1>
          <p className="muted">승인하면 바로 자랑방에 걸려요. 숨기면 내려가고, 언제든 다시 걸 수 있어요. 이 브라우저로 자랑방에 댓글을 달면 <b>리뮤아틀리에 · 작가</b> 표시가 붙어요.</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-line btn-sm" onClick={load}>새로고침</button>
          <button className="btn btn-line btn-sm" onClick={() => sb().auth.signOut()}>나가기</button>
        </div>
      </div>
      <div className="tabs" role="tablist" aria-label="보기">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}{t.id === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
          </button>
        ))}
      </div>
      {err && <p className="admin-err" role="alert">{err} <button className="linklike" onClick={() => setErr(null)}>닫기</button></p>}
      {notice && <p className="form-ok" role="status">{notice} <button className="linklike" onClick={() => setNotice(null)}>닫기</button></p>}

      {tab === 'blocks' ? (
        <div className="stack" style={{ gap: 8 }}>
          <p className="small muted">차단된 사람은 글과 댓글을 쓸 수 없어요. 구경과 마음 누르기는 할 수 있어요.</p>
          {blocks.length === 0 && <p className="muted">차단한 사람이 없어요.</p>}
          {blocks.map((b) => (
            <div key={b.id} className="cma-comment">
              <p><b>{b.nickname ?? '이름 없음'}</b> {b.note && <span className="muted">· {b.note}</span>}</p>
              <span className="small muted">
                {ago(b.created_at)} 차단 · IP {b.ips.length ? b.ips.map(mask).join(', ') : '없음'} · 기기 {b.device_id ? '있음' : '없음'}
              </span>
              <button className="btn btn-line btn-sm" onClick={() => unblock(b)}>차단 풀기</button>
            </div>
          ))}
        </div>
      ) : tab === 'comments' ? (
        <div className="stack" style={{ gap: 8 }}>
          {comments.length === 0 && <p className="muted">아직 댓글이 없어요.</p>}
          {comments.map((c) => (
            <div key={c.id} className="cma-comment" data-hidden={c.status === 'hidden'}>
              <p><b>{c.nickname}</b>{c.role !== 'guest' && <span className="cm-badge" data-role={c.role}>{c.role === 'author' ? '글쓴이' : '작가'}</span>} {c.parent_id && <span className="small muted">↳ 답글 </span>}{c.body}</p>
              <span className="small muted">{c.posts?.nickname}님 글 · {ago(c.created_at)}</span>
              <div className="cma-acts" style={{ gridColumn: 2, gridRow: '1 / span 2', marginTop: 0 }}>
                <button className="btn btn-line btn-sm" onClick={() => toggleComment(c)}>{c.status === 'approved' ? '숨기기' : '다시 보이기'}</button>
                <button className="btn btn-line btn-sm" onClick={() => removeComment(c)}>지우기</button>
                {c.role === 'guest' && <button className="btn btn-line btn-sm cma-danger" onClick={() => block('comment', c.id, c.nickname)}>차단</button>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="cma-list">
          {posts.length === 0 && <p className="muted">{tab === 'pending' ? '기다리는 글이 없어요.' : '글이 없어요.'}</p>}
          {posts.map((p) => (
            <article key={p.id} className="cma-post">
              <div className="cma-photos">{p.photos.map((ph) => <a key={ph} href={photoUrl(ph)} target="_blank" rel="noreferrer"><img src={photoUrl(ph)} alt="" /></a>)}</div>
              <div className="stack" style={{ gap: 6 }}>
                <p><b>{p.nickname}</b> <span className="small muted">· {p.item} · {ago(p.created_at)}{p.status === 'approved' ? ` · 마음 ${totalReactions(p)}` : ''}</span></p>
                <p className="cma-story">{p.story}</p>
                <div className="cma-acts">
                  {p.status !== 'approved' && <button className="btn btn-sm" onClick={() => setStatus(p, 'approved')}>승인하고 걸기</button>}
                  {p.status !== 'hidden' && <button className="btn btn-line btn-sm" onClick={() => setStatus(p, 'hidden')}>숨기기</button>}
                  <button className="btn btn-line btn-sm" onClick={() => destroy(p)}>완전히 지우기</button>
                  <button className="btn btn-line btn-sm cma-danger" onClick={() => block('post', p.id, p.nickname)}>이 사람 차단</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
