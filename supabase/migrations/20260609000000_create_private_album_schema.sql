create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  is_authorized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  memory_date date,
  location text not null default '',
  sort_order integer not null default 0,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.memory_images (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  cloudinary_public_id text not null,
  secure_url text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists memories_sort_order_idx on public.memories(sort_order, created_at);
create index if not exists memory_images_memory_id_sort_order_idx on public.memory_images(memory_id, sort_order);

alter table public.profiles enable row level security;
alter table public.memories enable row level security;
alter table public.memory_images enable row level security;

create or replace function public.is_authorized_album_user()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.is_authorized = true
  );
$$;

drop policy if exists "authorized users can read profiles" on public.profiles;
drop policy if exists "users can read own profile" on public.profiles;
create policy "users can read own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "authorized users can read memories" on public.memories;
create policy "authorized users can read memories"
  on public.memories for select
  to authenticated
  using (public.is_authorized_album_user());

drop policy if exists "authorized users can insert memories" on public.memories;
create policy "authorized users can insert memories"
  on public.memories for insert
  to authenticated
  with check (public.is_authorized_album_user() and created_by = auth.uid());

drop policy if exists "authorized users can read memory images" on public.memory_images;
create policy "authorized users can read memory images"
  on public.memory_images for select
  to authenticated
  using (public.is_authorized_album_user());

drop policy if exists "authorized users can insert memory images" on public.memory_images;
create policy "authorized users can insert memory images"
  on public.memory_images for insert
  to authenticated
  with check (
    public.is_authorized_album_user()
    and exists (
      select 1
      from public.memories
      where memories.id = memory_images.memory_id
        and memories.created_by = auth.uid()
    )
  );
