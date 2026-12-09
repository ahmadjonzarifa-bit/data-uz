<script lang="ts">
	// «Сейчас»: кто на сайте в эту минуту, итоги дня и лента событий — новые появляются сразу (Supabase Realtime).
	import { onMount } from 'svelte';
	import { supabase } from '#lib/supabase.ts';
	import { country, DEVICE, dur, num, time } from '#lib/format.ts';

	interface Ev {
		id: number;
		ts: string;
		type: string;
		name: string | null;
		path: string;
		props: Record<string, unknown>;
		device: string | null;
		os: string | null;
		browser: string | null;
		country: string | null;
		city: string | null;
		ref_host: string | null;
		utm_source: string | null;
		host: string | null;
	}
	interface Now {
		online: number;
		visitors_today: number;
		visits_today: number;
		views_today: number;
		events_today: number;
	}

	let stats = $state<Now | null>(null);
	let feed = $state<Ev[]>([]);
	let live = $state(false);
	let fresh = $state<Set<number>>(new Set());

	async function loadStats() {
		const { data } = await supabase.rpc('admin_now');
		if (data) stats = data as Now;
	}

	onMount(() => {
		loadStats();
		supabase
			.from('events')
			.select('id, ts, type, name, path, props, device, os, browser, country, city, ref_host, utm_source, host')
			.order('ts', { ascending: false })
			.limit(60)
			.then(({ data }) => (feed = (data as Ev[]) ?? []));

		let timer: ReturnType<typeof setTimeout> | undefined;
		const channel = supabase
			.channel('events-live')
			.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, (p) => {
				const ev = p.new as Ev;
				feed = [ev, ...feed].slice(0, 200);
				fresh = new Set([...fresh, ev.id]);
				setTimeout(() => (fresh = new Set([...fresh].filter((x) => x !== ev.id))), 2500);
				clearTimeout(timer);
				timer = setTimeout(loadStats, 1500);
			})
			.subscribe((status) => (live = status === 'SUBSCRIBED'));
		const poll = setInterval(loadStats, 30_000);
		return () => {
			clearInterval(poll);
			clearTimeout(timer);
			supabase.removeChannel(channel);
		};
	});

	const TYPE: Record<string, string> = { pageview: 'Просмотр', leave: 'Ушёл', click: 'Клик', search: 'Поиск', error: 'Ошибка', perf: 'Скорость', custom: 'Событие' };

	function what(e: Ev) {
		const p = e.props ?? {};
		if (e.type === 'leave') return `${dur(Number(p.engaged ?? 0))} на странице · прокрутка ${p.scroll ?? 0}%`;
		if (e.type === 'search') return `«${p.q ?? ''}» · найдено ${p.results ?? 0}`;
		if (e.type === 'perf') return `загрузка ${dur(Number(p.load ?? 0))}`;
		if (e.type === 'error') return String(p.message ?? e.name ?? '').slice(0, 80);
		return e.name ?? '';
	}
	const source = (e: Ev) => e.utm_source ?? e.ref_host ?? '';
	const place = (e: Ev) => [e.city, country(e.country)].filter(Boolean).join(', ');
</script>

<header class="head">
	<div>
		<h1>Сейчас</h1>
		<p class="meta">Посетители и события в реальном времени · время ташкентское</p>
	</div>
	<span class="live" class:on={live}><i></i>{live ? 'Онлайн' : 'Подключение…'}</span>
</header>

<section class="kpis">
	<div class="kpi card accent"><span>Сейчас на сайте</span><b>{num(stats?.online)}</b><em>визитов за 5 минут</em></div>
	<div class="kpi card"><span>Посетители сегодня</span><b>{num(stats?.visitors_today)}</b><em>уникальные за сутки</em></div>
	<div class="kpi card"><span>Визиты сегодня</span><b>{num(stats?.visits_today)}</b><em>сеансы</em></div>
	<div class="kpi card"><span>Просмотры сегодня</span><b>{num(stats?.views_today)}</b><em>страниц</em></div>
	<div class="kpi card"><span>Событий сегодня</span><b>{num(stats?.events_today)}</b><em>все действия</em></div>
</section>

<section class="card feed">
	<div class="feed-head">
		<h2>Лента событий</h2>
		<span class="meta">последние {feed.length}</span>
	</div>
	{#if feed.length}
		<div class="scroll">
			<table>
				<thead>
					<tr><th>Время</th><th>Событие</th><th>Страница</th><th>Подробности</th><th>Устройство</th><th>Откуда</th><th>Источник</th></tr>
				</thead>
				<tbody>
					{#each feed as e (e.id)}
						<tr class:fresh={fresh.has(e.id)}>
							<td class="mono">{time(e.ts)}</td>
							<td><span class="type t-{e.type}">{TYPE[e.type] ?? e.type}</span></td>
							<td class="path">{e.path}</td>
							<td class="what">{what(e)}</td>
							<td>{DEVICE[e.device ?? ''] ?? '—'}<span class="meta"> · {e.os ?? ''}</span></td>
							<td>{place(e) || '—'}</td>
							<td>{source(e) || 'прямой заход'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="empty meta">Событий пока нет. Откройте сайт data.uz в другой вкладке — первое событие появится здесь сразу.</p>
	{/if}
</section>

<style>
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 20px;
	}
	h1 {
		font-size: 26px;
		letter-spacing: -0.02em;
	}
	h2 {
		font-size: 15px;
	}
	.live {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 13px;
		color: var(--ink-3);
		padding: 4px 10px;
		border: 1px solid var(--border);
		border-radius: var(--r-pill);
		white-space: nowrap;
	}
	.live i {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--ink-3);
	}
	.live.on i {
		background: var(--live);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--live) 25%, transparent);
	}
	.kpis {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 16px;
	}
	.kpi {
		padding: 14px 16px;
		display: grid;
		gap: 2px;
	}
	.kpi span {
		font-size: 13px;
		color: var(--ink-3);
	}
	.kpi b {
		font-size: 30px;
		line-height: 38px;
		font-weight: 650;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.kpi.accent b {
		color: var(--accent);
	}
	.kpi em {
		font-style: normal;
		font-size: 12px;
		color: var(--ink-3);
	}
	.feed {
		padding: 16px 0 4px;
	}
	.feed-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: 0 18px 12px;
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}
	th {
		text-align: left;
		font-weight: 500;
		font-size: 12px;
		color: var(--ink-3);
		background: var(--muted);
		padding: 7px 10px;
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		white-space: nowrap;
	}
	td {
		padding: 8px 10px;
		border-bottom: 1px solid var(--border);
		white-space: nowrap;
		vertical-align: middle;
	}
	th:first-child,
	td:first-child {
		padding-left: 18px;
	}
	tr:last-child td {
		border-bottom: 0;
	}
	tr.fresh td {
		background: var(--accent-soft);
		transition: background-color 2s;
	}
	.path {
		max-width: 220px;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.what {
		max-width: 280px;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--ink-2);
	}
	.type {
		display: inline-block;
		padding: 1px 8px;
		border-radius: var(--r-pill);
		font-size: 12px;
		background: var(--muted);
		color: var(--ink-2);
	}
	.t-pageview {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.t-error {
		background: color-mix(in srgb, var(--down) 12%, transparent);
		color: var(--down);
	}
	.empty {
		padding: 24px 18px 28px;
	}
	@media (max-width: 1100px) {
		.kpis {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (max-width: 640px) {
		.kpis {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.kpi.accent {
			grid-column: 1 / -1;
		}
		.kpi b {
			font-size: 24px;
			line-height: 30px;
		}
	}
</style>
