<script lang="ts">
	// Карточка банка по данным ЦБ: позиция в секторе, история активов, кредитов, депозитов, капитала и доли NPL.
	// Отчётность МСФО и аудиторское заключение — следующий этап (openinfo.uz, PLAN.md VI.2).
	import { banksHref } from '#lib/link.ts';
	import { BANKS, type Point } from '#lib/data/store.ts';
	import { num, period } from '#lib/data/format.ts';
	import { colors } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const b = $derived(data.bank);
	const K = $derived(colors(ui.theme === 'dark'));

	const last = BANKS?.periods.at(-1) ?? '';
	const yearAgo = last ? `${+last.slice(0, 4) - 1}${last.slice(4)}` : '';
	const toPoints = (s: Record<string, number | null> | undefined): Point[] =>
		Object.entries(s ?? {})
			.sort(([a], [c]) => a.localeCompare(c))
			.map(([p, value]) => ({ period: p, value, status: 'final', published: null }));

	// действующие банки — те, что есть в последнем выпуске ЦБ
	const active = (BANKS?.banks ?? []).filter((x) => x.series.assets?.[last] != null).length;
	const sectorAssets = (BANKS?.banks ?? []).reduce((s, x) => s + (x.series.assets?.[last] ?? 0), 0);
	const rank = $derived(
		[...(BANKS?.banks ?? [])].sort((x, y) => (y.series.assets?.[last] ?? 0) - (x.series.assets?.[last] ?? 0)).findIndex((x) => x.name === b.name) + 1
	);
	const val = (k: keyof typeof b.series, p = last) => b.series[k]?.[p] ?? null;
	const yoy = (k: keyof typeof b.series) => {
		const a = val(k);
		const c = val(k, yearAgo);
		return a != null && c ? (a / c - 1) * 100 : null;
	};
	const FIG: { k: 'assets' | 'loans' | 'deposits' | 'capital'; label: () => string }[] = [
		{ k: 'assets', label: () => t('bk.assets') },
		{ k: 'loans', label: () => t('bk.loans') },
		{ k: 'deposits', label: () => t('bk.deposits') },
		{ k: 'capital', label: () => t('bk.capital') }
	];
	const src = $derived(t('bk.src', { period: last ? period(last, 'monthly') : '—' }));
</script>

<svelte:head><title>{b.name} — data.uz</title></svelte:head>

<a class="back" href={banksHref()}><span aria-hidden="true">←</span> {t('bk.back')}</a>

<div class="card hero">
	<div class="label">{t('nav.banks')} · <span class="tag" class:state={b.group === 'state'}>{b.group === 'state' ? t('bk.state') : t('bk.private')}</span></div>
	<h1>{b.name}</h1>
	<dl class="figs">
		<div><dt>{t('bk.rankPos')}</dt><dd>{rank}<span> / {active}</span></dd></div>
		<div><dt>{t('bk.cardShare')}</dt><dd>{sectorAssets ? num(((val('assets') ?? 0) / sectorAssets) * 100, 1) : '—'}<span>%</span></dd></div>
		{#each FIG as f (f.k)}
			<div>
				<dt>{f.label()}, {t('bk.bn')}</dt>
				<dd>{num(val(f.k), 0)}</dd>
				{#if yoy(f.k) != null}<em class:up={yoy(f.k)! > 0}>{yoy(f.k)! > 0 ? '+' : ''}{num(yoy(f.k), 1)}% {t('bk.yoy').toLowerCase()}</em>{/if}
			</div>
		{/each}
		<div><dt>{t('bk.npl')}</dt><dd>{num(val('npl_share'), 1)}<span>%</span></dd></div>
	</dl>
	<p class="meta">{src}</p>
</div>

<div class="grid">
	<div class="cell s8">
		<Board title={t('bk.cardHistory')} source={src} delay={60}>
			<LineChart
				series={[
					{ name: t('bk.assets'), points: toPoints(b.series.assets), color: K.cats[1], width: 2 },
					{ name: t('bk.loans'), points: toPoints(b.series.loans), color: K.cats[3], width: 2 },
					{ name: t('bk.deposits'), points: toPoints(b.series.deposits), color: K.cats[4], width: 2 },
					{ name: t('bk.capital'), points: toPoints(b.series.capital), color: K.cats[5], width: 2 }
				]}
				freq="monthly"
				decimals={0}
				unit={t('bk.bn')}
				range="all"
				height={300}
				events={false}
				endLabels
			/>
		</Board>
	</div>
	<div class="cell s4">
		<Board title={t('bk.cardNpl')} source={src} delay={90}>
			<LineChart series={[{ name: t('bk.npl'), points: toPoints(b.series.npl_share), width: 2 }]} freq="monthly" decimals={1} unit="%" range="all" height={300} events={false} area />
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
	.hero {
		padding: 22px 24px 16px;
	}
	.label {
		font-size: 13px;
		color: var(--ink-3);
	}
	h1 {
		margin-top: 4px;
		font-size: 30px;
		line-height: 36px;
		letter-spacing: -0.03em;
	}
	.figs {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 12px;
		margin: 16px 0 10px;
	}
	.figs dt {
		font-size: 12px;
		color: var(--ink-3);
	}
	.figs dd {
		margin: 2px 0 0;
		font-size: 22px;
		font-weight: 650;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.figs dd span {
		font-size: 13px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.figs em {
		font-style: normal;
		font-size: 12px;
		color: var(--ink-3);
	}
	.tag {
		font-size: 11px;
		padding: 0 6px;
		border-radius: var(--r-pill);
		background: var(--muted);
	}
	.tag.state {
		background: var(--accent-soft);
		color: var(--accent);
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
	@media (max-width: 1180px) {
		.figs {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.s4,
		.s8 {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 700px) {
		.hero {
			padding: 18px 16px 12px;
		}
		h1 {
			font-size: 24px;
			line-height: 30px;
		}
		.figs {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
