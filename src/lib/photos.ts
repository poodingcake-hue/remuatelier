// 사진 자동 연결 (빌드할 때 한 번 확인합니다)
// public/photos/ 아래에 정해진 이름으로 사진을 올리면 그 자리가 실제 사진으로 바뀝니다.
// 사진이 없으면 지금처럼 천 무늬 그림이 그대로 나옵니다.
// 자리와 이름은 public/photos/사진 넣는 법.md 를 보세요.
import fs from 'node:fs';
import path from 'node:path';
import type { CSSProperties } from 'react';
import { fabric } from './fabrics';

const DIR = path.join(process.cwd(), 'public', 'photos');
const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG', 'WEBP'];
const BASE = process.env.PAGES_BASE_PATH ?? '';

/** 예: photo('hero/01') → '/remuatelier/photos/hero/01.jpg' (파일이 없으면 null) */
export function photo(name: string): string | null {
  for (const ext of EXTS) {
    const file = path.join(DIR, `${name}.${ext}`);
    if (fs.existsSync(file)) {
      // 사진을 바꿔 올리면 브라우저가 옛 사진을 붙잡고 있지 않도록 수정 시각을 붙입니다
      const v = Math.floor(fs.statSync(file).mtimeMs / 1000);
      return `${BASE}/photos/${name}.${ext}?v=${v}`;
    }
  }
  return null;
}

/** 사진이 있으면 사진을, 없으면 i번 천 무늬를 배경으로 씁니다. */
export function photoOr(name: string, fallback: number): CSSProperties {
  const src = photo(name);
  return src ? { background: `url("${src}") center / cover no-repeat, #efe7d6` } : fabric(fallback);
}

const two = (n: number) => String(n).padStart(2, '0');
export const nth = (folder: string, i: number) => `${folder}/${two(i + 1)}`;
