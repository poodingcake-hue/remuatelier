'use client';
// 자랑방(커뮤니티) 연결 설정.
// 아래 두 값은 사이트에 공개돼도 괜찮은 값이에요. (접근 규칙은 supabase/community.sql)
// 절대 secret 키나 service_role 키를 여기에 넣지 마세요.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://ulwzkawhtqrtrhwktgjs.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_HLn0mn29tJozcMCMeeQB0A_iCTO_do1';

export const BUCKET = 'community';
export const ITEMS = ['패치워크 담요 (큰)', '패치워크 담요 (작은)', '패브릭 바구니', '복주머니', '파우치', '동물 인형', '미니 토트백', '기타'];

export type Post = {
  id: string; created_at: string; nickname: string; item: string; story: string;
  photos: string[]; status: 'pending' | 'approved' | 'hidden'; hearts: number;
  comments?: { count: number }[];
};
export type Comment = { id: string; created_at: string; post_id: string; nickname: string; body: string; status: 'approved' | 'hidden' };

let client: SupabaseClient | null = null;
export const ready = () => Boolean(SUPABASE_URL && SUPABASE_KEY);
export function sb(): SupabaseClient {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'remu-community-auth' } });
  return client;
}

export const photoUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;

/** 사진을 긴 변 1600px, 약 600KB 이하 JPG로 줄입니다. */
export async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85;
  let blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg', q));
  while (blob.size > 620_000 && q > 0.5) { q -= 0.08; blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg', q)); }
  return blob;
}

export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return '방금';
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

// 하트는 기기마다 한 번만 (기기에 기억)
const HKEY = 'remu-hearts';
export const hearted = (): string[] => { try { return JSON.parse(localStorage.getItem(HKEY) ?? '[]'); } catch { return []; } };
export const markHeart = (id: string) => { try { localStorage.setItem(HKEY, JSON.stringify([...hearted(), id])); } catch { /* */ } };
