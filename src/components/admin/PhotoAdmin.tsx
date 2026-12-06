'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SLOT_GROUPS, type Slot } from '@/lib/photoSlots';

// 서버가 없는 사이트라서, 이 페이지는 작가님 브라우저에서 GitHub에 바로 사진을 올립니다.
// 올리면 GitHub Actions가 사이트를 다시 만들어 2~3분 뒤 홈페이지에 반영돼요.
// 열쇠(토큰)는 이 브라우저에만 저장되고 다른 곳으로 보내지 않습니다 (GitHub 제외).

const OWNER = 'poodingcake-hue';
const REPO = 'remuatelier';
const BRANCH = 'main';
const ROOT = 'public/photos';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const KEY = 'remu-admin-token';
const MAX_SIDE = 1600;

type Remote = { path: string; sha: string; url: string };
type Run = { status: string; conclusion: string | null; html_url: string; created_at: string };

const store = {
  get: () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } },
  set: (v: string) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* 저장 안 되는 브라우저 */ } },
};

async function gh(token: string, path: string, init: RequestInit = {}) {
  const res = await fetch(path.startsWith('http') ? path : `${API}${path}`, {
    ...init,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers ?? {}) },
    cache: 'no-store',
  });
  if (!res.ok && res.status !== 404) {
    const msg = (await res.json().catch(() => ({}))).message ?? res.statusText;
    throw new Error(`${res.status} ${msg}`);
  }
  return res;
}

/** 사진을 웹용으로 줄여 JPG base64로 만듭니다 (긴 변 1600px, 약 300~500KB). */
async function toJpeg(file: File): Promise<{ b64: string; preview: string; kb: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85, url = c.toDataURL('image/jpeg', q);
  while (url.length * 0.75 > 520_000 && q > 0.5) { q -= 0.08; url = c.toDataURL('image/jpeg', q); }
  const b64 = url.split(',')[1];
  return { b64, preview: url, kb: Math.round((b64.length * 0.75) / 1024) };
}

const baseName = (p: string) => p.replace(`${ROOT}/`, '').replace(/\.(jpe?g|png|webp)$/i, '');

export default function PhotoAdmin() {
  const [token, setToken] = useState('');
  const [draft, setDraft] = useState('');
  const [who, setWho] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, Remote[]>>({});
  const filesRef = useRef(files);
  filesRef.current = files;
  const [local, setLocal] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(false);
  // 여러 칸을 연달아 올려도 GitHub에 하나씩 차례로 보냅니다 (동시에 보내면 서로 부딪혀요)
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = <T,>(job: () => Promise<T>) => { const next = queue.current.then(job, job); queue.current = next.catch(() => {}); return next; };

  useEffect(() => { const t = store.get(); if (t) { setToken(t); setDraft(t); } }, []);

  const refresh = useCallback(async (t: string) => {
    setLoading(true);
    try {
      const all: Record<string, Remote[]> = {};
      for (const folder of ['brand', 'hero', 'scene', 'sizes', 'letters']) {
        const res = await gh(t, `/contents/${ROOT}/${folder}?ref=${BRANCH}`);
        if (res.status === 404) continue;
        for (const f of (await res.json()) as { path: string; sha: string; type: string; download_url: string }[]) {
          if (f.type !== 'file' || !/\.(jpe?g|png|webp)$/i.test(f.path)) continue;
          (all[baseName(f.path)] ??= []).push({ path: f.path, sha: f.sha, url: `${f.download_url}?sha=${f.sha}` });
        }
      }
      setFiles(all);
    } finally { setLoading(false); }
  }, []);

  const checkRun = useCallback(async (t: string) => {
    const res = await gh(t, '/actions/runs?per_page=1&branch=main');
    if (res.ok) setRun(((await res.json()).workflow_runs?.[0] as Run) ?? null);
  }, []);

  // 열쇠 확인 → 사진 목록 불러오기
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        setErr(null);
        const res = await gh(token, '');
        if (res.status === 404) throw new Error('저장소를 찾지 못했어요. 열쇠에 remuatelier 저장소 권한이 있는지 확인해 주세요.');
        const repo = await res.json();
        if (!repo.permissions?.push) throw new Error('이 열쇠로는 사진을 올릴 수 없어요. Contents 권한을 "Read and write"로 만들어 주세요.');
        setWho(repo.full_name);
        await refresh(token);
        checkRun(token).catch(() => {});
      } catch (e) {
        setWho(null);
        setErr(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [token, refresh, checkRun]);

  // 배포 중이면 15초마다 상태 확인
  useEffect(() => {
    if (!token || !run || run.status === 'completed') return;
    const id = setInterval(() => checkRun(token).catch(() => {}), 15000);
    return () => clearInterval(id);
  }, [token, run, checkRun]);

  const upload = async (slot: Slot, file: File) => {
    setBusy((b) => ({ ...b, [slot.name]: '줄이는 중…' }));
    try {
      const { b64, preview, kb } = await toJpeg(file);
      setLocal((l) => ({ ...l, [slot.name]: preview }));
      setBusy((b) => ({ ...b, [slot.name]: '차례를 기다리는 중…' }));
      await enqueue(async () => {
      setBusy((b) => ({ ...b, [slot.name]: `올리는 중… (${kb}KB)` }));
      const existing = filesRef.current[slot.name] ?? [];
      const jpg = existing.find((f) => /\.jpe?g$/i.test(f.path) && f.path.endsWith('.jpg'));
      // 같은 이름의 다른 확장자 사진은 헷갈리지 않게 지웁니다
      for (const f of existing.filter((f) => f !== jpg)) {
        await gh(token, `/contents/${f.path}`, { method: 'DELETE', body: JSON.stringify({ message: `사진 정리: ${slot.label}`, sha: f.sha, branch: BRANCH }) });
      }
      const path = `${ROOT}/${slot.name}.jpg`;
      const res = await gh(token, `/contents/${path}`, {
        method: 'PUT',
        body: JSON.stringify({ message: `사진 ${jpg ? '바꿈' : '추가'}: ${slot.label} (${slot.name})`, content: b64, branch: BRANCH, ...(jpg ? { sha: jpg.sha } : {}) }),
      });
      const saved = (await res.json()).content as { path: string; sha: string; download_url: string };
      setFiles((fs) => ({ ...fs, [slot.name]: [{ path: saved.path, sha: saved.sha, url: `${saved.download_url}?sha=${saved.sha}` }] }));
      });
      setRun({ status: 'queued', conclusion: null, html_url: `https://github.com/${OWNER}/${REPO}/actions`, created_at: new Date().toISOString() });
      setTimeout(() => checkRun(token).catch(() => {}), 6000);
    } catch (e) {
      setLocal((l) => { const n = { ...l }; delete n[slot.name]; return n; });
      alertBox(e);
    } finally {
      setBusy((b) => { const n = { ...b }; delete n[slot.name]; return n; });
    }
  };

  const remove = async (slot: Slot) => {
    const existing = files[slot.name];
    if (!existing?.length) return;
    if (!window.confirm(`"${slot.label}" 사진을 내리고 천 무늬로 되돌릴까요?`)) return;
    setBusy((b) => ({ ...b, [slot.name]: '내리는 중…' }));
    try {
      await enqueue(async () => {
        for (const f of filesRef.current[slot.name] ?? existing) {
          await gh(token, `/contents/${f.path}`, { method: 'DELETE', body: JSON.stringify({ message: `사진 내림: ${slot.label} (${slot.name})`, sha: f.sha, branch: BRANCH }) });
        }
      });
      setFiles((fs) => { const n = { ...fs }; delete n[slot.name]; return n; });
      setLocal((l) => { const n = { ...l }; delete n[slot.name]; return n; });
      setRun({ status: 'queued', conclusion: null, html_url: `https://github.com/${OWNER}/${REPO}/actions`, created_at: new Date().toISOString() });
      setTimeout(() => checkRun(token).catch(() => {}), 6000);
    } catch (e) { alertBox(e); }
    finally { setBusy((b) => { const n = { ...b }; delete n[slot.name]; return n; }); }
  };

  const alertBox = (e: unknown) => setErr(`문제가 생겼어요: ${e instanceof Error ? e.message : String(e)}`);

  /* ---------- 열쇠 입력 화면 ---------- */
  if (!who) {
    return (
      <div className="admin-gate">
        <h1>사진 관리</h1>
        <p className="muted">홈페이지의 사진 자리마다 바로 사진을 올리고 바꾸는 곳이에요. 처음 한 번만 GitHub 열쇠(토큰)를 넣어 주세요.</p>
        <form className="stack" style={{ gap: 10 }} onSubmit={(e) => { e.preventDefault(); store.set(draft.trim()); setToken(draft.trim()); }}>
          <div className="field">
            <label htmlFor="tok">GitHub 열쇠</label>
            <input id="tok" type="password" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="github_pat_로 시작하는 긴 글자" required />
          </div>
          <button className="btn" type="submit">들어가기</button>
        </form>
        {err && <p className="admin-err" role="alert">{err}</p>}
        <details className="faq" open={!token}>
          <summary>열쇠 만드는 법 (처음 한 번, 3분)</summary>
          <ol className="admin-steps">
            <li>GitHub에 로그인하고 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">새 열쇠 만들기 페이지</a>를 여세요.</li>
            <li><b>Token name</b>: 리뮤 사진 관리 · <b>Expiration</b>: 원하는 기간 (예: 1년)</li>
            <li><b>Repository access</b>: <i>Only select repositories</i> → <b>remuatelier</b> 하나만 고르세요.</li>
            <li><b>Permissions</b> → Repository permissions에서 <b>Contents</b>를 <i>Read and write</i>로, <b>Actions</b>를 <i>Read-only</i>로 바꾸세요.</li>
            <li>맨 아래 <b>Generate token</b>을 누르고, 나온 글자를 복사해 위 칸에 붙여 넣으세요.</li>
          </ol>
          <p className="small muted">열쇠는 이 브라우저에만 저장돼요. 다른 사람 컴퓨터에서는 쓰지 말고, 쓰고 나면 "열쇠 지우기"를 눌러 주세요. 잃어버리면 GitHub에서 지우고 새로 만들면 됩니다.</p>
        </details>
      </div>
    );
  }

  /* ---------- 사진 자리 화면 ---------- */
  const filled = SLOT_GROUPS.flatMap((g) => g.slots).filter((s) => files[s.name]?.length).length;
  const totalSlots = SLOT_GROUPS.flatMap((g) => g.slots).length;

  return (
    <div className="stack" style={{ gap: 28 }}>
      <div className="admin-top">
        <div className="stack" style={{ gap: 6 }}>
          <h1>사진 관리</h1>
          <p className="muted">칸을 눌러 사진을 고르면 바로 올라가요. 사진은 웹용으로 자동으로 줄여서 올립니다. {filled} / {totalSlots}칸 채움</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-line btn-sm" onClick={() => refresh(token)} disabled={loading}>{loading ? '불러오는 중…' : '새로고침'}</button>
          <button className="btn btn-line btn-sm" onClick={() => { store.set(''); setToken(''); setDraft(''); setWho(null); }}>열쇠 지우기</button>
        </div>
      </div>

      <Deploy run={run} />
      {err && <p className="admin-err" role="alert">{err} <button className="linklike" onClick={() => setErr(null)}>닫기</button></p>}

      {SLOT_GROUPS.map((g) => (
        <section key={g.id} className="admin-group">
          <div className="stack" style={{ gap: 4 }}>
            <h2>{g.title}</h2>
            <p className="small muted">{g.hint}</p>
          </div>
          <div className="admin-grid">
            {g.slots.map((s) => (
              <SlotCard key={s.name} slot={s} src={local[s.name] ?? files[s.name]?.[0]?.url ?? null} busy={busy[s.name]} onFile={(f) => upload(s, f)} onRemove={() => remove(s)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function SlotCard({ slot, src, busy, onFile, onRemove }: { slot: Slot; src: string | null; busy?: string; onFile: (f: File) => void; onRemove: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div className="admin-slot">
      <button
        type="button"
        className="admin-drop"
        data-over={over}
        data-busy={!!busy}
        disabled={!!busy}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) onFile(f); }}
        aria-label={`${slot.label} 사진 ${src ? '바꾸기' : '올리기'}`}
      >
        {src ? <img src={src} alt="" /> : <span className="admin-empty">+ 사진 올리기</span>}
        {busy && <span className="admin-busy">{busy}</span>}
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
      <div className="admin-slot-meta">
        <span className="small">{slot.label}</span>
        {src && !busy && <button type="button" className="linklike small" onClick={onRemove}>내리기</button>}
      </div>
    </div>
  );
}

function Deploy({ run }: { run: Run | null }) {
  if (!run) return null;
  const done = run.status === 'completed';
  const ok = run.conclusion === 'success';
  const text = !done ? '홈페이지에 반영하는 중이에요. 2~3분 걸려요. 이 창을 닫아도 계속 진행돼요.'
    : ok ? '홈페이지에 반영됐어요. 사이트에서 새로고침해 보세요.'
    : '반영 중 문제가 생겼어요. 자세히 보기를 눌러 확인하거나 다시 올려 주세요.';
  return (
    <div className="admin-deploy" data-state={!done ? 'busy' : ok ? 'ok' : 'fail'}>
      <span className="admin-dot" aria-hidden />
      <span>{text}</span>
      <a href={run.html_url} target="_blank" rel="noreferrer" className="small">자세히 보기</a>
    </div>
  );
}
