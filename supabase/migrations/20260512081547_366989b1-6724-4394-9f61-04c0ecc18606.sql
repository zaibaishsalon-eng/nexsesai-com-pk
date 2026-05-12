
insert into storage.buckets (id, name, public) values ('user-images', 'user-images', true);

create policy "Public read user-images" on storage.objects for select using (bucket_id = 'user-images');
create policy "Users upload own images" on storage.objects for insert to authenticated with check (bucket_id = 'user-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own images" on storage.objects for update to authenticated using (bucket_id = 'user-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own images" on storage.objects for delete to authenticated using (bucket_id = 'user-images' and (storage.foldername(name))[1] = auth.uid()::text);
