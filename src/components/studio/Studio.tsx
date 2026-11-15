'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { cutPatch, fileToGarment, GARMENT_SIZES, sampleGarments, cropCm, type Crop, type Garment } from '@/lib/patch';
import BlanketStudio from './BlanketStudio';
import CropEditor from './CropEditor';

const BagStudio = dynamic(() => import('./BagStudio'), {
  ssr: false,
  loading: () => <div className="canvas3d" style={{ display: 'grid', placeItems: 'center' }}><p className="muted small">가방을 꺼내는 중…</p></div>,
});

type Tab = 'blanket' | 'bag';

export default function Studio() {
  const [tab, setTab] = useState<Tab>('blanket');
  const [garments, setGarments] = useState<Garment[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [size, setSize] = useState(80);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    sampleGarments().then((s) => { setGarments(s); setSelected(s[0].id); });
  }, []);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const list = await Promise.all(Array.from(files).filter((f) => f.type.startsWith('image/')).map((f) => fileToGarment(f, size)));
      if (!list.length) return;
      // 처음 사진을 올리면 샘플 천은 치우고 우리 아이 옷만 남깁니다
      setGarments((g) => [...list, ...g.filter((x) => x.source)]);
      setSelected(list[0].id);
      if (list.length === 1) setEditing(list[0].id); // 한 장이면 바로 가위질 창으로
    } finally {
      setBusy(false);
    }
  };

  const recut = async (id: string, crop: Crop, sz: number) => {
    const g = garments.find((x) => x.id === id);
    if (!g?.source) return;
    const cut = await cutPatch(g.source, crop);
    setGarments((gs) => gs.map((x) => (x.id === id ? { ...x, ...cut, crop, size: sz } : x)));
    setEditing(null);
  };

  const sel = garments.find((g) => g.id === selected) ?? null;
  const edit = garments.find((g) => g.id === editing) ?? null;

  const tray = (
    <div className="panel">
      <div className="stack" style={{ gap: 8 }}>
        <p style={{ fontWeight: 600 }}>1. 옷 호수 고르기</p>
        <div className="shape-row" role="group" aria-label="올릴 옷의 호수">
          {GARMENT_SIZES.map((g) => (
            <button key={g.id} aria-pressed={size === g.id} onClick={() => setSize(g.id)}>{g.label}<span className="size-age">{g.age}</span></button>
          ))}
        </div>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <p style={{ fontWeight: 600 }}>2. 옷 사진 올리고 오리기</p>
        <div
          className="drop"
          role="button"
          tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}
        >
          <strong style={{ color: 'var(--ink)' }}>{busy ? '사진을 펼치는 중…' : '아이 옷 사진 올리기'}</strong>
          <span className="small">옷을 평평하게 펼쳐, 사진에 꽉 차게 찍어 주세요. 사진은 이 기기 밖으로 나가지 않아요.</span>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </div>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <p style={{ fontWeight: 600 }}>3. 조각을 골라 {tab === 'blanket' ? '담요 칸에 놓기' : '가방에 붙이기'}</p>
        <div className="tray">
          {garments.map((g, i) => (
            <button key={g.id} aria-pressed={selected === g.id} aria-label={`조각 ${i + 1}${g.source ? '' : ' (샘플 천)'}`} onClick={() => setSelected(g.id)}>
              <img src={g.square} alt="" />
            </button>
          ))}
        </div>
        {sel?.source ? (
          <div className="tray-sel">
            <span className="small muted">{sel.size}호 · 약 {cropCm(sel.crop, sel.size)}cm 조각</span>
            <button className="btn btn-line btn-sm" onClick={() => setEditing(sel.id)}>다시 오리기</button>
            <button className="btn btn-line btn-sm" onClick={() => { setGarments((gs) => gs.filter((x) => x.id !== sel.id)); setSelected(null); }}>빼기</button>
          </div>
        ) : (
          <p className="small muted">지금 보이는 건 샘플 천이에요. 사진을 올리면 우리 아이 옷으로 바뀌어요.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="tabs" role="tablist" aria-label="만들 작품">
        <button role="tab" aria-selected={tab === 'blanket'} onClick={() => setTab('blanket')}>패치워크 담요</button>
        <button role="tab" aria-selected={tab === 'bag'} onClick={() => setTab('bag')}>미니 토트백</button>
      </div>
      {tab === 'blanket' ? (
        <BlanketStudio garments={garments} selected={selected} tray={tray} />
      ) : (
        <BagStudio uploads={garments} selected={selected} tray={tray} />
      )}
      <p className="note">미리 보기는 상상을 돕는 도구예요. 조각의 실제 크기와 배치는 작가가 옷의 무늬와 결을 직접 보고 정합니다. 저장한 그림을 사연과 함께 보내 주시면 최대한 반영할게요.</p>
      {edit?.source && <CropEditor key={edit.id} garment={edit} onDone={(c, s) => recut(edit.id, c, s)} onClose={() => setEditing(null)} />}
    </div>
  );
}
