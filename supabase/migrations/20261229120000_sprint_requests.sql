-- Impact Sprint sign-ups from changeview.app/sprint. Written by api/sprint-request.js
-- with the service role. RLS on with no policies, so the public can't read or write it.
create table if not exists public.sprint_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text not null,
  changes text[] not null default '{}',
  people text,
  message text,
  source text,
  status text not null default 'new'
);
alter table public.sprint_requests enable row level security;
create index if not exists sprint_requests_created_at_idx on public.sprint_requests (created_at desc);
