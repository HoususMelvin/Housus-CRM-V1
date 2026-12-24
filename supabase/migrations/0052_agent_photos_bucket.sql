-- 0052: Ensure public agent-photos storage bucket and owner upload policies exist.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'agent-photos',
  'agent-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "agent_photos_public_read" on storage.objects;
create policy "agent_photos_public_read" on storage.objects for select
using (bucket_id = 'agent-photos');

drop policy if exists "agent_photos_auth_insert" on storage.objects;
create policy "agent_photos_auth_insert" on storage.objects for insert
to authenticated
with check (
  bucket_id = 'agent-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "agent_photos_auth_update" on storage.objects;
create policy "agent_photos_auth_update" on storage.objects for update
to authenticated
using (
  bucket_id = 'agent-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "agent_photos_auth_delete" on storage.objects;
create policy "agent_photos_auth_delete" on storage.objects for delete
to authenticated
using (
  bucket_id = 'agent-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
