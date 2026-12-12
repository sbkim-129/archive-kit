-- 페어 아카이브가 쓰는 Supabase 표. (2026-09 이사 때 만든 것 — 새 프로젝트를 만들 때 SQL Editor에서 한 번 실행. 여러 번 실행해도 괜찮다)
-- 모든 표는 RLS를 켜고 규칙(policy)을 만들지 않는다 → 공개 열쇠로는 막히고, 서버의 비밀 열쇠로만 읽고 쓴다.
--   decor     : 꾸미기(홈·페어·글 배치와 테마, 뷰 프리셋, 사이트 설정). scope + target_id 한 쌍이 한 줄.
--   app_meta  : 이사 완료 표시, 동기화 잠금(key = sync_lock — 동기화가 도는 동안만 있는 줄) 같은 사이트 내부 기록.
--   guestbook : 방명록. 한 글이 한 줄.
-- 사진 저장소(Storage) site-files는 공개(public)로, 사이트가 처음 사진을 올릴 때 자동으로 만든다(lib/storage/files.ts).

create table if not exists public.decor (
  scope text not null,
  target_id text not null default '',
  name text not null default '',
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (scope, target_id)
);
alter table public.decor enable row level security;

create table if not exists public.app_meta (
  key text primary key,
  value jsonb,
  updated_at timestamptz not null default now()
);
alter table public.app_meta enable row level security;

create table if not exists public.guestbook (
  id text primary key,
  name text not null,
  message text not null,
  created_at timestamptz not null default now(),
  hidden boolean not null default false
);
create index if not exists guestbook_created_at_idx on public.guestbook (created_at desc);
alter table public.guestbook enable row level security;

-- rate_limit : 로그인 실패·방명록 작성 횟수 기록(도배·비밀번호 맞히기 막기). IP는 그대로 저장하지 않고
--              비밀 열쇠와 섞은 해시만 남긴다. 하루 지난 기록은 사이트가 알아서 지운다.
create table if not exists public.rate_limit (
  id bigint generated always as identity primary key,
  bucket text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_limit_lookup_idx on public.rate_limit (bucket, key, created_at desc);
alter table public.rate_limit enable row level security;

-- 사이트의 비밀 열쇠(service_role)에 표 권한을 직접 준다.
-- 2026년 6월부터 새로 만든 Supabase 프로젝트는 새 표를 Data API(사이트가 표를 읽고 쓰는 통로)에 자동으로 열어 주지 않아서,
-- 이 줄이 없으면 사이트가 "permission denied"로 표를 못 읽는다. 공개 열쇠(anon·authenticated)에는 주지 않는다.
-- 이미 권한이 있는 프로젝트에서 다시 실행해도 괜찮다.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.decor, public.app_meta, public.guestbook, public.rate_limit to service_role;
grant usage, select on sequence public.rate_limit_id_seq to service_role;
