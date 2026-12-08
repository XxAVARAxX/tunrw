-- TunRW Aachen: Supabase setup.
-- Run this whole file once in Supabase > SQL Editor > New query > Run.
--
-- ADMIN EMAIL: the account that signs up with this email becomes admin
-- automatically. Change it below if you will use another email.

-- 1. Accounts -----------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  role text not null default 'pending'
    check (role in ('pending','visitor','team','admin','rejected')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;
create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('team','admin'), false)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, email, role)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    new.email,
    case when lower(new.email) = lower('info.tunrw@gmail.com') then 'admin' else 'pending' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (id = auth.uid());
drop policy if exists "admin reads profiles" on public.profiles;
create policy "admin reads profiles" on public.profiles for select using (public.is_admin());
drop policy if exists "admin updates profiles" on public.profiles;
create policy "admin updates profiles" on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin deletes profiles" on public.profiles;
create policy "admin deletes profiles" on public.profiles for delete using (public.is_admin());

-- 2. Public content: posts and Nawarni episodes ---------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'info' check (kind in ('event','info','photo')),
  title text not null,
  body text,
  when_date date,
  place text,
  image_url text,
  video_url text,
  poster_url text,
  link text,
  created_at timestamptz not null default now()
);
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  when_date date,
  link text,
  image_url text,
  created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
alter table public.episodes enable row level security;

drop policy if exists "anyone reads posts" on public.posts;
create policy "anyone reads posts" on public.posts for select using (true);
drop policy if exists "admin writes posts" on public.posts;
create policy "admin writes posts" on public.posts for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone reads episodes" on public.episodes;
create policy "anyone reads episodes" on public.episodes for select using (true);
drop policy if exists "admin writes episodes" on public.episodes;
create policy "admin writes episodes" on public.episodes for all
  using (public.is_admin()) with check (public.is_admin());

-- 3. Team page: meetings and info (team and admin only) -------------------
create table if not exists public.team_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'info' check (kind in ('meeting','info')),
  title text not null,
  body text,
  when_date date,
  time_text text,
  place text,
  created_at timestamptz not null default now()
);
alter table public.team_items enable row level security;
drop policy if exists "team reads team items" on public.team_items;
create policy "team reads team items" on public.team_items for select using (public.is_team());
drop policy if exists "admin writes team items" on public.team_items;
create policy "admin writes team items" on public.team_items for all
  using (public.is_admin()) with check (public.is_admin());

-- 4. File storage for photos and videos you upload on the site -----------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());

-- 5. Starting content (the posts already on the site) ---------------------
insert into public.posts (kind, title, body, when_date, place, image_url, video_url, poster_url, link, created_at) values
('event', 'Game Night',
 E'Party is on. Grab your crew and your favorite game for a night of friendly competition. Enjoy free drinks, live music, and a warm Tunisian atmosphere.\n\nClassic board games\nFree snacks and drinks\nLive music\n\n19:00 to 22:30',
 '2026-12-07', 'Humboldt-Haus, Pontstrasse 41, 52062 Aachen',
 'assets/game-night.jpg', null, null, 'https://www.instagram.com/share/Fa5ZzCUKN', '2026-12-08 18:03:11+00'),
('event', 'Tunisian Christmas Market in Aachen', 'Watch the video from our post on @tunrw.',
 null, null, null, 'assets/christmas-market.mp4', 'assets/christmas-market-poster.jpg',
 'https://www.instagram.com/share/HSVwFi7Wj', '2026-12-08 18:03:10+00'),
('info', 'Nawarni podcast advertisement', 'Watch our Nawarni podcast ad on Instagram.',
 null, null, 'assets/nawarni-ad.jpg', null, null,
 'https://www.instagram.com/p/DSnZfWDDGGw/', '2026-12-08 18:25:00+00');

insert into public.episodes (title, body, link, image_url, created_at) values
('Nawarni – Double Degree: RWTH Electrical Engineering to CentraleSupélec',
 'Episode 3 of Nawarni. Duration 1:17:34.',
 'https://youtu.be/PPvnhMIpezA', 'assets/nawarni-ep3.jpg', '2026-12-08 18:20:00+00');

-- 6. Table permissions for the Data API (the policies above still decide who may do what)
grant usage on schema public to anon, authenticated;
grant select on public.posts, public.episodes to anon, authenticated;
grant insert, update, delete on public.posts, public.episodes to authenticated;
grant select, insert, update, delete on public.team_items to authenticated;
grant select, update, delete on public.profiles to authenticated;
