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
  reactions: Record<string, number>;
  comments?: { count: number }[];
};
export type Role = 'guest' | 'author' | 'atelier';
export type Comment = {
  id: string; created_at: string; post_id: string; parent_id: string | null;
  nickname: string; body: string; status: 'approved' | 'hidden'; role: Role; likes: number;
};

/** 글을 읽을 때 가져오는 칸 (글쓴이 열쇠는 아무도 읽을 수 없어요) */
export const POST_COLS = 'id, created_at, nickname, item, story, photos, status, hearts, reactions';
export const COMMENT_COLS = 'id, created_at, post_id, parent_id, nickname, body, status, role, likes';

/** 이 기기의 표시 (차단할 때 IP와 함께 씀). 기기에만 저장돼요. */
export function deviceId(): string | null {
  try {
    let d = localStorage.getItem('remu-device');
    if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('remu-device', d); }
    return d;
  } catch { return null; }
}

/** 서버 오류를 사람 말로 */
export const blockedMsg = (e: { message?: string } | null) =>
  e?.message?.includes('제한') ? '이 기기나 인터넷 주소에서는 글을 쓸 수 없도록 제한되어 있어요.' : null;

export const EMOJIS = [
  { e: '❤️', label: '좋아요' }, { e: '🥹', label: '뭉클해요' }, { e: '👏', label: '멋져요' },
  { e: '🧸', label: '포근해요' }, { e: '🌷', label: '예뻐요' },
] as const;
export const totalReactions = (p: Post) => Object.values(p.reactions ?? {}).reduce((a, b) => a + b, 0);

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

// 이 기기에서 누른 반응·좋아요 기억 (같은 반응을 두 번 세지 않게)
function memo(key: string) {
  const read = (): string[] => { try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; } };
  return {
    has: (id: string) => read().includes(id),
    set: (id: string, on: boolean) => {
      try { localStorage.setItem(key, JSON.stringify(on ? [...new Set([...read(), id])] : read().filter((x) => x !== id))); } catch { /* */ }
    },
  };
}
export const myReactions = memo('remu-reactions');
export const myLikes = memo('remu-comment-likes');

// 글쓴이 열쇠: 자랑을 올린 기기에만 저장. 이 열쇠로 댓글을 달면 "글쓴이"로 표시돼요.
const AKEY = 'remu-author-keys';
const readKeys = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(AKEY) ?? '{}'); } catch { return {}; } };
export const authorKey = (postId: string): string | null => readKeys()[postId] ?? null;
export const saveAuthorKey = (postId: string, key: string) => { try { localStorage.setItem(AKEY, JSON.stringify({ ...readKeys(), [postId]: key })); } catch { /* */ } };
export async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24))).map((b) => b.toString(16).padStart(2, '0')).join('');
