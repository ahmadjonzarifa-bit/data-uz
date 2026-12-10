<script lang="ts">
	import { indHref } from '#lib/link.ts';
	// Бегущая строка последних значений (моноширинный шрифт). Останавливается при наведении.
	import { INDICATORS } from '#lib/data/catalog.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { num, t } from '#lib/data/format.ts';

	// бегущая строка — только основные показатели; второстепенные валюты — в таблице и на своих страницах
	const items = INDICATORS.filter((i) => !i.secondary && !i.sector).map((i) => latest(i.id));
</script>

<div class="ticker mono" aria-label={t('b.all')}>
	<div class="track">
		{#each [0, 1] as copy}
			<div class="run" aria-hidden={copy === 1}>
				{#each items as l (l.ind.id + copy)}
					<a href={indHref(l.ind.id)} tabindex={copy === 1 ? -1 : 0}>
						<b>{l.ind.code ?? l.ind.id}</b>
						{num(l.last.value, l.ind.decimals)}
						<span class={l.tone === 'good' ? 'up' : l.tone === 'bad' ? 'down' : 'flat'}>{l.delta > 0 ? '▲' : l.delta < 0 ? '▼' : '–'} {l.changeText.replace(/^[+−]/, '')}</span>
					</a>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.ticker {
		overflow: hidden;
		border-top: 1px solid var(--border);
		background: var(--card);
		mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent);
	}
	.track {
		display: flex;
		width: max-content;
		animation: run 80s linear infinite;
	}
	.ticker:hover .track {
		animation-play-state: paused;
	}
	@keyframes run {
		to {
			transform: translateX(-50%);
		}
	}
	.run {
		display: flex;
	}
	a {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 7px 18px;
		color: var(--ink-2);
		white-space: nowrap;
		border-right: 1px solid var(--border);
		transition: background-color var(--dur-fast);
	}
	a:hover {
		background: var(--muted);
		color: var(--ink);
	}
	b {
		color: var(--ink);
		font-weight: 600;
	}
	.flat {
		color: var(--ink-3);
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			animation: none;
		}
		.ticker {
			overflow-x: auto;
		}
	}
</style>
