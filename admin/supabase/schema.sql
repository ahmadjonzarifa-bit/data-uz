-- data.uz — аналитика. Схема базы Supabase.
-- Запускается один раз: Supabase → SQL Editor → вставить весь файл → Run.
-- Принципы (PLAN.md, часть V): без IP и cookie; сайт может только ДОБАВЛЯТЬ события, читать — только админы.

-- ---------- события ----------
create table if not exists public.events (
	id bigint generated always as identity primary key,
	ts timestamptz not null default now(),
	type text not null check (type in ('pageview', 'leave', 'click', 'search', 'error', 'perf', 'custom')),
	name text check (char_length(name) <= 200),          -- что нажали / как называется событие
	path text not null check (char_length(path) <= 500), -- страница без домена: /i/cpi_yoy
	title text check (char_length(title) <= 300),
	props jsonb not null default '{}'::jsonb check (pg_column_size(props) < 8000),

	visitor text not null,        -- суточный обезличенный ключ: связать разные дни нельзя
	session text not null,        -- визит: вкладка, 30 минут без действий — новый визит

	referrer text, ref_host text, -- откуда пришли
	utm_source text, utm_medium text, utm_campaign text, utm_content text, utm_term text,

	device text, os text, browser text, -- desktop / tablet / mobile
	screen_w int, screen_h int, viewport_w int,
	lang text, site_lang text, theme text,

	country text, region text, city text, -- по IP в момент визита; сам IP не сохраняется
	host text                             -- какая копия сайта: github.io / vercel.app
);

create index if not exists events_ts on public.events (ts desc);
create index if not exists events_type_ts on public.events (type, ts desc);
create index if not exists events_session on public.events (session);
create index if not exists events_path_ts on public.events (path, ts desc);

-- ---------- кто может смотреть админку ----------
create table if not exists public.admins (
	email text primary key,
	added_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
	select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
grant execute on function public.is_admin() to authenticated;

-- ---------- доступ ----------
alter table public.events enable row level security;
alter table public.admins enable row level security;

drop policy if exists "site inserts events" on public.events;
create policy "site inserts events" on public.events for insert to anon with check (true);

drop policy if exists "admins read events" on public.events;
create policy "admins read events" on public.events for select to authenticated using (public.is_admin());

drop policy if exists "admins read admins" on public.admins;
create policy "admins read admins" on public.admins for select to authenticated using (public.is_admin());

grant insert on public.events to anon;
grant select on public.events, public.admins to authenticated;

-- ---------- сводка «Сейчас» (одним запросом) ----------
create or replace function public.admin_now() returns json
language sql stable security invoker set search_path = public as $$
	with day as (select (date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent') as start)
	select json_build_object(
		'online',         (select count(distinct session) from events where ts > now() - interval '5 minutes'),
		'visitors_today', (select count(distinct visitor) from events, day where ts >= day.start),
		'visits_today',   (select count(distinct session) from events, day where ts >= day.start),
		'views_today',    (select count(*) from events, day where type = 'pageview' and ts >= day.start),
		'events_today',   (select count(*) from events, day where ts >= day.start)
	);
$$;
grant execute on function public.admin_now() to authenticated;

-- ---------- новые события сразу появляются в админке ----------
do $$
begin
	if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events') then
		alter publication supabase_realtime add table public.events;
	end if;
end $$;

-- ---------- последний шаг (вручную, со своей почтой) ----------
-- insert into public.admins (email) values ('ваша@почта');
-- Вход в админку — по ссылке из письма: Authentication → URL Configuration → Site URL = адрес админки.
