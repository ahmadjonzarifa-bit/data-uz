<script lang="ts">
	// Карточки официальных курсов ЦБ — на страницах курсов валют. Текущая валюта выделена;
	// клик открывает страницу другой валюты, не прокручивая страницу наверх.
	import { indHref } from '#lib/link.ts';
	import { BY_ID } from '#lib/data/catalog.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { series } from '#lib/data/store.ts';
	import { date, num } from '#lib/data/format.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import Board from './Board.svelte';
	import Sparkline from './Sparkline.svelte';
	import Delta from './Delta.svelte';

	let { active }: { active: string } = $props();

	// порядок как в сводке курсов на сайте ЦБ
	const CCY: [string, string][] = [
		['usd_uzs', '$'],
		['eur_uzs', '€'],
		['rub_uzs', '₽'],
		['gbp_uzs', '£'],
		['jpy_uzs', '¥'],
		['chf_uzs', 'Fr'],
		['cny_uzs', '元']
	];
	const cards = CCY.filter(([id]) => BY_ID[id]).map(([id, sym]) => ({
		id,
		sym,
		code: id.slice(0, 3).toUpperCase(),
		l: latest(id),
		spark: (series(id) ?? []).slice(-90).map((p) => p.value as number)
	}));
	const asOf = cards[0]?.l.last.period;
</script>

{#if cards.length > 1}
	<Board title={t('b.fxRates')} source={t('src.fxRates', { date: date(asOf ?? null) })} delay={40}>
		<div class="strip">
			{#each cards as c (c.id)}
				<a class="ccy" class:on={c.id === active} href={indHref(c.id)} data-sveltekit-noscroll aria-current={c.id === active ? 'page' : undefined}>
					<span class="top">
						<span class="sym" aria-hidden="true">{c.sym}</span>
						<span class="code">{c.code}</span>
					</span>
					<span class="rate">{num(c.l.last.value, c.l.ind.decimals)}</span>
					<span class="delta"><Delta l={c.l} text={c.l.changeText} /></span>
					<span class="spark"><Sparkline values={c.spark} height={28} decimals={c.l.ind.decimals} /></span>
				</a>
			{/each}
		</div>
	</Board>
{/if}

<style>
	.strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
		gap: 10px;
	}
	/* телефон: одна лента с прокруткой вбок вместо столбика из семи карточек */
	@media (max-width: 640px) {
		.strip {
			grid-template-columns: none;
			grid-auto-flow: column;
			grid-auto-columns: 44%;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
			margin: 0 -16px;
			padding: 0 16px 2px;
			scroll-padding: 0 16px;
		}
		.ccy {
			scroll-snap-align: start;
		}
	}
	.ccy {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 12px 8px;
		border: 1px solid var(--border);
		border-radius: var(--r-inner);
		background: var(--card);
		color: var(--ink);
		transition:
			border-color var(--dur-fast),
			background-color var(--dur-fast),
			box-shadow var(--dur-base) var(--ease-out);
	}
	.ccy:hover {
		border-color: var(--border-strong);
		box-shadow: var(--shadow-sm);
	}
	.ccy.on {
		background: var(--muted);
		border-color: var(--ink);
	}
	.top {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.sym {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: var(--r-pill);
		background: var(--muted);
		color: var(--ink-2);
		font-size: 13px;
		font-weight: 600;
	}
	.ccy.on .sym {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.code {
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--ink-2);
	}
	.rate {
		font-size: 20px;
		line-height: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.delta {
		display: flex;
	}
	.spark {
		display: block;
		margin-top: 2px;
	}
</style>
