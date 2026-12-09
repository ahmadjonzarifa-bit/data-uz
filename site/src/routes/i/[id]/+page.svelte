<script lang="ts">
	import { homeHref } from '#lib/link.ts';
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { BY_ID, COUNTRIES, THEMES, type Country } from '#lib/data/catalog.ts';
	import { extremeSince, latest, yoy, yoySeries } from '#lib/data/analytics.ts';
	import { DATA_AS_OF, MOCK, PEERS_CPI, series, seriesMeta } from '#lib/data/store.ts';
	import { date, num, period, periodTo, withUnit } from '#lib/data/format.ts';
	import { cite, csv, download } from '#lib/data/cite.ts';
	import { exportPNG, exportSVG } from '#lib/charts/registry.ts';
	import { barOption, candleOption, toCandles, type K } from '#lib/charts/theme.ts';
	import { ui, type CiteFormat } from '#lib/state.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Chart from '#lib/components/Chart.svelte';
	import Kpi from '#lib/components/Kpi.svelte';
	import LineChart, { toDate, type Range } from '#lib/components/LineChart.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Dumbbell from '#lib/components/Dumbbell.svelte';
	import Delta from '#lib/components/Delta.svelte';
	import CurrencyStrip from '#lib/components/CurrencyStrip.svelte';
	import { i18n, t } from '#lib/i18n.svelte.ts';
	import { exportIndicator } from '#lib/data/excel.ts';
	import { pp } from '#lib/data/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const ind = $derived(BY_ID[data.id]);
	const l = $derived(latest(data.id));
	const raw = $derived(series(data.id)!);

	let range = $state<Range>('3y');
	let transform = $state<'level' | 'yoy'>('level');
	let view = $state<'chart' | 'table'>('chart');
	let kind = $state<'main' | 'area'>('main'); // свечи (ежедневные) или столбики (остальные) / область
	let zonesOn = $state(false);
	let copied = $state(false);
	let linkCopied = $state(false);

	const status = (s: string) => t(`st.${s}` as 'st.final');
	let xlsBusy = $state(false);
	async function downloadXlsx() {
		xlsBusy = true;
		try {
			await exportIndicator(ind.id);
		} finally {
			xlsBusy = false;
		}
	}
	const ZONES: Record<string, { from: number; to: number; color: string }[]> = {
		cpi_yoy: [
			{ from: 0, to: 5, color: 'rgba(46,125,79,0.10)' },
			{ from: 5, to: 10, color: 'rgba(201,154,6,0.12)' },
			{ from: 10, to: 30, color: 'rgba(178,59,46,0.10)' }
		]
	};

	const shown = $derived(transform === 'yoy' ? yoySeries(raw, ind) : raw);
	const unit = $derived(transform === 'yoy' ? '% ' + t('yoy') : ind.unit);
	const decimals = $derived(transform === 'yoy' ? 1 : ind.decimals);
	const tableRows = $derived([...shown].reverse().slice(0, ind.freq === 'daily' ? 30 : 24));
	const revisions = $derived(raw.filter((p) => p.vintages?.length));

	// статистика за 3 года
	const stats = $derived.by(() => {
		const per = ind.freq === 'daily' ? 750 : ind.freq === 'monthly' ? 36 : ind.freq === 'quarterly' ? 12 : 3;
		const v = raw.slice(-per).map((p) => p.value).filter((x): x is number => x != null);
		return { min: Math.min(...v), max: Math.max(...v), avg: v.reduce((s, x) => s + x, 0) / v.length };
	});

	// цвет изменения по смыслу: улучшение — зелёный, ухудшение — красный, нейтральное — серый
	const tone = (k: K, v: number) =>
		ind.direction === 'neutral' || v === 0 ? k.mark2 : (v > 0) === (ind.direction === 'higher_better') ? k.mark : k.bad;
	// изменения по периодам — столбики со знаком
	const changes = $derived.by(() => {
		const pts = raw.filter((p) => p.value != null);
		const take = ind.freq === 'daily' ? 20 : 12;
		const tail = pts.slice(-(take + 1));
		const ch = tail.slice(1).map((p, i) =>
			ind.changeUnit === 'pct' ? +((p.value! / tail[i].value! - 1) * 100).toFixed(2) : +(p.value! - tail[i].value!).toFixed(2)
		);
		const cats = tail.slice(1).map((p) => period(p.period, ind.freq, 'short').replace(' 20', ' ').replace(/\.\d{4}$/, ''));
		return { cats, ch };
	});
	const changesMake = (k: K) =>
		barOption(k, {
			categories: changes.cats,
			series: [{ name: t('x.changeUnit'), data: changes.ch, colors: changes.ch.map((v) => tone(k, v)) }],
			decimals: 2,
			unit: ind.changeUnit === 'pct' ? '%' : ind.changeUnit === 'pp' ? pp() : ind.unit
		});

	// основной график: свечи для ежедневных рядов, столбики для остальных
	const cutoffFrom = $derived.by(() => {
		if (range === 'all') return null;
		const last = new Date(toDate(raw.at(-1)!.period, ind.freq) + 'T00:00:00Z');
		const years = { '1m': 1 / 12, '1y': 1, '3y': 3, '5y': 5 }[range];
		return new Date(last.getTime() - years * 365.25 * 864e5).toISOString().slice(0, 10);
	});
	const mainMake = $derived.by(() => {
		if (ind.freq === 'daily' && transform === 'level') {
			const by = range === 'all' || range === '5y' ? ('month' as const) : ('week' as const);
			const c = toCandles(raw, range === '1m' ? 'week' : by, cutoffFrom);
			return (k: K) => candleOption(k, { ...c, by: range === '1m' ? 'week' : by, decimals: ind.decimals });
		}
		const pts = shown.filter((p) => !cutoffFrom || toDate(p.period, ind.freq) >= cutoffFrom);
		return (k: K) =>
			barOption(k, {
				categories: pts.map((p) => period(p.period, ind.freq, 'short')),
				series: [{ name: ind.name, data: pts.map((p) => p.value) }],
				decimals,
				unit,
				signed: true,
				highlightLast: true
			});
	});

	// сравнение с соседями: годовая инфляция Всемирного банка (последние два доступных года по каждой стране)
	const ORDER: Country[] = ['UZB', 'KAZ', 'RUS', 'TJK', 'KGZ', 'TKM'];
	const peerSeries = $derived(
		data.id === 'cpi_yoy'
			? ORDER.filter((c) => PEERS_CPI.countries[c]?.length).map((c) => {
					const pts = PEERS_CPI.countries[c];
					return { name: COUNTRIES[c].name, from: pts.at(-2)?.value ?? null, to: pts.at(-1)!.value, focus: c === 'UZB' };
				})
			: []
	);
	const meta = $derived(seriesMeta(data.id));
	const related = $derived(ind.related.filter((r) => BY_ID[r]));
	/** «Источник, опубл. дата» — или просто источник, если дата публикации неизвестна */
	const pubLine = (src: string) => (l.last.published ? t('pubBy', { src, date: date(l.last.published) }) : src);

	const citeText = $derived(cite(ind, l.last, DATA_AS_OF, ui.citeFormat));
	const formats = $derived<{ value: CiteFormat; label: string }[]>([
		{ value: 'text', label: t('cite.text') },
		{ value: 'gost', label: 'ГОСТ' },
		{ value: 'apa', label: 'APA' }
	]);
	async function copy() {
		await navigator.clipboard.writeText(citeText);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}
	async function copyLink() {
		await navigator.clipboard.writeText(location.href);
		linkCopied = true;
		setTimeout(() => (linkCopied = false), 1500);
	}

	// состояние вида в URL (постоянная ссылка)
	onMount(() => {
		const q = new URLSearchParams(location.search);
		if (q.get('range')) range = q.get('range') as Range;
		else if (ind.freq === 'annual') range = 'all';
		if (ind.id === 'gold') kind = 'area'; // история редкая (архивные копии), свечи по ней неинформативны
		if (q.get('transform') === 'yoy' && ind.yoy) transform = 'yoy';
		if (q.get('view') === 'table') view = 'table';
	});
	let mounted = false;
	$effect(() => {
		const q = new URLSearchParams();
		if (range !== '3y') q.set('range', range);
		if (transform !== 'level') q.set('transform', transform);
		if (view !== 'chart') q.set('view', view);
		const s = q.toString();
		if (!mounted) {
			mounted = true;
			return;
		}
		replaceState(s ? `?${s}` : location.pathname, {});
	});

	const ranges = $derived<{ value: Range; label: string }[]>([
		...(ind.freq === 'daily' ? [{ value: '1m' as Range, label: t('r.1m') }] : []),
		{ value: '1y', label: t('r.1y') },
		{ value: '3y', label: t('r.3y') },
		{ value: '5y', label: t('r.5y') },
		{ value: 'all', label: t('r.all') }
	]);
</script>

<svelte:head><title>{ind.name} — data.uz</title></svelte:head>

<a class="back" href={homeHref()}><span aria-hidden="true">←</span> {t('back')}</a>

{#key data.id}
	<div class="grid">
		<!-- Шапка показателя -->
		<div class="cell s12">
			<Board class="hero">
				<div class="hero-in">
					<div>
						<div class="label">{THEMES.find((t) => t.id === ind.theme)?.name}</div>
						<h1>{ind.name}</h1>
						<div class="value">
							{num(l.last.value, ind.decimals)}<span class="unit">{ind.unit.startsWith('%') ? ind.unit : ' ' + ind.unit}</span>
						</div>
						<div class="chips">
							<Delta {l} text="{l.changeText.replace(/^[+−]/, '')} {periodTo(l.prev.period, ind.freq)}" />
							{#if yoy(ind.id)}<span class="chip">{yoy(ind.id)}</span>{/if}
							<span class="chip" title={t('sigTip')}>{l.sigText} · {num(Math.abs(l.z), 1)}σ</span>
						</div>
						<div class="meta when">
							{period(l.last.period, ind.freq)} · {pubLine(ind.source.short)}
							{#if l.last.status === 'preliminary'}· <i>{t('preliminary')}</i>{/if}
							{#if ind.derived}· <i>{t('derived')}</i>{/if}
						</div>
					</div>
					<dl class="stats">
						<div><dt>{t('min3y')}</dt><dd>{num(stats.min, ind.decimals)}</dd></div>
						<div><dt>{t('max3y')}</dt><dd>{num(stats.max, ind.decimals)}</dd></div>
						<div><dt>{t('avg3y')}</dt><dd>{num(stats.avg, ind.decimals)}</dd></div>
						<div><dt>{t('freq')}</dt><dd class="small">{ind.freqLabel}</dd></div>
					</dl>
				</div>
			</Board>
		</div>

		<!-- Курсы других валют ЦБ — только на страницах курсов -->
		{#if ind.id.endsWith('_uzs')}
			<div class="cell s12"><CurrencyStrip active={ind.id} /></div>
		{/if}

		<!-- Основной график -->
		<div class="cell s8">
			<Board>
				<div class="controls">
					<Switch options={ranges} bind:value={range} label={t('r.label')} track="range" />
					{#if ind.yoy}
						<Switch options={[{ value: 'level', label: t('level') }, { value: 'yoy', label: t('yoy') }]} bind:value={transform} label={t('transform')} track="transform" />
					{/if}
					{#if ZONES[ind.id]}
						<label class="check"><input type="checkbox" bind:checked={zonesOn} /> {t('thresholds')}</label>
					{/if}
					<span class="spacer"></span>
					{#if view === 'chart'}
						<Switch options={[{ value: 'main', label: ind.freq === 'daily' && transform === 'level' ? t('candles') : t('bars') }, { value: 'area', label: t('area') }]} bind:value={kind} label={t('chartType')} track="chart_kind" />
					{/if}
					<Switch options={[{ value: 'chart', label: t('chart') }, { value: 'table', label: t('table') }]} bind:value={view} label={t('view')} track="view" />
				</div>
				{#if view === 'chart' && kind === 'main'}
					<Chart id="main-{ind.id}" title="{ind.short}{transform === 'yoy' ? ', ' + t('yoy') : ''}" source={pubLine(ind.source.name)} make={mainMake} height={380} label="{ind.name}: {withUnit(l.last.value, ind)}" />
					{#if ind.freq === 'daily' && transform === 'level'}<p class="meta mock">{t('candleNote')}</p>{/if}
				{:else if view === 'chart'}
					<LineChart
						id="main-{ind.id}"
						title="{ind.short}{transform === 'yoy' ? ', ' + t('yoy') : ''}"
						source={pubLine(ind.source.name)}
						series={[{ name: ind.name, points: shown, width: 2 }]}
						freq={ind.freq}
						{decimals}
						{unit}
						{range}
						height={380}
						area
						zones={zonesOn ? ZONES[ind.id] : []}
						label="{ind.name}: {withUnit(l.last.value, ind)}, {period(l.last.period, ind.freq)}"
					/>
				{:else}
					<div class="table-wrap">
						<table class="data">
							<thead><tr><th>{t('period')}</th><th class="r">{unit}</th><th>{t('status')}</th><th class="r">{t('published')}</th></tr></thead>
							<tbody>
								{#each tableRows as p (p.period)}
									<tr>
										<td>{period(p.period, ind.freq)}</td>
										<td class="r b">{num(p.value, decimals)}</td>
										<td class="meta"><i>{p.status === 'final' ? '' : status(p.status)}</i></td>
										<td class="r meta">{date(p.published)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
				{#if MOCK}<p class="meta mock">{t('mockNote')}</p>{/if}
			</Board>
		</div>

		<!-- Источник и цитата -->
		<div class="cell s4">
			<Board title={t('srcCite')}>
				<dl class="src">
					<dt>{t('source')}</dt>
					<dd><a href={ind.source.url} target="_blank" rel="noopener">{ind.source.name}</a></dd>
					<dt>{t('period')}</dt>
					<dd>{period(l.last.period, ind.freq)}</dd>
					<dt>{t('published')}</dt>
					<dd>{date(l.last.published)}</dd>
					<dt>{t('retrieved')}</dt>
					<dd>{date(DATA_AS_OF)}, {DATA_AS_OF.slice(11, 16)}</dd>
					<dt>{t('status')}</dt>
					<dd>{status(l.last.status)}{ind.derived ? ' · ' + t('derived') : ''}</dd>
				</dl>
				<div class="cite-head">
					<span class="label">{t('cite')}</span>
					<Switch small options={formats} bind:value={ui.citeFormat} label={t('citeFormat')} track="cite_format" />
				</div>
				<blockquote>{citeText}</blockquote>
				<button class="primary" data-track="cite_copy" onclick={copy}><Icon name="copy" size={16} />{copied ? t('copied') : t('copy')}</button>
				<div class="exports">
					<button data-track="png" disabled={view !== 'chart'} onclick={() => exportPNG(`main-${ind.id}`, `data-uz_${ind.id}`)}>PNG</button>
					<button data-track="svg" disabled={view !== 'chart'} onclick={() => exportSVG(`main-${ind.id}`, `data-uz_${ind.id}`)}>SVG</button>
					<button data-track="csv" onclick={() => download(`data-uz_${ind.id}.csv`, csv(ind, raw))}>CSV</button>
					<button class="xl" data-track="excel" onclick={downloadXlsx} disabled={xlsBusy}>{xlsBusy ? '…' : t('dl.excel')}</button>
					<button data-track="link_copy" onclick={copyLink}>{linkCopied ? t('copied') : t('link')}</button>
				</div>
			</Board>
		</div>

		<!-- Изменения по периодам -->
		<div class="cell s6">
			<Board title={t(`changes.${ind.freq}`)}>
				<Chart make={changesMake} height={200} label={t(`changes.${ind.freq}`)} />
			</Board>
		</div>

		<!-- О показателе -->
		<div class="cell s6">
			<Board title={t('about')}>
				<p class="fact">
					{t(ind.freq === 'daily' ? 'factDaily' : 'fact', { name: ind.name, period: period(l.last.period, ind.freq), value: withUnit(l.last.value, ind), change: l.changeText, to: periodTo(l.prev.period, ind.freq) })}{#if extremeSince(ind.id)}; {extremeSince(ind.id)}{/if}.
				</p>
				<p class="def">{ind.definition}</p>
				{#if ind.context}<p class="def">{ind.context}</p>{/if}
				<p class="read">{ind.howToRead}</p>
				{#if ind.derived}<p class="meta">{t('formula')}: {ind.derived}</p>{/if}
				{#if meta?.note && i18n.lang === 'ru'}<p class="meta">{meta.note}</p>{/if}
				{#if meta?.status === 'stale'}<p class="meta stale">{t('staleNote', { date: date(meta.retrieved) })}</p>{/if}
			</Board>
		</div>

		{#if peerSeries.length > 1}
			<div class="cell s6">
				<Board title={t('peers', { short: ind.short })} source={t('src.peersWB')}>
					<Dumbbell rows={peerSeries} decimals={ind.decimals} unit={ind.unit.startsWith('%') ? '%' : ''} />
				</Board>
			</div>
		{/if}

		{#each related as r, i}
			<div class="cell s4"><Kpi l={latest(r)} delay={i * 40} /></div>
		{/each}

		{#if revisions.length}
			<div class="cell s12">
				<Board title={t('revisions')}>
					<table class="data">
						<thead><tr><th>{t('period')}</th><th class="r">{t('was')}</th><th class="r">{t('pubShort')}</th><th class="r">{t('became')}</th><th class="r">{t('pubShort')}</th></tr></thead>
						<tbody>
							{#each revisions as p}
								{#each p.vintages ?? [] as v}
									<tr>
										<td>{period(p.period, ind.freq)}</td>
										<td class="r">{num(v.value, ind.decimals)}</td>
										<td class="r meta">{date(v.published)}</td>
										<td class="r b">{num(p.value, ind.decimals)}</td>
										<td class="r meta">{date(p.published)}</td>
									</tr>
								{/each}
							{/each}
						</tbody>
					</table>
				</Board>
			</div>
		{/if}
	</div>
{/key}

<style>
	.back {
		display: inline-flex;
		gap: 6px;
		margin-bottom: var(--s3);
		font-size: 14px;
		color: var(--ink-2);
		padding: 4px 12px;
		border-radius: var(--r-control);
		transition: background-color var(--dur-fast);
	}
	.back:hover {
		background: var(--muted);
		color: var(--ink);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: var(--gap);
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
	.s6 {
		grid-column: span 6;
	}
	.s8 {
		grid-column: span 8;
	}
	.s12 {
		grid-column: span 12;
	}
	.hero-in {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		flex-wrap: wrap;
		gap: var(--s5);
	}
	h1 {
		font-size: 30px;
		line-height: 36px;
		font-weight: 700;
		letter-spacing: -0.03em;
		margin-top: 2px;
	}
	.value {
		margin-top: var(--s2);
		font-size: 52px;
		line-height: 56px;
		font-weight: 600;
		letter-spacing: -0.035em;
	}
	.unit {
		font-size: 20px;
		font-weight: 400;
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: var(--s2);
	}
	.when {
		margin-top: var(--s2);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(110px, 1fr));
		margin: 0;
		border: 1px solid var(--border);
		border-radius: var(--r-panel);
		overflow: hidden;
	}
	.stats div {
		padding: 10px 14px;
		border-left: 1px solid var(--border);
		margin-left: -1px;
		background: var(--muted);
	}
	.stats dt {
		font-size: 12px;
		color: var(--ink-3);
	}
	.stats dd {
		margin: 2px 0 0;
		font-size: 20px;
		line-height: 24px;
		font-weight: 700;
	}
	.stats dd.small {
		font-size: 14px;
		line-height: 24px;
		font-weight: 400;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
		margin-bottom: var(--s3);
	}
	.spacer {
		flex: 1;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		color: var(--ink-2);
		cursor: pointer;
	}
	.check input {
		accent-color: var(--accent);
	}
	.mock {
		margin-top: var(--s2);
		font-style: italic;
	}
	.table-wrap {
		max-height: 380px;
		overflow-y: auto;
	}
	.data {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
		line-height: 20px;
	}
	.data th {
		text-align: left;
		font-weight: 400;
		font-size: 12px;
		color: var(--ink-3);
		padding: 0 8px 6px 0;
		border-bottom: 1px solid var(--border);
	}
	.data td {
		padding: 6px 8px 6px 0;
		border-bottom: 1px solid var(--border);
	}
	.r {
		text-align: right !important;
	}
	.b {
		font-weight: 700;
	}
	.src {
		display: grid;
		grid-template-columns: 104px 1fr;
		gap: 5px var(--s3);
		margin: 0 0 var(--s4);
		font-size: 14px;
		line-height: 19px;
	}
	.src dt {
		color: var(--ink-3);
	}
	.src dd {
		margin: 0;
	}
	.src a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--border-strong);
		text-underline-offset: 3px;
	}
	.src a:hover {
		text-decoration: underline;
	}
	.cite-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	blockquote {
		margin: var(--s2) 0 var(--s3);
		padding: 10px 12px;
		border-radius: var(--r-control);
		background: var(--muted);
		font-size: 14px;
		line-height: 20px;
		color: var(--ink-2);
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.primary {
		width: 100%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--s2);
		padding: 9px 14px;
		border-radius: var(--r-control);
		color: var(--accent-ink);
		background: var(--accent);
		font-size: 14px;
		font-weight: 500;
		box-shadow: var(--shadow-sm);
		transition: filter var(--dur-fast);
	}
	.primary:hover {
		filter: brightness(1.08);
	}
	.exports {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 6px;
		margin-top: var(--s2);
	}
	.exports button {
		padding: 6px 0;
		border-radius: var(--r-control);
		font-size: 13px;
		font-weight: 500;
		color: var(--ink-2);
		background: var(--card);
		border: 1px solid var(--border);
		transition: color var(--dur-fast), border-color var(--dur-fast);
	}
	.exports button:hover:not(:disabled) {
		color: var(--ink);
		border-color: var(--border-strong);
	}
	.exports button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.fact {
		font-size: 17px;
		line-height: 25px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.def {
		margin-top: var(--s2);
		font-size: 15px;
		line-height: 22px;
		color: var(--ink-2);
	}
	.read {
		margin-top: var(--s3);
		padding: 10px 12px;
		border-radius: var(--r-control);
		background: var(--muted);
		border: 1px solid var(--border);
		font-size: 15px;
		line-height: 22px;
	}
	@media (max-width: 1180px) {
		.s4,
		.s6,
		.s8 {
			grid-column: span 12;
		}
		/* планшет: статистика одной строкой во всю ширину */
		.stats {
			width: 100%;
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (max-width: 700px) {
		.grid {
			gap: 10px;
		}
		.value {
			font-size: 40px;
			line-height: 44px;
		}
		h1 {
			font-size: 24px;
			line-height: 30px;
		}
		.spacer {
			display: none;
		}
		/* телефон: три числа одной компактной строкой, график ближе к началу */
		.stats {
			width: 100%;
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.stats div:last-child {
			display: none;
		}
		.stats div {
			padding: 8px 10px;
		}
		.stats dt {
			font-size: 11px;
			line-height: 14px;
		}
		.stats dd {
			font-size: 16px;
			line-height: 22px;
		}
		.hero-in {
			gap: var(--s4);
		}
		/* переключатели — одна лента с прокруткой вбок вместо трёх рядов */
		.controls {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			margin: 0 -16px var(--s3);
			padding: 0 16px 2px;
		}
		.controls::-webkit-scrollbar {
			display: none;
		}
		.controls > :global(*) {
			flex: none;
		}
	}
</style>
