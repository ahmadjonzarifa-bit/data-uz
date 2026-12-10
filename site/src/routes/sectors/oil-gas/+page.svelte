<script lang="ts">
	// Нефть и газ: АО отрасли по годовым отчётам (НСБУ) на openinfo.uz.
	// Год отчётности переключается; по умолчанию — последний год, за который отчитались почти все.
	import { goto } from '$app/navigation';
	import { homeHref, ogHref } from '#lib/link.ts';
	import { OILGAS, UNG_ID, companyYears, lastYear, ogName, ogPoint, ogSlug, ogYears, yearRow, type Opinion } from '#lib/data/oilgas.ts';
	import { num } from '#lib/data/format.ts';
	import { colors, donutOption } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { t, type Key } from '#lib/i18n.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Chart from '#lib/components/Chart.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import Switch from '#lib/components/Switch.svelte';

	const K = $derived(colors(ui.theme === 'dark'));
	const CS = OILGAS?.companies ?? [];
	const { all, main } = ogYears();
	let ys = $state(String(main));
	const year = $derived(+ys);
	const yearOpts = all.slice(-6).map((y) => ({ value: String(y), label: String(y) }));

	const rows = $derived(
		CS.map((c) => ({ c, r: yearRow(c, year) }))
			.filter((x) => x.r && !x.r.empty)
			.map(({ c, r }) => ({
				slug: ogSlug(c),
				name: ogName(c),
				revenue: r!.revenue ?? null,
				yoy: r!.yoy,
				profit: r!.net_profit ?? null,
				margin: r!.margin,
				assets: r!.assets ?? null,
				equity: r!.equity ?? null,
				debt: r!.debt ?? null,
				roe: r!.roe,
				opinion: (r!.audit?.opinion ?? null) as Opinion,
				firm: r!.audit?.firm ?? null
			}))
	);
	const missing = $derived(
		CS.filter((c) => !c.years[year] && c.id !== UNG_ID)
			.map((c) => ({ slug: ogSlug(c), name: ogName(c), last: lastYear(c) }))
			.sort((a, b) => b.last - a.last)
	);

	type Col = 'revenue' | 'yoy' | 'profit' | 'margin' | 'assets' | 'equity' | 'debt' | 'roe';
	let sortKey = $state<Col>('revenue');
	let desc = $state(true);
	const sorted = $derived([...rows].sort((a, b) => ((a[sortKey] ?? -Infinity) - (b[sortKey] ?? -Infinity)) * (desc ? -1 : 1)));
	function sortBy(c: Col) {
		if (sortKey === c) desc = !desc;
		else {
			sortKey = c;
			desc = true;
		}
	}
	const COLS: { key: Col; label: Key; dec: number; unit?: string }[] = [
		{ key: 'revenue', label: 'og.revenue', dec: 1 },
		{ key: 'yoy', label: 'og.yoy', dec: 1, unit: '%' },
		{ key: 'profit', label: 'og.profit', dec: 1 },
		{ key: 'margin', label: 'og.margin', dec: 1, unit: '%' },
		{ key: 'assets', label: 'og.assets', dec: 1 },
		{ key: 'equity', label: 'og.equity', dec: 1 },
		{ key: 'debt', label: 'og.debt', dec: 1 },
		{ key: 'roe', label: 'og.roe', dec: 1, unit: '%' }
	];

	// сводка за год — по обществам, раскрывшим отчёт
	const sum = (k: 'revenue' | 'profit') => rows.reduce((s, r) => s + (r[k] ?? 0), 0);
	const stated = $derived(rows.filter((r) => r.opinion));
	const OPS: (Opinion | 'none')[] = ['unmodified', 'qualified', 'adverse', 'disclaimer', 'none'];
	const opCount = $derived(
		OPS.map((o) => ({ o, n: rows.filter((r) => (o === 'none' ? !r.opinion : r.opinion === o)).length })).filter((x) => x.n > 0)
	);
	const opLabel = (o: Opinion | 'none') => t(`og.op.${o ?? 'none'}` as Key);

	// четыре крупнейшие по выручке за все годы — их выручка по годам (не зависит от выбранного года)
	const peak = (c: (typeof CS)[number]) => Math.max(0, ...companyYears(c).map((y) => (y.empty ? 0 : (y.revenue ?? 0))));
	const top = [...CS].sort((a, b) => peak(b) - peak(a)).slice(0, 4);
	const lines = $derived(
		top.map((c, i) => ({
			name: ogName(c),
			points: companyYears(c)
				.filter((y) => !y.empty && y.revenue != null)
				.map((y) => ogPoint(y, y.revenue!)),
			color: K.cats[[1, 3, 5, 6][i]],
			width: 2
		}))
	);
	const ung = CS.find((c) => c.id === UNG_ID);
	const src = $derived(t('og.src', { year }));
	const firstYear = all[0] ?? '';
</script>

<svelte:head><title>{t('og.title')} — data.uz</title></svelte:head>

<a class="back" href={homeHref()}><span aria-hidden="true">←</span> {t('back')}</a>

<section class="head">
	<div>
		<h1>{t('og.title')}</h1>
		<p class="lead">{t('og.lead', { from: firstYear })}</p>
	</div>
	<Switch options={yearOpts} bind:value={ys} label={t('og.year')} track="og_year" />
</section>

<div class="kpis">
	<div class="card k">
		<span>{t('og.kCompanies')}</span>
		<b>{rows.length}<small> / {CS.length}</small></b>
	</div>
	<div class="card k">
		<span>{t('og.kRevenue')}</span>
		<b>{num(sum('revenue') / 1000, 1)}<small> {t('og.tn')}</small></b>
	</div>
	<div class="card k">
		<span>{t('og.kProfit')}</span>
		<b>{num(sum('profit'), 0)}<small> {t('og.bn')}</small></b>
	</div>
	<div class="card k">
		<span>{t('og.kClean')}</span>
		<b>{stated.length ? num((stated.filter((r) => r.opinion === 'unmodified').length / stated.length) * 100, 0) : '—'}<small>%</small></b>
	</div>
	<p class="knote mono">{t('og.kNote', { year })}</p>
</div>

<div class="grid">
	<div class="cell s8">
		<Board title={t('og.revenueChart')} source={t('og.src', { year: `${firstYear}–${all.at(-1)}` })} delay={60}>
			<LineChart series={lines} freq="annual" decimals={1} unit={t('og.bn')} range="all" height={280} events={false} endLabels />
		</Board>
	</div>
	<div class="cell s4">
		<Board title={t('og.auditChart', { year })} source={src} delay={90}>
			<div class="ring">
				{#key year}
					<Chart make={(k) => donutOption(k, { items: opCount.map((x) => ({ name: opLabel(x.o), value: x.n })), decimals: 0 })} height={200} label={t('og.auditChart', { year })} />
				{/key}
				<div class="center"><b>{rows.length}</b><span>{t('og.kCompanies').toLowerCase()}</span></div>
			</div>
			<ul class="legend">
				{#each opCount as x, i (x.o)}
					<li><i style:background={K.cats[i]}></i>{opLabel(x.o)}<b>{x.n}</b></li>
				{/each}
			</ul>
		</Board>
	</div>

	{#if ung}
		<div class="cell s12">
			<a class="card ung" href={ogHref(ogSlug(ung))} data-track="og_ung">
				<div>
					<h2>{t('og.ungTitle')}</h2>
					<p>{t('og.ungNote')}</p>
				</div>
				<span class="go">{t('og.ungLink')} →</span>
			</a>
		</div>
	{/if}

	<div class="cell s12">
		<Board title={t('og.rank', { year })} source="{src} · {t('og.bn')}" delay={120}>
			<!-- тот же выбор года, что и вверху страницы: не нужно прокручивать обратно -->
			{#snippet actions()}
				<Switch options={yearOpts} bind:value={ys} label={t('og.year')} small track="og_year_table" />
			{/snippet}
			<div class="scroll">
				<table>
					<thead>
						<tr>
							<th class="n">#</th>
							<th>{t('og.company')}</th>
							{#each COLS as c (c.key)}
								<th class="r">
									<button class="sort" class:on={sortKey === c.key} onclick={() => sortBy(c.key)} data-track="og_sort:{c.key}">
										{t(c.label)}{sortKey === c.key ? (desc ? ' ↓' : ' ↑') : ''}
									</button>
								</th>
							{/each}
							<th>{t('og.audit')}</th>
						</tr>
					</thead>
					<tbody>
						{#each sorted as r, i (r.slug)}
							<tr onclick={() => goto(ogHref(r.slug))}>
								<td class="n mono">{i + 1}</td>
								<td><a href={ogHref(r.slug)} class="name">{r.name}</a></td>
								{#each COLS as c (c.key)}
									<td class="r" class:v={c.key === 'revenue'}>{r[c.key] == null ? '—' : num(r[c.key], c.dec) + (c.unit ?? '')}</td>
								{/each}
								<td><span class="op {r.opinion ?? 'none'}" title={r.firm ?? ''}>{opLabel(r.opinion ?? 'none')}</span></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if missing.length}
				<p class="missing">
					<b>{t('og.noReport', { year })}:</b>
					{#each missing as m, i (m.slug)}<a href={ogHref(m.slug)}>{m.name}</a> <span>({t('og.lastRep', { year: m.last })})</span>{i < missing.length - 1 ? ', ' : ''}{/each}
				</p>
			{/if}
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
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--s4);
		margin-bottom: var(--s4);
	}
	h1 {
		font-size: 32px;
		line-height: 38px;
		letter-spacing: -0.03em;
	}
	.lead {
		margin-top: 6px;
		max-width: 760px;
		color: var(--ink-2);
	}
	.kpis {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--gap);
	}
	.k {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 16px 20px;
	}
	.k span {
		font-size: 13px;
		color: var(--ink-2);
	}
	.k b {
		font-size: 28px;
		font-weight: 650;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.k small {
		font-size: 14px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.knote {
		grid-column: 1 / -1;
		margin: -4px 0 0;
		font-size: 11px;
		text-transform: uppercase;
		color: var(--ink-3);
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
	.ung {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s4);
		padding: 18px 22px;
		color: var(--ink);
		transition:
			border-color var(--dur-base) var(--ease-out),
			box-shadow var(--dur-base) var(--ease-out);
	}
	.ung:hover {
		border-color: var(--border-strong);
		box-shadow: var(--shadow-hover);
	}
	.ung h2 {
		font-size: 17px;
		letter-spacing: -0.01em;
	}
	.ung p {
		margin-top: 4px;
		max-width: 900px;
		font-size: 14px;
		line-height: 21px;
		color: var(--ink-2);
	}
	.ung .go {
		flex: none;
		font-size: 14px;
		font-weight: 500;
		color: var(--accent);
		white-space: nowrap;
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
	/* вид заключения: без оговорок — акцент, с оговоркой и хуже — контрастная рамка, не указан — приглушённо */
	.op {
		font-size: 11px;
		padding: 1px 7px;
		border-radius: var(--r-pill);
		background: var(--muted);
		color: var(--ink-3);
		border: 1px solid transparent;
	}
	.op.unmodified {
		background: var(--accent-soft);
		color: var(--accent);
	}
	.op.qualified,
	.op.adverse,
	.op.disclaimer {
		background: transparent;
		border-color: var(--ink-2);
		color: var(--ink);
		font-weight: 600;
	}
	.missing {
		margin: 14px 0 0;
		font-size: 13px;
		line-height: 21px;
		color: var(--ink-2);
	}
	.missing b {
		font-weight: 600;
		color: var(--ink);
	}
	.missing a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--border-strong);
		text-underline-offset: 3px;
	}
	.missing span {
		color: var(--ink-3);
	}
	@media (max-width: 1180px) {
		.s4,
		.s8 {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 900px) {
		.kpis {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.head {
			flex-direction: column;
			align-items: flex-start;
		}
	}
	@media (max-width: 700px) {
		h1 {
			font-size: 26px;
			line-height: 32px;
		}
		.k b {
			font-size: 22px;
		}
		.scroll {
			margin: 0 -16px;
		}
		th:first-child,
		td:first-child {
			padding-left: 16px;
		}
		.ung {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
