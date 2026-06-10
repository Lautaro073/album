alter table public.memories
  alter column created_by drop not null;

drop policy if exists "authorized users can read memories" on public.memories;
drop policy if exists "authorized users can insert memories" on public.memories;
drop policy if exists "authorized users can read memory images" on public.memory_images;
drop policy if exists "authorized users can insert memory images" on public.memory_images;

create policy "public album memories are readable"
  on public.memories for select
  to anon, authenticated
  using (true);

create policy "public album memory images are readable"
  on public.memory_images for select
  to anon, authenticated
  using (true);
