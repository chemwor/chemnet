-- ════════════════════════════════════════════════════════════════════════
-- 100 Miles in a Month · visitors' logbook (ADDITIVE)
-- ════════════════════════════════════════════════════════════════════════
-- The "Sign the logbook" guestbook on 100miles.ericchemwor.com. Same shape
-- and policies as kili_guestbook (the Kilimanjaro site's register): the
-- publishable key may insert an entry or read un-hidden ones, nothing else.
-- Hide spam by setting hidden = true in the dashboard.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists public.hundred_guestbook (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  location   text check (location is null or char_length(location) <= 80),
  message    text not null check (char_length(btrim(message)) between 1 and 500),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists hundred_guestbook_created_idx
  on public.hundred_guestbook (created_at desc);

alter table public.hundred_guestbook enable row level security;

drop policy if exists "anon can read visible entries" on public.hundred_guestbook;
create policy "anon can read visible entries"
  on public.hundred_guestbook for select to anon
  using (hidden = false);

drop policy if exists "anon can sign the logbook" on public.hundred_guestbook;
create policy "anon can sign the logbook"
  on public.hundred_guestbook for insert to anon
  with check (hidden = false);

comment on table public.hundred_guestbook is
  'Visitor logbook for 100miles.ericchemwor.com. Public insert/read via RLS; hidden = true takes an entry down.';
