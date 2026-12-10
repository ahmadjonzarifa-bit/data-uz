<script lang="ts">
	// Банковский сектор: показатели сектора (ЦБ, ежемесячно) и рейтинг всех банков.
	// Таблица сортируется по клику на заголовок; строка ведёт на карточку банка.
	import { goto } from '$app/navigation';
	import { bankHref, sectorsHref } from '#lib/link.ts';
	import { BY_ID } from '#lib/data/catalog.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { BANKS, bankSlug, hasSeries, series } from '#lib/data/store.ts';
	import { num, period } from '#lib/data/format.ts';
	import { colors, donutOption } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Chart from '#lib/components/Chart.svelte';
	import KpiStrip from '#lib/components/KpiStrip.svelte';
	import LineChart from '#lib/components/LineChart.svelte';

	const IDS = ['bank_assets', 'bank_loans', 'bank_deposits', 'bank_capital', 'bank_npl', 'bank_car', 'bank_roe'].filter(hasSeries);
	const kpis = IDS.map((id) => latest(id));
	const K = $derived(colors(ui.theme === 'dark'));
	const TRN = $derived(BY_ID.bank_assets?.unit ?? 'трлн сум'); // единица на языке сайта

	const last = BANKS?.periods.at(-1) ?? '';
	const yearAgo = last ? `${+last.slice(0, 4) - 1}${last.slice(4)}` : '';
	const v = (s: Record<string, number | null> | undefined, p: string) => s?.[p] ?? null;

	const rows = (BANKS?.banks ?? [])
		.map((b) => {
			const assets = v(b.series.assets, last);
			const prev = v(b.series.assets, yearAgo);
			const loans = v(b.series.loans, last);
			const deposits = v(b.series.deposits, last);
			return {
				name: b.name,
				slug: bankSlug(b.name),
				group: b.group,
				assets,
				yoy: assets != null && prev ? (assets / prev - 1) * 100 : null,
				loans,
				deposits,
				capital: v(b.series.capital, last),
				npl: v(b.series.npl_share, last),
				ld: loans != null && deposits ? loans / deposits : null
			};
		})
		.filter((r) => r.assets != null);

	type Col = 'assets' | 'yoy' | 'loans' | 'deposits' | 'capital' | 'npl' | 'ld';
	let sortKey = $state<Col>('assets');
	let desc = $state(true);
	const sorted = $derived([...rows].sort((a, b) => ((a[sortKey] ?? -Infinity) - (b[sortKey] ?? -Infinity)) * (desc ? -1 : 1)));
	function sortBy(c: Col) {
		if (sortKey === c) desc = !desc;
		else {
			sortKey = c;
			desc = true;
		}
	}

	const total = rows.reduce((s, r) => s + (r.assets ?? 0), 0);
	const byGroup = (g: 'state' | 'private') => rows.filter((r) => r.group === g).reduce((s, r) => s + (r.assets ?? 0), 0) / 1000;
	const share = $derived([
		{ name: t('bk.state'), value: +byGroup('state').toFixed(1) },
		{ name: t('bk.private'), value: +byGroup('private').toFixed(1) }
	]);

	const pts = (id: string) => series(id) ?? [];
	const COLS: { key: Col; label: () => string; dec: number; unit?: string }[] = [
		{ key: 'assets', label: () => t('bk.assets'), dec: 0 },
		{ key: 'yoy', label: () => t('bk.yoy'), dec: 1, unit: '%' },
		{ key: 'loans', label: () => t('bk.loans'), dec: 0 },
		{ key: 'deposits', label: () => t('bk.deposits'), dec: 0 },
		{ key: 'capital', label: () => t('bk.capital'), dec: 0 },
		{ key: 'npl', label: () => t('bk.npl'), dec: 1, unit: '%' },
		{ key: 'ld', label: () => t('bk.ld'), dec: 2 }
	];
	const src = $derived(t('bk.src', { period: last ? period(last, 'monthly') : '—' }));
</script>

<svelte:head><title>{t('bk.title')} — data.uz</title></svelte:head>

<a class="back" href={sectorsHref()}><span aria-hidden="true">←</span> {t('sec.title')}</a>

<section class="head">
	<h1>{t('bk.title')}</h1>
	<p class="lead">{t('bk.lead')}</p>
</section>

{#if kpis.length}<KpiStrip items={kpis} />{/if}

<div class="grid">
	<div class="cell s8">
		<Board title={t('bk.size')} source={src} delay={60}>
			<LineChart
				series={[
					{ name: t('bk.assets'), points: pts('bank_assets'), color: K.cats[1], width: 2 },
					{ name: t('bk.loans'), points: pts('bank_loans'), color: K.cats[3], width: 2 },
					{ name: t('bk.deposits'), points: pts('bank_deposits'), color: K.cats[5], width: 2 }
				]}
				freq="monthly"
				decimals={1}
				unit={TRN}
				range="all"
				height={280}
				events={false}
				endLabels
			/>
		</Board>
	</div>
	<div class="cell s4">
		<Board title={t('bk.share')} source={src} delay={90}>
			<div class="ring">
				<Chart make={(k) => donutOption(k, { items: share, decimals: 1, unit: TRN })} height={200} label={t('bk.share')} />
				<div class="center"><b>{num(total / 1000, 0)}</b><span>{TRN}</span></div>
			</div>
			<ul class="legend">
				{#each share as s, i (s.name)}
					<li><i style:background={K.cats[i]}></i>{s.name}<b>{num((s.value / (total / 1000)) * 100, 0)}%</b></li>
				{/each}
			</ul>
		</Board>
	</div>
	<div class="cell s12">
		<Board title={t('bk.quality')} source={src} delay={120}>
			<LineChart
				series={[
					{ name: t('bk.npl'), points: pts('bank_npl'), color: K.cats[0], width: 2 },
					{ name: t('bk.car'), points: pts('bank_car'), color: K.cats[2], width: 2 },
					{ name: t('bk.roe'), points: pts('bank_roe'), color: K.cats[4], width: 2 }
				]}
				freq="monthly"
				decimals={1}
				unit="%"
				range="all"
				height={240}
				events={false}
				endLabels
			/>
		</Board>
	</div>

	<div class="cell s12">
		<Board title={t('bk.rank')} source="{src} · {t('bk.bn')}" delay={150}>
			<div class="scroll">
				<table>
					<thead>
						<tr>
							<th class="n">#</th>
							<th>{t('bk.bank')}</th>
							{#each COLS as c (c.key)}
								<th class="r">
									<button class="sort" class:on={sortKey === c.key} onclick={() => sortBy(c.key)} data-track="banks_sort:{c.key}">
										{c.label()}{sortKey === c.key ? (desc ? ' ↓' : ' ↑') : ''}
									</button>
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each sorted as r, i (r.name)}
							<tr onclick={() => goto(bankHref(r.slug))}>
								<td class="n mono">{i + 1}</td>
								<td>
									<a href={bankHref(r.slug)} class="name">{r.name}</a>
									<span class="tag" class:state={r.group === 'state'}>{r.group === 'state' ? t('bk.state') : t('bk.private')}</span>
								</td>
								{#each COLS as c (c.key)}
									<td class="r" class:v={c.key === 'assets'}>{r[c.key] == null ? '—' : num(r[c.key], c.dec) + (c.unit ?? '')}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</Board>
	</div>
</div>

<style>
	.back {
		display: inline-flex;
		gap: 6px;
		margin-bottom: var(--s3);
		font-size: 14px;
		color: var(--ink-2);
		padding: 4px 12px;
		border-radius: var(--r-control);
	}
	.back:hover {
		background: var(--muted);
		color: var(--ink);
	}
	.head {
		margin-bottom: var(--s4);
	}
	h1 {
		font-size: 32px;
		line-height: 38px;
		letter-spacing: -0.03em;
	}
	.lead {
		margin-top: 6px;
		color: var(--ink-2);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: var(--gap);
		margin-top: var(--gap);
	}
	.cell {
		display: flex;
		min-width: 0;
	}
	.cell > :global(.board) {
		flex: 1;
	}
	.s4 {
		grid-column: span 4;
	}
	.s8 {
		grid-column: span 8;
	}
	.s12 {
		grid-column: 1 / -1;
	}
	.ring {
		position: relative;
	}
	.center {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}
	.center b {
		font-size: 24px;
		font-weight: 650;
		letter-spacing: -0.02em;
	}
	.center span {
		font-size: 11px;
		color: var(--ink-3);
	}
	.legend {
		list-style: none;
		margin: 8px 0 0;
		padding: 0;
		display: grid;
		gap: 8px;
		font-size: 13px;
		color: var(--ink-2);
	}
	.legend li {
		display: grid;
		grid-template-columns: 10px 1fr auto;
		align-items: center;
		gap: 8px;
	}
	.legend i {
		width: 10px;
		height: 10px;
		border-radius: 3px;
	}
	.legend b {
		color: var(--ink);
	}
	.scroll {
		overflow-x: auto;
		margin: 0 -20px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	th {
		text-align: left;
		font-weight: 500;
		font-size: 12px;
		color: var(--ink-3);
		background: var(--muted);
		padding: 0 8px;
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		white-space: nowrap;
	}
	td {
		padding: 8px;
		border-bottom: 1px solid var(--border);
		white-space: nowrap;
	}
	th:first-child,
	td:first-child {
		padding-left: 20px;
	}
	th:last-child,
	td:last-child {
		padding-right: 20px;
	}
	tbody tr {
		cursor: pointer;
	}
	tbody tr:hover td {
		background: var(--muted);
	}
	tr:last-child td {
		border-bottom: 0;
	}
	.r {
		text-align: right;
	}
	.n {
		width: 28px;
		color: var(--ink-3);
	}
	.v {
		font-weight: 650;
	}
	.name {
		font-weight: 500;
		color: var(--ink);
	}
	.tag {
		margin-left: 6px;
		font-size: 11px;
		padding: 0 6px;
		border-radius: var(--r-pill);
		background: var(--muted);
		color: var(--ink-3);
	}
	.tag.state {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.sort {
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		padding: 8px 0;
		cursor: pointer;
		white-space: nowrap;
	}
	.sort.on {
		color: var(--ink);
		font-weight: 600;
	}
	@media (max-width: 1180px) {
		.s4,
		.s8 {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 700px) {
		h1 {
			font-size: 26px;
			line-height: 32px;
		}
		.scroll {
			margin: 0 -16px;
		}
		th:first-child,
		td:first-child {
			padding-left: 16px;
		}
	}
</style>
