-- ==============================================================================
-- Private Red Whale Source Files (Single-User Authenticated Storage)
-- Run in: Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Add nullable source_file_path column on public.documents
alter table public.documents
  add column if not exists source_file_path text default null;

comment on column public.documents.source_file_path is
  'Private Supabase Storage object path inside red-whale-private bucket (e.g. <docId>/original.pdf). Never public.';

-- 2. Ensure private Storage bucket exists (public = false, 20 MB max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'red-whale-private',
  'red-whale-private',
  false,
  20971520,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

-- 3. Strict Storage RLS policies (authenticated users only — never anon/public)
drop policy if exists "Authenticated read red-whale-private objects" on storage.objects;
create policy "Authenticated read red-whale-private objects"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'red-whale-private' and auth.uid() is not null);

drop policy if exists "Authenticated upload red-whale-private objects" on storage.objects;
create policy "Authenticated upload red-whale-private objects"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'red-whale-private' and auth.uid() is not null);

drop policy if exists "Authenticated update red-whale-private objects" on storage.objects;
create policy "Authenticated update red-whale-private objects"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'red-whale-private' and auth.uid() is not null)
  with check (bucket_id = 'red-whale-private' and auth.uid() is not null);

drop policy if exists "Authenticated delete red-whale-private objects" on storage.objects;
create policy "Authenticated delete red-whale-private objects"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'red-whale-private' and auth.uid() is not null);
