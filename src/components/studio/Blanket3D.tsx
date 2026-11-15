'use client';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export type BlanketView = 'flat' | 'drape';

const CELL = 160, BIND = 30; // 텍스처 픽셀: 한 칸, 테두리(바이어스)

/** 조각들을 한 장의 담요 그림으로 그립니다 (3D 표면과 PNG 저장에 함께 씀). */
export function drawBlanket(cv: HTMLCanvasElement, cols: number, rows: number, cells: (HTMLImageElement | null)[], active: number | null = null) {
  cv.width = cols * CELL + BIND * 2;
  cv.height = rows * CELL + BIND * 2;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setLineDash([9, 7]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(196,85,59,.55)';
  ctx.strokeRect(BIND / 2, BIND / 2, cv.width - BIND, cv.height - BIND);
  for (let i = 0; i < cols * rows; i++) {
    const x = BIND + (i % cols) * CELL, y = BIND + Math.floor(i / cols) * CELL;
    const img = cells[i];
    if (img) ctx.drawImage(img, x, y, CELL, CELL);
    else { ctx.fillStyle = i === active ? '#fff7e2' : '#f8f3e9'; ctx.fillRect(x, y, CELL, CELL); }
    // 누빔 음영: 칸 가장자리를 살짝 눌러 도톰해 보이게
    const g = ctx.createRadialGradient(x + CELL / 2, y + CELL / 2, CELL * 0.25, x + CELL / 2, y + CELL / 2, CELL * 0.75);
    g.addColorStop(0, 'rgba(60,50,40,0)'); g.addColorStop(1, 'rgba(60,50,40,.16)');
    ctx.fillStyle = g; ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = img ? 'rgba(255,255,255,.9)' : 'rgba(185,167,143,.9)';
    ctx.strokeRect(x + 8, y + 8, CELL - 16, CELL - 16);
  }
}

function Quilt({ cols, rows, cells, view, onPick }: { cols: number; rows: number; cells: (HTMLImageElement | null)[]; view: BlanketView; onPick: (i: number) => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  const k = useRef(view === 'drape' ? 1 : 0);

  const { geo, flat, drape, tex, cv } = useMemo(() => {
    const cv = document.createElement('canvas');
    drawBlanket(cv, cols, rows, []);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    const H = 2.5, W = (H * cv.width) / cv.height;
    const geo = new THREE.PlaneGeometry(W, H, cols * 12, rows * 12);
    const uv = geo.attributes.uv, n = uv.count;
    const flat = new Float32Array(n * 3), drape = new Float32Array(n * 3);
    const bu = BIND / cv.width, bv = BIND / cv.height;
    const r = 0.1, Lb = H * 0.3, Lf = H - Math.PI * r - Lb;

    for (let i = 0; i < n; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      const x = (u - 0.5) * W;
      // 칸 안에서의 위치 → 솜이 든 것처럼 볼록하게
      const cu = ((u - bu) / (1 - 2 * bu)) * cols, cvv = ((v - bv) / (1 - 2 * bv)) * rows;
      const inside = cu > 0 && cu < cols && cvv > 0 && cvv < rows;
      const puff = inside ? 0.04 * Math.pow(Math.abs(Math.sin(Math.PI * cu) * Math.sin(Math.PI * cvv)), 0.6) : 0.012;

      // 펼친 모습: 벽에 건 듯 살짝 물결
      flat[i * 3] = x;
      flat[i * 3 + 1] = (v - 0.5) * H;
      flat[i * 3 + 2] = puff + 0.035 * Math.sin(x * 2.6 + v * 3.1) + 0.02 * Math.cos(v * 7);

      // 걸친 모습: 봉을 넘어 앞뒤로 늘어뜨림
      const t = v * H;
      let y: number, z: number, ny = 0, nz = 1, sway = 0;
      if (t < Lf) { y = t - Lf; z = r; sway = (Lf - t) / Lf; }
      else if (t < Lf + Math.PI * r) { const a = (t - Lf) / r; y = r * Math.sin(a); z = r * Math.cos(a); ny = Math.sin(a); nz = Math.cos(a); }
      else { y = -(t - Lf - Math.PI * r); z = -r; nz = -1; sway = -(t - Lf - Math.PI * r) / Lb * 0.5; }
      const fold = 0.07 * Math.sin(x * 4.4 + 0.6) * sway + 0.03 * Math.sin(x * 9) * sway * sway;
      drape[i * 3] = x * (1 - 0.04 * Math.abs(sway));
      drape[i * 3 + 1] = y + ny * puff + Lf / 2;
      drape[i * 3 + 2] = z + nz * puff + fold;
    }
    return { geo, flat, drape, tex, cv };
  }, [cols, rows]);

  useEffect(() => () => { geo.dispose(); tex.dispose(); }, [geo, tex]);

  // 조각이 바뀌면 표면 그림을 다시 그립니다
  useEffect(() => { drawBlanket(cv, cols, rows, cells); tex.needsUpdate = true; }, [cells, cols, rows, cv, tex]);

  const applied = useRef(-1);
  useEffect(() => { applied.current = -1; }, [geo]); // 담요 크기가 바뀌면 모양을 다시 입힙니다
  useFrame((_, dt) => {
    const target = view === 'drape' ? 1 : 0;
    k.current += (target - k.current) * Math.min(1, dt * 3.2);
    if (Math.abs(target - k.current) < 0.001) k.current = target;
    if (applied.current === k.current) return;
    applied.current = k.current;
    const e = k.current * k.current * (3 - 2 * k.current);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i++) arr[i] = flat[i] + (drape[i] - flat[i]) * e;
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || !e.uv) return; // 돌려 보던 중이면 무시
    e.stopPropagation();
    const c = Math.floor((e.uv.x * cv.width - BIND) / CELL), rw = Math.floor(((1 - e.uv.y) * cv.height - BIND) / CELL);
    if (c >= 0 && c < cols && rw >= 0 && rw < rows) onPick(rw * cols + c);
  };

  return (
    <group>
      <mesh ref={mesh} geometry={geo} onClick={pick} castShadow>
        <meshStandardMaterial map={tex} roughness={0.96} side={THREE.DoubleSide} />
      </mesh>
      {/* 담요를 걸어 둔 나무 봉 */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, (2.5 - Math.PI * 0.1 - 2.5 * 0.3) / 2 + 0.0, 0]} visible={view === 'drape'}>
        <cylinderGeometry args={[0.07, 0.07, 3.4, 24]} />
        <meshStandardMaterial color="#c9a977" roughness={0.7} />
      </mesh>
    </group>
  );
}

export default function Blanket3D(props: { cols: number; rows: number; cells: (HTMLImageElement | null)[]; view: BlanketView; onPick: (i: number) => void; onCanvas: (c: HTMLCanvasElement) => void }) {
  const { onCanvas, ...rest } = props;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [1.5, 0.5, 4.6], fov: 36 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      onCreated={({ gl }) => onCanvas(gl.domElement)}
    >
      <color attach="background" args={['#f6f1e7']} />
      <hemisphereLight args={['#fffdf8', '#e2d5bb', 1.35]} />
      <directionalLight position={[2.5, 3, 4]} intensity={1.7} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-3, 1, -3]} intensity={0.6} />
      <Quilt {...rest} />
      <ContactShadows position={[0, -1.5, 0]} opacity={0.3} scale={6} blur={2.6} far={2} />
      <OrbitControls enablePan={false} minDistance={3} maxDistance={7} minPolarAngle={0.5} maxPolarAngle={2} />
    </Canvas>
  );
}
