<script lang="ts">
	// Карточка нефтегазового АО: показатели последнего года с цифрами, история по годам,
	// таблица «отчёт и аудит» со ссылками на первоисточник и список отчётов МСФО (PDF).
	import { oilGasHref } from '#lib/link.ts';
	import { companyYears, ogName, ogPoint, orgHref, reportHref, type Opinion } from '#lib/data/oilgas.ts';
	import { num } from '#lib/data/format.ts';
	import { barOption, colors } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { t, type Key } from '#lib/i18n.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Chart from '#lib/components/Chart.svelte';
	import LineChart from '#lib/components/LineChart.svelte';

	let { data } = $props();
	const c = $derived(data.company);
	const K = $derived(colors(ui.theme === 'dark'));
	const ys = $derived(companyYears(c));
	const filled = $derived(ys.filter((y) => !y.empty && (y.assets != null || y.revenue != null)));
	const cur = $derived(filled.at(-1) ?? null);
	const prev = $derived(cur ? (filled.find((y) => y.year === cur.year - 1) ?? null) : null);
	const ch = (a: number | null | undefined, b: number | null | undefined) => (a != null && b ? (a / Math.abs(b) - 1) * 100 : null);
	const FIG = $derived(
		cur
			? [
					{ label: t('og.revenue'), v: cur.revenue, d: ch(cur.revenue, prev?.revenue) },
					{ label: t('og.profit'), v: cur.net_profit, d: null },
					{ label: t('og.assets'), v: cur.assets, d: ch(cur.assets, prev?.assets) },
					{ label: t('og.equity'), v: cur.equity, d: ch(cur.equity, prev?.equity) },
					{ label: t('og.debt'), v: cur.debt, d: ch(cur.debt, prev?.debt) },
					{ label: t('og.roe'), v: cur.roe, d: null, pct: true }
				]
			: []
	);
	const pts = (k: 'assets' | 'equity' | 'debt') => filled.filter((y) => y[k] != null).map((y) => ogPoint(y, y[k]!));
	const opLabel = (o: Opinion) => t(`og.op.${o ?? 'none'}` as Key);
	// имя файла как подпись; файлы с именем-кодом подписываем «Файл отчётности по МСФО»
	const docName = (u: string) => {
		const n = decodeURIComponent(u.split('/').pop() ?? '').replace(/_/g, ' ');
		return /^[0-9a-f-]{20,}\.pdf$/i.test(n) ? t('og.ifrsFile') : n;
	};
	const fmtDate = (d: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('.') : '');
	const src = $derived(t('og.src', { year: filled.length ? `${filled[0].year}–${filled.at(-1)!.year}` : '—' }));
</script>

<svelte:head><title>{ogName(c)} — {t('og.title')} — data.uz</title></svelte:head>

<a class="back" href={oilGasHref()}><span aria-hidden="true">←</span> {t('og.back')}</a>

<section class="head">
	<div class="label">{t('og.title')}{c.ticker ? ' · ' + c.ticker : ''}</div>
	<h1>{ogName(c)}</h1>
	<p class="meta">
		{ogName(c) === c.ru ? c.uz : c.ru}{c.inn ? ` · ${t('og.inn')} ${c.inn}` : ''} ·
		<a href={orgHref(c.id)} target="_blank" rel="noopener">{t('og.openinfo')} ↗</a>
	</p>
</section>

{#if cur}
	<div class="figs card">
		<div class="figs-h">{t('og.cardFig', { year: cur.year })}</div>
		<dl>
			{#each FIG as f (f.label)}
				<div>
					<dt>{f.label}</dt>
					<dd>
						{f.v == null ? '—' : num(f.v, f.pct ? 1 : f.v >= 1000 || f.v <= -1000 ? 0 : 1)}<small>{f.pct ? '%' : ' ' + t('og.bn')}</small>
					</dd>
					{#if f.d != null}<span class="d" class:neg={f.d < 0}>{f.d >= 0 ? '▲' : '▼'} {num(Math.abs(f.d), 1)}%</span>{/if}
				</div>
			{/each}
		</dl>
		<p class="std mono">{t('og.std')}</p>
	</div>
{/if}

<div class="grid">
	{#if filled.length}
		<div class="cell s6">
			<Board title={t('og.cardRevProfit')} source={src} delay={60}>
				<Chart
					make={(k) =>
						barOption(k, {
							categories: filled.map((y) => String(y.year)),
							series: [
								{ name: t('og.revenue'), color: k.cats[2], data: filled.map((y) => y.revenue ?? null) },
								{ name: t('og.profit'), color: k.cats[5], data: filled.map((y) => y.net_profit ?? null) }
							],
							decimals: 1,
							unit: t('og.bn'),
							signed: true
						})}
					height={260}
					label={t('og.cardRevProfit')}
				/>
			</Board>
		</div>
		<div class="cell s6">
			<Board title={t('og.cardBalance')} source={src} delay={90}>
				<LineChart
					series={[
						{ name: t('og.assets'), points: pts('assets'), color: K.cats[1], width: 2 },
						{ name: t('og.equity'), points: pts('equity'), color: K.cats[3], width: 2 },
						{ name: t('og.debt'), points: pts('debt'), color: K.cats[5], width: 2 }
					]}
					freq="annual"
					decimals={1}
					unit={t('og.bn')}
					range="all"
					height={260}
					events={false}
					endLabels
				/>
			</Board>
		</div>
	{/if}

	<div class="cell s12">
		<Board title={t('og.cardTable')} source="openinfo.uz · {t('og.bn')}" delay={120}>
			<div class="scroll">
				<table>
					<thead>
						<tr>
							<th>{t('og.yearCol')}</th>
							<th class="r">{t('og.revenue')}</th>
							<th class="r">{t('og.profit')}</th>
							<th class="r">{t('og.assets')}</th>
							<th class="r">{t('og.equity')}</th>
							<th class="r">{t('og.debt')}</th>
							<th class="r">{t('og.roe')}</th>
							<th>{t('og.auditor')}</th>
							<th>{t('og.conclusion')}</th>
							<th>{t('og.report')}</th>
						</tr>
					</thead>
					<tbody>
						{#each [...ys].reverse() as y (y.year)}
							<tr>
								<td class="mono">{y.year}</td>
								{#if y.empty}
									<td class="r empty" colspan="6">{t('og.empty')}</td>
								{:else}
									<td class="r v">{y.revenue == null ? '—' : num(y.revenue, 1)}</td>
									<td class="r">{y.net_profit == null ? '—' : num(y.net_profit, 1)}</td>
									<td class="r">{y.assets == null ? '—' : num(y.assets, 1)}</td>
									<td class="r">{y.equity == null ? '—' : num(y.equity, 1)}</td>
									<td class="r">{y.debt == null ? '—' : num(y.debt, 1)}</td>
									<td class="r">{y.roe == null ? '—' : num(y.roe, 1) + '%'}</td>
								{/if}
								<td class="firm" title={y.audit?.auditor ?? ''}>{y.audit?.firm ?? '—'}</td>
								<td>
									<span class="op {y.audit?.opinion ?? 'none'}" title={y.audit?.raw ?? ''}>{opLabel(y.audit?.opinion ?? null)}</span>
									{#if y.audit?.file}<a class="pdf" href={y.audit.file} target="_blank" rel="noopener">{t('og.pdf')}</a>{/if}
								</td>
								<td><a href={reportHref(y.rid)} target="_blank" rel="noopener" title={t('og.published', { date: fmtDate(y.pub) })}>{t('og.open')} ↗</a></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</Board>
	</div>

	{#if c.ifrs.length}
		<div class="cell s12">
			<Board title={t('og.ifrs')} source="openinfo.uz" delay={150}>
				<p class="note">{t('og.ifrsNote')}</p>
				<ul class="docs">
					{#each c.ifrs as d (d.url)}
						<li>
							<a href={d.url} target="_blank" rel="noopener">{docName(d.url)}</a>
							<span class="mono">{t('og.published', { date: fmtDate(d.pub) })}</span>
						</li>
					{/each}
				</ul>
			</Board>
		</div>
	{/if}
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
	.label {
		font-size: 13px;
		color: var(--ink-3);
	}
	h1 {
		margin-top: 2px;
		font-size: 32px;
		line-height: 38px;
		letter-spacing: -0.03em;
	}
	.meta {
		margin-top: 6px;
		font-size: 14px;
		color: var(--ink-2);
	}
	.meta a,
	td a,
	.docs a {
		color: var(--accent);
	}
	.figs {
		padding: 18px 22px;
	}
	.figs-h {
		font-size: 13px;
		font-weight: 600;
		color: var(--ink-2);
	}
	.figs dl {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 16px;
		margin: 12px 0 0;
	}
	.figs dt {
		font-size: 12px;
		color: var(--ink-3);
	}
	.figs dd {
		margin: 2px 0 0;
		font-size: 24px;
		font-weight: 650;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.figs small {
		font-size: 12px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.d {
		font-size: 12px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.d.neg {
		color: var(--ink-3);
	}
	.std {
		margin: 12px 0 0;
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
	.s6 {
		grid-column: span 6;
	}
	.s12 {
		grid-column: 1 / -1;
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
		padding: 8px;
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
	tr:last-child td {
		border-bottom: 0;
	}
	.r {
		text-align: right;
	}
	.v {
		font-weight: 650;
	}
	.empty {
		color: var(--ink-3);
		font-style: italic;
		text-align: center;
	}
	.firm {
		max-width: 220px;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--ink-2);
	}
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
	.pdf {
		margin-left: 6px;
		font-size: 12px;
	}
	.note {
		margin: 0 0 10px;
		font-size: 13px;
		color: var(--ink-3);
	}
	.docs {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
		font-size: 14px;
	}
	.docs li {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 16px;
		padding-bottom: 8px;
		border-bottom: 1px solid var(--border);
	}
	.docs li:last-child {
		border-bottom: 0;
		padding-bottom: 0;
	}
	.docs a {
		overflow-wrap: anywhere;
	}
	.docs span {
		font-size: 12px;
		color: var(--ink-3);
	}
	@media (max-width: 1180px) {
		.figs dl {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.s6 {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 700px) {
		h1 {
			font-size: 26px;
			line-height: 32px;
		}
		.figs dl {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.figs dd {
			font-size: 20px;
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
