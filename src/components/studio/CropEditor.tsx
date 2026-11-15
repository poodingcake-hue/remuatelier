'use client';
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { clampCrop, cropCm, GARMENT_SIZES, garmentWidth, PATCH_CM, type Crop, type Garment } from '@/lib/patch';

const STAGE = 640; // 캔버스 내부 해상도

/** 옷 사진 위에서 가위질할 자리를 직접 고르는 창 */
export default function CropEditor({ garment, onDone, onClose }: { garment: Garment; onDone: (crop: Crop, size: number) => void; onClose: () => void }) {
  const img = garment.source!;
  const [crop, setCrop] = useState<Crop>(garment.crop);
  const [size, setSize] = useState(garment.size);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null);

  // 사진을 창 안에 통째로 보여 줄 때의 배율과 여백
  const k = STAGE / Math.max(img.width, img.height);
  const ox = (STAGE - img.width * k) / 2, oy = (STAGE - img.height * k) / 2;
  const short = Math.min(img.width, img.height);

  useEffect(() => { dialog.current?.showModal(); }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const side = crop.frac * short * k;
    const x = ox + crop.cx * img.width * k - side / 2, y = oy + crop.cy * img.height * k - side / 2;
    ctx.clearRect(0, 0, STAGE, STAGE);
    ctx.drawImage(img, ox, oy, img.width * k, img.height * k);
    // 오려낼 자리 밖은 어둡게
    ctx.fillStyle = 'rgba(46,51,82,.55)';
    ctx.beginPath();
    ctx.rect(0, 0, STAGE, STAGE);
    ctx.rect(x, y, side, side);
    ctx.fill('evenodd');
    // 가위선
    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fffdf8';
    ctx.strokeRect(x, y, side, side);
    ctx.setLineDash([]);
    // 시접 안쪽(실제 보이는 자리) 안내선
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,253,248,.7)';
    ctx.strokeRect(x + side * 0.06, y + side * 0.06, side * 0.88, side * 0.88);
  }, [crop, img, k, ox, oy, short]);

  const toImage = useCallback((e: RPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * STAGE, y: ((e.clientY - r.top) / r.height) * STAGE };
  }, []);

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toImage(e);
    // 가위선 밖을 누르면 그 자리로 바로 옮깁니다
    const next = clampCrop({ ...crop, cx: (p.x - ox) / (img.width * k), cy: (p.y - oy) / (img.height * k) }, img);
    const side = crop.frac * short * k;
    const inside = Math.abs(p.x - (ox + crop.cx * img.width * k)) < side / 2 && Math.abs(p.y - (oy + crop.cy * img.height * k)) < side / 2;
    const start = inside ? crop : next;
    if (!inside) setCrop(next);
    drag.current = { ...p, crop: start };
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const p = toImage(e), d = drag.current;
    setCrop(clampCrop({ ...d.crop, cx: d.crop.cx + (p.x - d.x) / (img.width * k), cy: d.crop.cy + (p.y - d.y) / (img.height * k) }, img));
  };
  const up = () => { drag.current = null; };

  const cm = cropCm(crop, size);
  const diff = cm - PATCH_CM;
  const hint = Math.abs(diff) < 1 ? '담요 한 칸에 꼭 맞는 크기예요.'
    : diff < 0 ? '담요 한 칸보다 작아요. 무늬가 크게 확대되어 들어가요.'
    : '담요 한 칸보다 넓어요. 무늬가 조금 작게 들어가요.';

  return (
    <dialog ref={dialog} className="crop" onClose={onClose} aria-label="옷 사진에서 조각 오리기">
      <div className="crop-in">
        <div className="stack" style={{ gap: 6 }}>
          <h3>어느 자리를 오릴까요?</h3>
          <p className="small muted">점선 네모를 끌어서 간직하고 싶은 무늬 위에 놓아 주세요. 안쪽 실선이 완성품에 보이는 자리예요.</p>
        </div>
        <canvas ref={canvas} width={STAGE} height={STAGE} className="crop-canvas" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        <label className="range-row">조각 크기
          <input type="range" min={0.2} max={1} step={0.005} value={crop.frac} onChange={(e) => setCrop((c) => clampCrop({ ...c, frac: Number(e.target.value) }, img))} />
        </label>
        <div className="crop-size">
          <span className="small muted">이 옷의 호수</span>
          <div className="shape-row" role="group" aria-label="옷 호수">
            {GARMENT_SIZES.map((g) => (
              <button key={g.id} type="button" aria-pressed={size === g.id} onClick={() => setSize(g.id)} title={g.age}>{g.label}</button>
            ))}
          </div>
        </div>
        <p className="note" aria-live="polite">
          <b>약 {cm}cm 조각</b> · {hint}
          <br /><span className="small">{GARMENT_SIZES.find((g) => g.id === size)?.age} 옷의 몸판 너비를 약 {garmentWidth(size)}cm로 보고, 옷이 사진에 꽉 차게 찍혔다고 가늠한 크기예요.</span>
        </p>
        <div className="crop-actions">
          <button type="button" className="btn btn-line" onClick={() => setCrop((c) => clampCrop({ ...c, frac: PATCH_CM / garmentWidth(size) }, img))}>담요 한 칸({PATCH_CM}cm)에 맞추기</button>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn btn-line" onClick={() => dialog.current?.close()}>취소</button>
          <button type="button" className="btn" onClick={() => onDone(crop, size)}>이 자리로 오리기</button>
        </div>
      </div>
    </dialog>
  );
}
