<script lang="ts">
	import { indHref } from '#lib/link.ts';
	import { fade } from 'svelte/transition';
	import { BY_ID, COUNTRIES, INDICATORS, type Country, type ThemeId } from '#lib/data/catalog.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { CALENDAR, PEERS_CPI, RATE_DECISIONS, series, structure, type Point } from '#lib/data/store.ts';
	import { date, monthTiny, monthYear, num } from '#lib/data/format.ts';
	import { barOption, candleOption, colors, comboOption, donutOption, heatmapOption, toCandles, treemapOption } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import KpiStrip from '#lib/components/KpiStrip.svelte';
	import Chart from '#lib/components/Chart.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import Watchlist from '#lib/components/Watchlist.svelte';
	import Dumbbell from '#lib/components/Dumbbell.svelte';
	import Delta from '#lib/components/Delta.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import { t, type Key } from '#lib/i18n.svelte.ts';
	import { exportAll } from '#lib/data/excel.ts';

	type Filter = ThemeId | 'all' | 'peers';
	let filter = $state<Filter>('all');
	let usdRange = $state<'6m' | '1y' | '3y' | 'all'>('1y');

	// фильтр показывает только темы, по которым есть реальные данные
	const FILTERS = $derived<{ value: Filter; label: string }[]>(
		(['all', 'money', 'fx', 'external', 'markets', 'peers'] as Filter[]).map((value) => ({ value, label: t(`f.${value}`) }))
	);
	const show = (...tags: Filter[]) => filter === 'all' || tags.includes(filter);
	// телефон: в обзоре сначала главное, остальные графики — по кнопке
	const overview = $derived(filter === 'all');
	let more = $state(false);
	const EXTRA_N = 11;
	const has = (id: string) => !!BY_ID[id];

	const OVERVIEW = ['usd_uzs', 'cpi_yoy', 'policy_rate', 'exports', 'retail', 'reserves'].filter(has);
	const kpis = $derived(
		(filter === 'all' ? OVERVIEW : filter === 'peers' ? ['cpi_yoy', 'policy_rate'] : INDICATORS.filter((i) => i.theme === filter && !i.secondary).map((i) => i.id)).map((id) => latest(id))
	);

	const mShort = (p: string) => (p.endsWith('-01') ? `${monthTiny(0)} ${p.slice(2, 4)}` : monthTiny(+p.slice(5, 7) - 1));
	let xlsBusy = $state(false);
	async function downloadAll() {
		xlsBusy = true;
		try {
			await exportAll();
		} finally {
			xlsBusy = false;
		}
	}
	const tail = (pts: Point[] | null, n = 12) => (pts ?? []).slice(-n);

	const usd = latest('usd_uzs');
	const usdPts = series('usd_uzs')!;
	const usdCandles = $derived.by(() => {
		const last = new Date(usdPts.at(-1)!.period + 'T00:00:00Z');
		const back = { '6m': 0.5, '1y': 1, '3y': 3, all: 0 }[usdRange];
		const from = back ? new Date(last.getTime() - back * 365.25 * 864e5).toISOString().slice(0, 10) : null;
		const by = usdRange === 'all' ? ('month' as const) : ('week' as const);
		return { ...toCandles(usdPts, by, from), by };
	});

	// инфляция и ставка — по одним и тем же месяцам
	const cpi = series('cpi_yoy')!;
	const rateBy = new Map((series('policy_rate') ?? []).map((p) => [p.period, p.value]));
	const cpi36 = tail(cpi, 36);
	const ex = tail(series('exports'));
	const im = tail(series('imports'));
	const retail = tail(series('retail'));
	const reserves = tail(series('reserves'));

	// структуры: резервы ЦБ по видам активов, экспорт по разделам МСТК
	const K = $derived(colors(ui.theme === 'dark'));
	const resS = structure('reserves');
	const resTotal = resS ? resS.items.reduce((sum, i) => sum + i.value, 0) : 0;
	const resItems = $derived(resS ? resS.items.map((i) => ({ name: t(`res.${i.key}` as Key), value: i.value })) : []);
	const expS = structure('exports');
	const expItems = $derived.by(() => {
		if (!expS) return [];
		// крупные разделы отдельно, остальные — одной плиткой, чтобы подписи читались
		const top = expS.items.slice(0, 5);
		const rest = expS.items.slice(5).reduce((sum, i) => sum + i.value, 0);
		const out = top.map((i) => ({ name: t(`sitc.${i.code}` as Key), value: +(i.value / 1000).toFixed(2) }));
		if (rest > 0) out.push({ name: t('sitc.rest'), value: +(rest / 1000).toFixed(2) });
		return out;
	});
	const expTotal = $derived(expItems.reduce((sum, i) => sum + i.value, 0));
	const expPeriod = $derived(expS ? `${monthTiny(0)}–${monthTiny((expS.months ?? 12) - 1)} ${expS.period.slice(0, 4)}` : '');
	const debt = tail(series('external_debt'), 10);
	const monet = tail(series('monetization'), 10);
	const m2 = tail(series('m2'));

	const heatYears = [...new Set(cpi.map((p) => p.period.slice(0, 4)))];
	const heatValues = cpi.map((p) => [+p.period.slice(5, 7) - 1, heatYears.indexOf(p.period.slice(0, 4)), p.value] as [number, number, number | null]);

	// соседи: годовая инфляция Всемирного банка, последние два доступных года по каждой стране
	const ORDER: Country[] = ['UZB', 'KAZ', 'RUS', 'TJK', 'KGZ', 'TKM'];
	const peerInfl = ORDER.map((c) => {
		const pts = PEERS_CPI.countries[c] ?? [];
		return { name: COUNTRIES[c].name, from: pts.at(-2)?.value ?? null, to: pts.at(-1)?.value ?? null, focus: c === 'UZB' };
	});

	const rateNow = RATE_DECISIONS.at(-1);
</script>

<svelte:head><title>{t('home.metaTitle')}</title></svelte:head>

<section class="hero">
	<h1>{t('home.title')} <span class="accent">{t('home.accent')}</span></h1>
	<Switch options={FILTERS} bind:value={filter} label={t('f.label')} track="filter" />
</section>

{#key filter}
	<div in:fade={{ duration: 180 }}>
		<KpiStrip items={kpis} />

		<div class="grid" class:more>
			{#if show('fx')}
				<div class="cell s8">
					<Board title={t('b.usd')} href={indHref('usd_uzs')} source={t('src.usd', { kind: t(usdCandles.by === 'week' ? 'kind.week' : 'kind.month') })} delay={60} class="hero-card">
						{#snippet actions()}
							<Switch small options={[{ value: '6m', label: t('r.6m') }, { value: '1y', label: t('r.1y') }, { value: '3y', label: t('r.3y') }, { value: 'all', label: t('r.all') }]} bind:value={usdRange} label={t('r.label')} track="usd_range" />
						{/snippet}
						<div class="figure">
							<span class="big">{num(usd.last.value, 2)}</span>
							<span class="unit">{t('unit.sum')}</span>
							<Delta l={usd} />
							<span class="meta">{date(usd.last.period)}</span>
						</div>
						<Chart make={(k) => candleOption(k, { keys: usdCandles.keys, ohlc: usdCandles.ohlc, by: usdCandles.by, decimals: 2 })} height={260} label={t('b.usd')} />
					</Board>
				</div>
			{/if}

			{#if show('peers', 'money')}
				<div class="cell s4" class:extra={overview}>
					<Board title={t('b.peersInfl')} href={indHref('cpi_yoy')} source={t('src.peersWB')} delay={90}>
						<Dumbbell rows={peerInfl} unit="%" />
					</Board>
				</div>
			{/if}

			{#if show('money')}
				<div class="cell s6">
					<Board title={t('b.inflRate')} href={indHref('cpi_yoy')} source={t('src.inflRate')} delay={120}>
						{#snippet actions()}
							<span class="legend"><i class="sq"></i>{t('lg.infl')} <i class="ln"></i>{t('lg.rate')}</span>
						{/snippet}
						<Chart
							make={(k) => comboOption(k, { categories: cpi36.map((p) => mShort(p.period)), bars: cpi36.map((p) => p.value), step: cpi36.map((p) => rateBy.get(p.period) ?? null), barName: t('lg.infl'), stepName: t('lg.rate') })}
							height={220}
							label={t('b.inflRate')}
						/>
						<p class="meta note">{t('note.realRate')}</p>
					</Board>
				</div>
			{/if}

			{#if show('external') && has('exports')}
				<div class="cell s6">
					<Board title={t('b.trade')} href={indHref('exports')} source={t('src.trade')} delay={150}>
						{#snippet actions()}
							<span class="legend"><i class="sq dark"></i>{t('lg.export')} <i class="sq mid"></i>{t('lg.import')}</span>
						{/snippet}
						<Chart
							make={(k) =>
								barOption(k, {
									categories: ex.map((p) => mShort(p.period)),
									series: [
										{ name: t('lg.export'), data: ex.map((p) => p.value) },
										{ name: t('lg.import'), data: im.map((p) => p.value) }
									],
									decimals: 2,
									unit: BY_ID.exports.unit
								})}
							height={236}
							label={t('b.trade')}
						/>
					</Board>
				</div>
			{/if}

			{#if overview}
				<div class="cell s12 more-btn">
					<button class="more" data-track={more ? 'home_less' : 'home_more'} onclick={() => (more = !more)} aria-expanded={more}>{more ? t('home.less') : t('home.more', { n: EXTRA_N })}</button>
				</div>
			{/if}

			{#if show('money')}
				<div class="cell s6" class:extra={overview}>
					<Board title={t('b.heat')} href={indHref('cpi_yoy')} source={t('src.heat')} delay={180}>
						<Chart make={(k) => heatmapOption(k, { years: heatYears, values: heatValues, unit: '%' })} height={60 + heatYears.length * 40} label={t('b.heat')} />
					</Board>
				</div>
			{/if}

			{#if show('fx') && has('reserves')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.reservesY')} href={indHref('reserves')} source={t('src.months12', { src: BY_ID.reserves.source.short })} delay={210}>
						<Chart make={(k) => barOption(k, { categories: reserves.map((p) => mShort(p.period)), series: [{ name: BY_ID.reserves.name, data: reserves.map((p) => p.value) }], unit: BY_ID.reserves.unit, highlightLast: true })} height={150} label={t('b.reservesY')} />
					</Board>
				</div>
			{/if}
			{#if show('external') && has('external_debt')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.debtY')} href={indHref('external_debt')} source={t('src.wbAnnual')} delay={240}>
						<Chart make={(k) => barOption(k, { categories: debt.map((p) => p.period.slice(2)), series: [{ name: BY_ID.external_debt.name, data: debt.map((p) => p.value) }], unit: BY_ID.external_debt.unit, highlightLast: true })} height={150} label={t('b.debtY')} />
					</Board>
				</div>
			{/if}
			{#if show('money') && has('monetization')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.monetY')} href={indHref('monetization')} source={t('src.wbAnnual')} delay={270}>
						<Chart make={(k) => barOption(k, { categories: monet.map((p) => p.period.slice(2)), series: [{ name: BY_ID.monetization.name, data: monet.map((p) => p.value) }], unit: BY_ID.monetization.unit, highlightLast: true })} height={150} label={t('b.monetY')} />
					</Board>
				</div>
			{/if}
			{#if show('money') && has('m2')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.m2')} href={indHref('m2')} source={t('src.months12', { src: BY_ID.m2.source.short })} delay={285}>
						<Chart make={(k) => barOption(k, { categories: m2.map((p) => mShort(p.period)), series: [{ name: BY_ID.m2.name, data: m2.map((p) => p.value) }], unit: BY_ID.m2.unit, highlightLast: true })} height={150} label={t('b.m2')} />
					</Board>
				</div>
			{/if}
			{#if show('fx') && has('gold')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.gold')} href={indHref('gold')} source={t('src.gold')} delay={290}>
						<LineChart series={[{ name: BY_ID.gold.name, points: series('gold')! }]} freq="daily" decimals={1} unit={BY_ID.gold.unit} range="all" height={150} events={false} area />
					</Board>
				</div>
			{/if}
			{#if show('markets') && has('retail')}
				<div class="cell s3" class:extra={overview}>
					<Board title={t('b.retail')} href={indHref('retail')} source={t('src.months12', { src: BY_ID.retail.source.short })} delay={300}>
						<Chart make={(k) => barOption(k, { categories: retail.map((p) => mShort(p.period)), series: [{ name: BY_ID.retail.name, data: retail.map((p) => p.value) }], unit: BY_ID.retail.unit, highlightLast: true })} height={150} label={t('b.retail')} />
					</Board>
				</div>
			{/if}
			{#if show('markets') && has('uzse_index')}
				<div class="cell s8 t-half" class:extra={overview}>
					<Board title={t('b.uzse')} href={indHref('uzse_index')} source={t('src.uzse')} delay={295}>
						<LineChart series={[{ name: BY_ID.uzse_index.name, points: series('uzse_index')! }]} freq="daily" decimals={2} unit={BY_ID.uzse_index.unit} range="1y" height={190} events={false} area />
					</Board>
				</div>
			{/if}
			{#if show('fx') && resS}
				<div class="cell s4" class:extra={overview}>
					<Board title={t('b.reserves')} href={indHref('reserves')} source={t('src.resStruct', { period: monthYear(resS.period) })} delay={310}>
						<div class="donut">
							<div class="ring">
								<Chart make={(k) => donutOption(k, { items: resItems, decimals: 2, unit: t('res.total') })} height={168} label={t('b.reserves')} />
								<div class="center"><b>{num(resTotal, 1)}</b><span>{t('res.total')}</span></div>
							</div>
							<ul class="shares">
								{#each resItems as it, i (i)}
									<li><i style:background={K.cats[i]}></i><span>{it.name}</span><b>{num((it.value / resTotal) * 100, 0)}%</b></li>
								{/each}
							</ul>
						</div>
					</Board>
				</div>
			{/if}


			<div class="cell s8">
				<Board title={t('b.all')} delay={330}>
					{#snippet actions()}
						<button class="xls" data-track="excel_all" onclick={downloadAll} disabled={xlsBusy}>{xlsBusy ? t('dl.preparing') : t('dl.allExcel')}</button>
					{/snippet}
					<Watchlist theme={filter === 'all' || filter === 'peers' ? 'all' : filter} />
				</Board>
			</div>

			<div class="cell s4 side">
				{#if show('external') && expS}
					<Board title={t('b.exportStruct')} href={indHref('exports')} source={t('src.expStruct', { period: expPeriod })} delay={345} class={overview ? 'grow extra' : 'grow'}>
						<Chart make={(k) => treemapOption(k, { items: expItems, unit: t('res.total') })} height={300} fill label={t('b.exportStruct')} />
						<ul class="shares rows">
							{#each expItems as it, i (i)}
								<li><i style:background={K.cats[i]}></i><span>{it.name}</span><em>{num(it.value, 1)} {t('res.total')}</em><b>{num((it.value / expTotal) * 100, 0)}%</b></li>
							{/each}
						</ul>
					</Board>
				{/if}
				<Board title={t('b.calendar')} delay={360}>
					{#if rateNow}<p class="meta now">{t('cal.lastDecision', { value: num(rateNow.value, rateNow.value % 1 ? 1 : 0), date: date(rateNow.from) })}</p>{/if}
					<ul class="cal">
						{#each CALENDAR as c, i}
							<li class:next={i === 0}>
								<span class="day"><b>{c.date.slice(8, 10)}</b><span class="mono">{monthTiny(+c.date.slice(5, 7) - 1)}</span></span>
								<span class="what">{t('cal.policy')}<span class="meta">{BY_ID.policy_rate.source.short}</span></span>
							</li>
						{:else}
							<li class="meta">{t('cal.empty')}</li>
						{/each}
					</ul>
				</Board>
			</div>
		</div>
	</div>
{/key}

<style>
	.hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 14px;
		padding: 40px 0 28px;
	}
	h1 {
		font-size: 44px;
		line-height: 50px;
		font-weight: 700;
		letter-spacing: -0.035em;
	}
	.hero :global(.switch) {
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
		margin-top: 6px;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		grid-auto-flow: row dense;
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
	.cell > :global(.hero-card) {
		box-shadow: var(--shadow-sm), var(--shadow-hero);
	}
	.s3 {
		grid-column: span 3;
	}
	.side {
		flex-direction: column;
		gap: var(--gap);
	}
	.side > :global(.board) {
		flex: 0 0 auto;
	}
	.side > :global(.board.grow) {
		flex: 1 1 auto;
	}
	.side > :global(.board.grow .body) {
		display: flex;
		flex-direction: column;
	}
	.donut {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: var(--s4, 16px);
	}
	.ring {
		position: relative;
	}
	.ring .center {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}
	.ring .center b {
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.ring .center span {
		font-size: 11px;
		color: var(--ink-3);
	}
	.shares {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
		font-size: 13px;
	}
	.shares li {
		display: grid;
		grid-template-columns: 10px 1fr auto;
		align-items: center;
		gap: 8px;
		color: var(--ink-2);
	}
	.shares i {
		width: 10px;
		height: 10px;
		border-radius: 3px;
	}
	.shares.rows {
		margin-top: 14px;
		gap: 8px;
	}
	.shares.rows li {
		grid-template-columns: 10px 1fr auto 40px;
	}
	.shares em {
		font-style: normal;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.shares.rows b {
		text-align: right;
	}
	.shares b {
		font-weight: 600;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.s4 {
		grid-column: span 4;
	}
	.s6 {
		grid-column: span 6;
	}
	.s8 {
		grid-column: span 8;
	}
	.s12 {
		grid-column: 1 / -1;
	}
	.more-btn {
		display: none;
	}
	.more {
		width: 100%;
		height: 44px;
		border: 1px solid var(--border);
		border-radius: var(--r-control);
		background: var(--card);
		color: var(--ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		transition: border-color var(--dur-fast);
	}
	.more:hover {
		border-color: var(--border-strong);
	}

	.figure {
		display: flex;
		align-items: baseline;
		gap: var(--s2);
		margin-bottom: var(--s2);
	}
	.big {
		font-size: 32px;
		line-height: 38px;
		font-weight: 600;
		letter-spacing: -0.03em;
	}
	.unit {
		font-size: 14px;
		color: var(--ink-3);
		margin-right: 4px;
	}
	.legend {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: var(--ink-3);
		white-space: nowrap;
	}
	.legend i {
		margin-left: 8px;
	}
	.legend .sq {
		width: 8px;
		height: 8px;
		border-radius: 2px;
		background: var(--mark-3);
	}
	.legend .sq.dark {
		background: var(--mark);
	}
	.legend .sq.mid {
		background: var(--mark-2);
	}
	.legend .ln {
		width: 14px;
		height: 2px;
		border-radius: 1px;
		background: var(--mark);
	}
	.note {
		margin-top: var(--s1);
	}

	.now {
		margin-bottom: var(--s2);
	}
	.cal {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.cal li {
		display: grid;
		grid-template-columns: 44px 1fr;
		gap: var(--s3);
		align-items: center;
		padding: 9px 0;
		border-bottom: 1px solid var(--border);
	}
	.cal li:last-child {
		border-bottom: 0;
	}
	.day {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 4px 0;
		border-radius: var(--r-control);
		border: 1px solid var(--border);
		background: var(--muted);
		color: var(--ink-3);
		text-transform: uppercase;
	}
	.day b {
		font-size: 16px;
		line-height: 18px;
		font-weight: 600;
		color: var(--ink);
	}
	.next .day {
		border-color: color-mix(in srgb, var(--accent) 35%, var(--border));
		background: var(--accent-soft);
	}
	.next .day b {
		color: var(--accent);
	}
	.what {
		display: flex;
		flex-direction: column;
		font-size: 14px;
		line-height: 20px;
	}

	/* планшет: две колонки; доски парами, без пустых мест */
	@media (max-width: 1180px) {
		.grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.s3,
		.s4,
		.s6,
		.t-half {
			grid-column: span 3;
		}
		.s8 {
			grid-column: span 6;
		}
		.s8.t-half {
			grid-column: span 3;
		}
		/* структура экспорта во всю ширину: график и список рядом; календарь — полосой ниже */
		.side {
			grid-column: span 6;
		}
		.side > :global(.board.grow .body) {
			display: grid;
			grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
			align-items: center;
			column-gap: 24px;
		}
		.side .shares.rows {
			margin-top: 0;
		}
	}
	@media (max-width: 700px) {
		.grid {
			grid-template-columns: 1fr;
			gap: 12px;
		}
		.s3,
		.s4,
		.s6,
		.s8,
		.s8.t-half,
		.side {
			grid-column: span 1;
		}
		.side {
			flex-direction: column;
		}
		.side > :global(.board.grow .body) {
			display: flex;
			flex-direction: column;
		}
		.side .shares.rows {
			margin-top: 14px;
		}
		.more-btn {
			display: flex;
		}
		.grid:not(.more) .extra,
		.grid:not(.more) :global(.extra) {
			display: none;
		}
		h1 {
			font-size: 26px;
			line-height: 32px;
		}
		.hero {
			padding: 24px 0 18px;
		}
	}
</style>
