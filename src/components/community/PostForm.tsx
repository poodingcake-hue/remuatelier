'use client';
import { useEffect, useRef, useState } from 'react';
import { blockedMsg, BUCKET, deviceId, ITEMS, newKey, saveAuthorKey, sb, sha256, shrink } from '@/lib/community';

/** 자랑하기: 사진 1~4장 + 사연. 작가 승인 뒤 공개됩니다. */
export default function PostForm({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [nickname, setNickname] = useState('');
  const [item, setItem] = useState(ITEMS[0]);
  const [story, setStory] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), [files]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith('image/'));
    setFiles((cur) => [...cur, ...imgs.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, 4));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if ((e.currentTarget.elements.namedItem('website') as HTMLInputElement)?.value) return; // 자동 등록 막기
    if (!files.length) { setMsg('사진을 한 장 이상 골라 주세요.'); return; }
    setState('sending'); setMsg(null);
    try {
      const id = crypto.randomUUID();
      const paths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        setMsg(`사진 올리는 중… (${i + 1}/${files.length})`);
        const blob = await shrink(files[i].file);
        const path = `uploads/${id}/${i + 1}.jpg`;
        const { error } = await sb().storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (error) throw error;
        paths.push(path);
      }
      setMsg('사연을 보내는 중…');
      const key = newKey();
      const { error } = await sb().from('posts').insert({ id, nickname: nickname.trim(), item, story: story.trim(), photos: paths, consent, author_hash: await sha256(key), device_id: deviceId() });
      if (error) throw new Error(blockedMsg(error) ?? error.message);
      saveAuthorKey(id, key);
      setState('done'); setMsg(null);
    } catch (err) {
      setState('idle');
      setMsg(`보내지 못했어요. 잠시 뒤 다시 시도해 주세요. (${err instanceof Error ? err.message : String(err)})`);
    }
  };

  return (
    <dialog ref={dialog} className="cm-dialog" onClose={onClose} aria-labelledby="pf-title">
      {state === 'done' ? (
        <div className="cm-dialog-in cm-done">
          <span className="cm-done-mark" aria-hidden>♡</span>
          <h2 id="pf-title">소중한 이야기, 잘 받았어요</h2>
          <p className="muted">작가가 사진과 사연을 한 번 읽어 본 뒤 자랑방에 걸어 드릴게요. 보통 하루 이틀 걸려요.</p>
          <p className="small muted">공개된 뒤 이 기기로 댓글을 달면 <b>글쓴이</b> 표시가 붙어요.</p>
          <button className="btn" onClick={() => dialog.current?.close()}>닫기</button>
        </div>
      ) : (
        <form className="cm-dialog-in" onSubmit={submit}>
          <div className="cm-dialog-head">
            <h2 id="pf-title">우리 집 리뮤 자랑하기</h2>
            <button type="button" className="cm-x" aria-label="닫기" onClick={() => dialog.current?.close()}>×</button>
          </div>
          <p className="small muted">아이 곁에 놓인 리뮤를 보여 주세요. 작가 확인 뒤 공개돼요.</p>

          <div className="cm-photos">
            {files.map((f, i) => (
              <div key={f.url} className="cm-photo">
                <img src={f.url} alt={`고른 사진 ${i + 1}`} />
                <button type="button" aria-label={`사진 ${i + 1} 빼기`} onClick={() => setFiles((cur) => cur.filter((x) => x !== f))}>×</button>
              </div>
            ))}
            {files.length < 4 && (
              <button type="button" className="cm-photo cm-photo-add" onClick={() => input.current?.click()}>
                + 사진<span className="small">{files.length}/4</span>
              </button>
            )}
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          </div>

          <div className="cm-row">
            <div className="field">
              <label htmlFor="pf-nick">이름 (별명)</label>
              <input id="pf-nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="예: 꼬부기 엄마" required />
            </div>
            <div className="field">
              <label htmlFor="pf-item">받은 작품</label>
              <select id="pf-item" value={item} onChange={(e) => setItem(e.target.value)}>
                {ITEMS.map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="pf-story">그날의 이야기</label>
            <textarea id="pf-story" rows={5} value={story} onChange={(e) => setStory(e.target.value)} maxLength={600} required
              placeholder="상자를 열던 순간, 아이의 반응, 조각마다 떠오른 날들을 들려주세요." />
            <span className="small muted" style={{ justifySelf: 'end' }}>{story.length} / 600</span>
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" className="cm-hp" aria-hidden />
          <label className="cm-check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>사진과 글이 리뮤아틀리에 자랑방에 공개되는 것에 동의해요. 아이 얼굴이나 이름처럼 공개하고 싶지 않은 정보가 없는지 확인했어요.</span>
          </label>
          {msg && <p className="small" role="status">{msg}</p>}
          <button className="btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? '보내는 중…' : '자랑 보내기'}</button>
        </form>
      )}
    </dialog>
  );
}
