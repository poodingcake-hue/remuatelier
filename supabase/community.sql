-- =====================================================================
-- 리뮤아틀리에 자랑방 설정
-- Supabase → SQL Editor → New query 에 이 파일 전체를 붙여 넣고 Run 을 누르세요.
-- 여러 번 실행해도 괜찮아요.
-- =====================================================================

-- 1) 글 -----------------------------------------------------------------
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  nickname    text not null check (char_length(nickname) between 1 and 20),
  item        text not null check (char_length(item) between 1 and 30),
  story       text not null check (char_length(story) between 1 and 600),
  photos      text[] not null check (cardinality(photos) between 1 and 4),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  hearts      integer not null default 0 check (hearts >= 0),
  consent     boolean not null check (consent)
);
create index if not exists posts_status_created on public.posts (status, created_at desc);

-- 2) 댓글 ---------------------------------------------------------------
create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 20),
  body        text not null check (char_length(body) between 1 and 300),
  status      text not null default 'approved' check (status in ('approved', 'hidden'))
);
create index if not exists comments_post on public.comments (post_id, created_at);

-- 3) 관리자 (승인하는 사람) ------------------------------------------------
create table if not exists public.admins (email text primary key);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = lower(auth.jwt() ->> 'email'));
$$;

-- 4) 하트: 누구나 +1 (공개된 글에만) ----------------------------------------
create or replace function public.heart(p uuid) returns integer
language sql security definer set search_path = public as $$
  update public.posts set hearts = hearts + 1 where id = p and status = 'approved' returning hearts;
$$;

-- 5) 접근 규칙 (Row Level Security) ----------------------------------------
alter table public.posts    enable row level security;
alter table public.comments enable row level security;
alter table public.admins   enable row level security;   -- 규칙 없음 = 아무도 직접 못 읽음

grant select, insert on public.posts, public.comments to anon, authenticated;
grant update, delete on public.posts, public.comments to authenticated;
grant execute on function public.heart(uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "공개된 글은 누구나 봄" on public.posts;
create policy "공개된 글은 누구나 봄" on public.posts for select
  using (status = 'approved' or public.is_admin());

drop policy if exists "누구나 글 올림 (승인 대기로)" on public.posts;
create policy "누구나 글 올림 (승인 대기로)" on public.posts for insert
  with check (status = 'pending' and hearts = 0);

drop policy if exists "관리자만 글 수정" on public.posts;
create policy "관리자만 글 수정" on public.posts for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "관리자만 글 삭제" on public.posts;
create policy "관리자만 글 삭제" on public.posts for delete using (public.is_admin());

drop policy if exists "공개된 댓글은 누구나 봄" on public.comments;
create policy "공개된 댓글은 누구나 봄" on public.comments for select
  using (status = 'approved' or public.is_admin());

drop policy if exists "공개된 글에 누구나 댓글" on public.comments;
create policy "공개된 글에 누구나 댓글" on public.comments for insert
  with check (status = 'approved' and exists (select 1 from public.posts p where p.id = post_id and p.status = 'approved'));

drop policy if exists "관리자만 댓글 수정" on public.comments;
create policy "관리자만 댓글 수정" on public.comments for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "관리자만 댓글 삭제" on public.comments;
create policy "관리자만 댓글 삭제" on public.comments for delete using (public.is_admin());

-- 6) 사진 저장소 ------------------------------------------------------------
-- 공개 읽기, JPG만, 한 장 2MB까지. 올리기는 uploads/ 폴더에만.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community', 'community', true, 2097152, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];

drop policy if exists "자랑방 사진 올리기" on storage.objects;
create policy "자랑방 사진 올리기" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'community' and (storage.foldername(name))[1] = 'uploads');

drop policy if exists "자랑방 사진 관리자 삭제" on storage.objects;
create policy "자랑방 사진 관리자 삭제" on storage.objects for delete to authenticated
  using (bucket_id = 'community' and public.is_admin());

-- =====================================================================
-- 7) 마지막으로 아래 한 줄의 이메일을 작가님 이메일로 바꿔서 함께 실행하세요.
--    (Authentication → Users 에서 만든 관리자 계정과 같은 이메일)
-- =====================================================================
insert into public.admins (email) values (lower('여기에-작가님-이메일@example.com')) on conflict do nothing;
