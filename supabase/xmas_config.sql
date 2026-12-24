-- Run this once in Supabase Dashboard -> SQL Editor
-- Project: https://supabase.com/dashboard/project/tqokmuqqxypatwhmgzgx/sql/new

create table if not exists public.xmas_config (
  id bigserial primary key,
  name text not null check (char_length(trim(name)) between 2 and 32),
  stamp text not null default 'santa' check (stamp in ('santa', 'tree', 'snowman', 'star', 'gift', 'gamepad')),
  message text not null check (char_length(trim(message)) between 3 and 280),
  created_at timestamptz not null default now()
);

create index if not exists xmas_config_created_at_idx
  on public.xmas_config (created_at desc);

alter table public.xmas_config enable row level security;

drop policy if exists "Allow public read of xmas_config" on public.xmas_config;
create policy "Allow public read of xmas_config"
  on public.xmas_config for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert to xmas_config" on public.xmas_config;
create policy "Allow public insert to xmas_config"
  on public.xmas_config for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 32
    and stamp in ('santa', 'tree', 'snowman', 'star', 'gift', 'gamepad')
    and char_length(trim(message)) between 3 and 280
  );

-- Optional welcome message (only inserted if table is empty)
insert into public.xmas_config (name, stamp, message)
select 'pheonix14', 'star', 'Merry Christmas 26! Leave a message below for everyone to see.'
where not exists (select 1 from public.xmas_config);
