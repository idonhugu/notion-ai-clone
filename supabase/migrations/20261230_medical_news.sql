-- ==============================================================================
-- UK Medical News & Guideline Radar
-- Run in: Supabase Dashboard -> SQL Editor
-- ==============================================================================

create table if not exists public.medical_news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text not null,
  url text not null unique,
  published_at timestamptz,
  summary text not null,
  matched_doc_ids jsonb not null default '[]'::jsonb,
  matched_doc_titles jsonb not null default '[]'::jsonb,
  status text not null default 'unread' check (status in ('unread', 'dismissed', 'applied')),
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_medical_news_status_published
  on public.medical_news (status, published_at desc);

alter table public.medical_news enable row level security;

drop policy if exists "Allow read medical_news" on public.medical_news;
create policy "Allow read medical_news"
  on public.medical_news
  for select
  using (true);

drop policy if exists "Allow insert medical_news" on public.medical_news;
create policy "Allow insert medical_news"
  on public.medical_news
  for insert
  with check (true);

drop policy if exists "Allow update medical_news" on public.medical_news;
create policy "Allow update medical_news"
  on public.medical_news
  for update
  using (true)
  with check (true);
