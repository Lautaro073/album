create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null check (owner_name in ('Lautaro', 'Luana')),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_owner_name_idx
  on public.push_subscriptions(owner_name);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push subscriptions are service only" on public.push_subscriptions;
create policy "push subscriptions are service only"
  on public.push_subscriptions
  as restrictive
  for all
  to anon, authenticated
  using (false)
  with check (false);
