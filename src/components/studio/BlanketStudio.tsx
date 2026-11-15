'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { download, PATCH_CM, type Garment } from '@/lib/patch';
import type { BlanketView } from './Blanket3D';

const Blanket3D = dynamic(() => import('./Blanket3D'), {
  ssr: false,
  loading: () => <p className="muted small" style={{ display: 'grid', placeItems: 'center', height: '100%' }}>담요를 펼치는 중…</p>,
});

// 칸 수는 조각 한 칸을 약 15cm로 보고 잡은 값이에요. 실제 재단 기준에 맞춰 바꿔 주세요.
const KINDS = [
  { id: 'mini', label: '작은 담요', cm: '50×60cm', cols: 3, rows: 4, clothes: 7 },
  { id: 'large', label: '큰 담요', cm: '70×110cm', cols: 4, rows: 7, clothes: 17 },
] as const;

export default function BlanketStudio({ garments, selected, tray }: { garments: Garment[]; selected: string | null; tray: ReactNode }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [view, setView] = useState<BlanketView>('flat');
  const [cells, setCells] = useState<(string | null)[]>(Array(12).fill(null));
  const gl = useRef<HTMLCanvasElement | null>(null);
  const total = kind.cols * kind.rows;

  useEffect(() => { setCells((c) => Array.from({ length: total }, (_, i) => c[i] ?? null)); }, [total]);

  const byId = (id: string | null) => garments.find((g) => g.id === id);
  const images = cells.map((id) => byId(id)?.img ?? null);

  const place = (i: number) => {
    if (!selected) return;
    setCells((c) => { const n = [...c]; n[i] = n[i] === selected ? null : selected; return n; });
  };
  const fill = () => {
    if (!garments.length) return;
    // 같은 무늬가 나란히 놓이지 않게 대각선으로 돌려 가며 채웁니다
    setCells((c) => c.map((_, i) => garments[((i % kind.cols) + Math.floor(i / kind.cols) * 2) % garments.length].id));
  };

  const filled = cells.filter(Boolean).length;
  const used = new Set(cells.filter(Boolean)).size;
  const mine = garments.filter((g) => g.source).length;

  return (
    <div className="studio">
      <div className="stack" style={{ gap: 12 }}>
        <div className="canvas3d canvas3d-tall">
          <Blanket3D cols={kind.cols} rows={kind.rows} cells={images} view={view} onPick={place} onCanvas={(c) => { gl.current = c; }} />
          <div className="view-toggle" role="group" aria-label="담요 보는 방법">
            <button aria-pressed={view === 'flat'} onClick={() => setView('flat')}>펼쳐 보기</button>
            <button aria-pressed={view === 'drape'} onClick={() => setView('drape')}>걸쳐 보기</button>
          </div>
        </div>
        <p className="small muted">조각을 고른 뒤 담요의 칸을 누르면 그 자리에 놓여요. 끌면 돌려 볼 수 있어요.</p>

        <details className="flatboard">
          <summary>평면 배치판으로 놓기</summary>
          <div className="blanket" style={{ gridTemplateColumns: `repeat(${kind.cols}, 1fr)` }}>
            {cells.map((id, i) => {
              const g = byId(id);
              return (
                <button key={i} className={g ? '' : 'empty'} onClick={() => place(i)} aria-label={`${Math.floor(i / kind.cols) + 1}줄 ${(i % kind.cols) + 1}번째 칸${g ? ', 조각 있음' : ', 비어 있음'}`}>
                  {g && <img src={g.square} alt="" />}
                </button>
              );
            })}
          </div>
        </details>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <div className="shape-row" role="group" aria-label="담요 크기">
          {KINDS.map((k) => (
            <button key={k.id} aria-pressed={kind.id === k.id} onClick={() => setKind(k)}>{k.label} · {k.cm}</button>
          ))}
        </div>
        {tray}
        <div className="panel meter">
          <div className="meter-row"><span>놓은 조각</span><b>{filled} / {total}칸</b></div>
          <div className="meter-bar"><span style={{ width: `${(filled / total) * 100}%` }} /></div>
          <p className="small muted">
            {kind.label}는 조각 한 칸이 약 {PATCH_CM}cm, 옷은 {kind.clothes}벌쯤 필요해요.
            {mine > 0 ? ` 지금 올린 옷은 ${mine}벌, 담요에 쓴 무늬는 ${used}가지예요.` : ' 옷 사진을 올리면 우리 아이 옷으로 채워 볼 수 있어요.'}
            {mine > 0 && mine < kind.clothes ? ` ${kind.clothes - mine}벌만 더 모이면 돼요.` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-line" onClick={fill}>골고루 채우기</button>
          <button className="btn btn-line" onClick={() => setCells(Array(total).fill(null))}>모두 비우기</button>
          <button className="btn" disabled={!filled} onClick={() => gl.current && download(gl.current.toDataURL('image/png'), 'remu-blanket.png')}>지금 모습 저장</button>
        </div>
      </div>
    </div>
  );
}
