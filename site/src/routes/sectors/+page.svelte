<script lang="ts">
	// «Отрасли и компании» (PLAN.md, часть VI): блоки в порядке, предложенном экспертом.
	// Готовые ведут на страницу отрасли, остальные показывают, откуда будут данные.
	import { banksHref, homeHref } from '#lib/link.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { hasSeries } from '#lib/data/store.ts';
	import { num, period } from '#lib/data/format.ts';
	import { t, type Key } from '#lib/i18n.svelte.ts';

	const BLOCKS: { id: string; ready: boolean; href?: () => string; src: string }[] = [
		{ id: 'banks', ready: hasSeries('bank_assets'), href: banksHref, src: 'cbu.uz' },
		{ id: 'oil', ready: false, src: 'openinfo.uz · ung.uz' },
		{ id: 'mining', ready: false, src: 'openinfo.uz · ngmk.uz · agmk.uz' },
		{ id: 'insurance', ready: false, src: 'gross.uz' },
		{ id: 'industry', ready: false, src: 'stat.uz' }
	];
	const BANK_KPI = ['bank_assets', 'bank_npl', 'bank_car', 'bank_roe'].filter(hasSeries).map((id) => latest(id));
</script>

<svelte:head><title>{t('sec.title')} — data.uz</title></svelte:head>

<a class="back" href={homeHref()}><span aria-hidden="true">←</span> {t('back')}</a>

<section class="head">
	<h1>{t('sec.title')}</h1>
	<p class="lead">{t('sec.lead')}</p>
</section>

<div class="grid">
	{#each BLOCKS as b, i (b.id)}
		{#if b.ready && b.href}
			<a class="card block ready" href={b.href()} data-track="sector:{b.id}">
				<span class="no mono">0{i + 1}</span>
				<h2>{t(`sec.${b.id}` as Key)} <span class="go" aria-hidden="true">→</span></h2>
				<p class="sub">{t(`sec.${b.id}Sub` as Key)}</p>
				{#if b.id === 'banks'}
					<dl class="kpis">
						{#each BANK_KPI as l (l.ind.id)}
							<div>
								<dt>{l.ind.short.replace(/, .*$/, '')}</dt>
								<dd>{num(l.last.value, l.ind.decimals)}<span>{l.ind.unit === '%' ? '%' : ' ' + l.ind.unit}</span></dd>
							</div>
						{/each}
					</dl>
					<p class="meta mono">{BANK_KPI[0] ? period(BANK_KPI[0].last.period, 'monthly') : ''} · {b.src}</p>
				{/if}
			</a>
		{:else}
			<div class="card block">
				<span class="no mono">0{i + 1}</span>
				<h2>{t(`sec.${b.id}` as Key)} <span class="soon">{t('sec.soon')}</span></h2>
				<p class="sub">{t(`sec.${b.id}Sub` as Key)}</p>
				<p class="meta mono">{b.src}</p>
			</div>
		{/if}
	{/each}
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
		margin-bottom: var(--s5);
		max-width: 760px;
	}
	h1 {
		font-size: 32px;
		line-height: 38px;
		letter-spacing: -0.03em;
	}
	.lead {
		margin-top: 8px;
		font-size: 16px;
		line-height: 24px;
		color: var(--ink-2);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap);
	}
	.block {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 20px 22px;
		color: var(--ink);
		min-height: 150px;
	}
	.block:first-child {
		grid-column: 1 / -1;
	}
	.ready {
		transition:
			border-color var(--dur-base) var(--ease-out),
			box-shadow var(--dur-base) var(--ease-out);
	}
	.ready:hover {
		border-color: var(--border-strong);
		box-shadow: var(--shadow-hover);
	}
	.no {
		font-size: 12px;
		color: var(--ink-3);
	}
	h2 {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 20px;
		letter-spacing: -0.02em;
	}
	.go {
		color: var(--accent);
	}
	.soon {
		font-size: 11px;
		font-weight: 500;
		padding: 1px 8px;
		border-radius: var(--r-pill);
		background: var(--muted);
		color: var(--ink-3);
	}
	.sub {
		color: var(--ink-2);
		font-size: 14px;
	}
	.block .meta {
		margin-top: auto;
		font-size: 11px;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.kpis {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12px;
		margin: 8px 0 6px;
	}
	.kpis dt {
		font-size: 12px;
		color: var(--ink-3);
	}
	.kpis dd {
		margin: 2px 0 0;
		font-size: 24px;
		font-weight: 650;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.kpis dd span {
		font-size: 13px;
		font-weight: 400;
		color: var(--ink-3);
	}
	@media (max-width: 700px) {
		.grid {
			grid-template-columns: 1fr;
		}
		.kpis {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		h1 {
			font-size: 26px;
			line-height: 32px;
		}
	}
</style>
