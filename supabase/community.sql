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

-- =====================================================================
-- 2단계: 이모티콘 반응 · 답글 · 글쓴이 표시
-- (이 파일 전체를 다시 실행해도 괜찮아요)
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

alter table public.posts    add column if not exists reactions   jsonb   not null default '{}'::jsonb;
alter table public.posts    add column if not exists author_hash text;
alter table public.comments add column if not exists parent_id   uuid    references public.comments (id) on delete cascade;
alter table public.comments add column if not exists role        text    not null default 'guest';
alter table public.comments add column if not exists likes       integer not null default 0;
update public.posts set reactions = jsonb_build_object('❤️', hearts) where hearts > 0 and reactions = '{}'::jsonb;

-- 글쓴이 열쇠(author_hash)는 아무도 읽지 못하게: 읽을 수 있는 칸만 열어 둡니다
revoke select, insert, update on public.posts from anon, authenticated;
grant select (id, created_at, nickname, item, story, photos, status, hearts, reactions) on public.posts to anon, authenticated;
grant insert (id, nickname, item, story, photos, consent, author_hash) on public.posts to anon, authenticated;
grant update (status) on public.posts to authenticated;

-- 댓글은 아래 add_comment 로만 씁니다 (글쓴이·작가 표시를 속일 수 없게)
revoke insert, update on public.comments from anon, authenticated;
grant update (status) on public.comments to authenticated;
drop policy if exists "공개된 글에 누구나 댓글" on public.comments;

create or replace function public.add_comment(p_post uuid, p_parent uuid, p_nickname text, p_body text, p_key text default null)
returns public.comments
language plpgsql security definer set search_path = public, extensions as $$
declare
  r public.comments;
  v_role text := 'guest';
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_hash text;
  v_post_nick text;
begin
  select author_hash, nickname into v_hash, v_post_nick from public.posts where id = p_post and status = 'approved';
  if not found then raise exception '공개된 글이 아니에요'; end if;
  if p_parent is not null and not exists (
    select 1 from public.comments where id = p_parent and post_id = p_post and parent_id is null and status = 'approved'
  ) then raise exception '답글을 달 댓글이 없어요'; end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 300 then raise exception '댓글은 1~300자예요'; end if;

  if public.is_admin() then
    v_role := 'atelier'; v_nick := '리뮤아틀리에';
  elsif p_key is not null and v_hash is not null and encode(digest(p_key, 'sha256'), 'hex') = v_hash then
    v_role := 'author'; v_nick := v_post_nick;
  end if;
  if char_length(v_nick) not between 1 and 20 then raise exception '이름은 1~20자예요'; end if;

  insert into public.comments (post_id, parent_id, nickname, body, role)
  values (p_post, p_parent, v_nick, btrim(p_body), v_role) returning * into r;
  return r;
end $$;
grant execute on function public.add_comment(uuid, uuid, text, text, text) to anon, authenticated;

-- 이 기기에서 쓴 글인지 확인 (열쇠가 맞는지만 알려 줌)
create or replace function public.is_author(p_post uuid, p_key text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from public.posts where id = p_post and author_hash = encode(digest(p_key, 'sha256'), 'hex'));
$$;
grant execute on function public.is_author(uuid, text) to anon, authenticated;

-- 이모티콘 반응: 정해진 다섯 가지만, +1 또는 -1
create or replace function public.react(p uuid, e text, d integer default 1) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if e not in ('❤️', '🥹', '👏', '🧸', '🌷') then raise exception '없는 반응이에요'; end if;
  d := case when d < 0 then -1 else 1 end;
  update public.posts
     set reactions = jsonb_set(reactions, array[e], to_jsonb(greatest(0, coalesce((reactions ->> e)::int, 0) + d))),
         hearts = case when e = '❤️' then greatest(0, hearts + d) else hearts end
   where id = p and status = 'approved'
  returning reactions into r;
  return r;
end $$;
grant execute on function public.react(uuid, text, integer) to anon, authenticated;

-- 댓글 좋아요
create or replace function public.like_comment(c uuid, d integer default 1) returns integer
language sql security definer set search_path = public as $$
  update public.comments set likes = greatest(0, likes + case when d < 0 then -1 else 1 end)
   where id = c and status = 'approved' returning likes;
$$;
grant execute on function public.like_comment(uuid, integer) to anon, authenticated;

-- =====================================================================
-- 3단계: 차단 (IP + 기기)
-- 글·댓글을 쓸 때 IP와 기기 표시를 함께 저장하고(공개 안 됨),
-- 차단 목록에 있으면 글·댓글을 쓰지 못하게 막습니다.
-- =====================================================================
alter table public.posts    add column if not exists ip_list   text[];
alter table public.posts    add column if not exists device_id text;
alter table public.comments add column if not exists ip_list   text[];
alter table public.comments add column if not exists device_id text;

create table if not exists public.blocks (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ips        text[] not null default '{}',
  device_id  text,
  nickname   text,
  note       text
);
alter table public.blocks enable row level security;
revoke all on public.blocks from anon, authenticated;
grant select, delete on public.blocks to authenticated;
drop policy if exists "관리자만 차단 목록 봄" on public.blocks;
create policy "관리자만 차단 목록 봄" on public.blocks for select using (public.is_admin());
drop policy if exists "관리자만 차단 풂" on public.blocks;
create policy "관리자만 차단 풂" on public.blocks for delete using (public.is_admin());

-- 요청한 사람의 IP 후보들 (Supabase가 붙여 주는 헤더에서)
create or replace function public.request_ips() returns text[]
language plpgsql stable as $$
declare h json; out text[] := '{}'; v text;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then return out; end;
  if h is null then return out; end if;
  foreach v in array array[h ->> 'cf-connecting-ip', h ->> 'x-real-ip', split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)] loop
    v := nullif(btrim(coalesce(v, '')), '');
    if v is not null and not v = any(out) then out := out || v; end if;
  end loop;
  return out;
end $$;

-- 글·댓글을 쓸 때마다: IP 기록 → 차단 목록과 비교
create or replace function public.stamp_and_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.ip_list := public.request_ips();
  if not public.is_admin() and exists (
    select 1 from public.blocks b
     where (b.ips && new.ip_list and cardinality(new.ip_list) > 0)
        or (b.device_id is not null and b.device_id = new.device_id)
  ) then
    raise exception '작성이 제한된 사용자예요' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists posts_stamp on public.posts;
create trigger posts_stamp before insert on public.posts for each row execute function public.stamp_and_check();
drop trigger if exists comments_stamp on public.comments;
create trigger comments_stamp before insert on public.comments for each row execute function public.stamp_and_check();

-- IP와 기기 표시는 아무도 직접 읽지 못하게 (댓글도 읽을 칸만 열기)
revoke select on public.comments from anon, authenticated;
grant select (id, created_at, post_id, parent_id, nickname, body, status, role, likes) on public.comments to anon, authenticated;
grant delete on public.comments to authenticated;
grant insert (id, nickname, item, story, photos, consent, author_hash, device_id) on public.posts to anon, authenticated;

-- 댓글 쓰기: 기기 표시(p_device)를 함께 받도록 바꿉니다
drop function if exists public.add_comment(uuid, uuid, text, text, text);
create or replace function public.add_comment(p_post uuid, p_parent uuid, p_nickname text, p_body text, p_key text default null, p_device text default null)
returns public.comments
language plpgsql security definer set search_path = public, extensions as $$
declare
  r public.comments;
  v_role text := 'guest';
  v_nick text := btrim(coalesce(p_nickname, ''));
  v_hash text;
  v_post_nick text;
begin
  select author_hash, nickname into v_hash, v_post_nick from public.posts where id = p_post and status = 'approved';
  if not found then raise exception '공개된 글이 아니에요'; end if;
  if p_parent is not null and not exists (
    select 1 from public.comments where id = p_parent and post_id = p_post and parent_id is null and status = 'approved'
  ) then raise exception '답글을 달 댓글이 없어요'; end if;
  if char_length(btrim(coalesce(p_body, ''))) not between 1 and 300 then raise exception '댓글은 1~300자예요'; end if;

  if public.is_admin() then
    v_role := 'atelier'; v_nick := '리뮤아틀리에';
  elsif p_key is not null and v_hash is not null and encode(digest(p_key, 'sha256'), 'hex') = v_hash then
    v_role := 'author'; v_nick := v_post_nick;
  end if;
  if char_length(v_nick) not between 1 and 20 then raise exception '이름은 1~20자예요'; end if;

  insert into public.comments (post_id, parent_id, nickname, body, role, device_id)
  values (p_post, p_parent, v_nick, btrim(p_body), v_role, left(p_device, 64)) returning * into r;
  r.ip_list := null; r.device_id := null;   -- 돌려줄 때는 지움
  return r;
end $$;
grant execute on function public.add_comment(uuid, uuid, text, text, text, text) to anon, authenticated;

-- 관리자: 이 글/댓글을 쓴 사람 차단 (+ 그 사람의 다른 글·댓글 모두 숨기기)
create or replace function public.block_author(p_kind text, p_id uuid, p_note text default null, p_hide_all boolean default true)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_ips text[]; v_dev text; v_nick text; n integer := 0; m integer := 0;
begin
  if not public.is_admin() then raise exception '관리자만 할 수 있어요'; end if;
  if p_kind = 'post' then
    select ip_list, device_id, nickname into v_ips, v_dev, v_nick from public.posts where id = p_id;
  else
    select ip_list, device_id, nickname into v_ips, v_dev, v_nick from public.comments where id = p_id;
  end if;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if coalesce(cardinality(v_ips), 0) = 0 and v_dev is null then raise exception '이 글에는 차단할 정보가 없어요 (차단 기능 전에 쓴 글)'; end if;

  insert into public.blocks (ips, device_id, nickname, note) values (coalesce(v_ips, '{}'), v_dev, v_nick, left(p_note, 200));

  if p_hide_all then
    update public.posts set status = 'hidden'
     where status <> 'hidden' and ((ip_list && v_ips and cardinality(v_ips) > 0) or (v_dev is not null and device_id = v_dev));
    get diagnostics n = row_count;
    update public.comments set status = 'hidden'
     where status <> 'hidden' and ((ip_list && v_ips and cardinality(v_ips) > 0) or (v_dev is not null and device_id = v_dev));
    get diagnostics m = row_count;
  end if;
  return n + m;
end $$;
revoke execute on function public.block_author(text, uuid, text, boolean) from anon;
grant execute on function public.block_author(text, uuid, text, boolean) to authenticated;
