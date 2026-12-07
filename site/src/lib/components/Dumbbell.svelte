<script lang="ts">
	import { t } from '#lib/i18n.svelte.ts';
	// «Гантели»: год назад → сейчас по каждой стране. Сразу видно и уровень, и направление.
	// Узбекистан — акцентом, остальные — оттенками основного цвета. Точки «переезжают» при появлении.
	import { onMount } from 'svelte';
	import { num } from '#lib/data/format.ts';

	let { rows, decimals = 1, unit = '' }: { rows: { name: string; from: number | null; to: number | null; focus?: boolean }[]; decimals?: number; unit?: string } =
		$props();

	let shown = $state(false);
	let hi = $state<string | null>(null);
	onMount(() => requestAnimationFrame(() => (shown = true)));

	const vals = $derived(rows.flatMap((r) => [r.from, r.to]).filter((v): v is number => v != null));
	const lo = $derived(Math.floor(Math.min(0, ...vals)));
	const hiV = $derived(Math.ceil(Math.max(...vals) * 1.05));
	const x = (v: number) => ((v - lo) / (hiV - lo || 1)) * 100;
	const sorted = $derived([...rows].sort((a, b) => (b.to ?? -Infinity) - (a.to ?? -Infinity)));
</script>

<div class="db">
	<div class="legend meta"><span class="o"></span>{t('yearAgo')} <span class="f"></span>{t('now')}</div>
	{#each sorted as r (r.name)}
		<div class="row" class:focus={r.focus} class:dim={hi && hi !== r.name} onpointerenter={() => (hi = r.name)} onpointerleave={() => (hi = null)} role="presentation">
			<span class="name">{r.name}</span>
			{#if r.from == null || r.to == null}
				<span class="na meta">{t('noData')}</span>
			{:else}
				{@const a = x(r.from)}
				{@const b = x(shown ? r.to : r.from)}
				<span class="track">
					<span class="bar" class:up={r.to > r.from} style:left="{Math.min(a, b)}%" style:width="{Math.abs(b - a)}%"></span>
					<span class="dot from" style:left="{a}%" title="{t('yearAgo')}: {num(r.from, decimals)}{unit}"></span>
					<span class="dot to" style:left="{b}%" title="{t('now')}: {num(r.to, decimals)}{unit}"></span>
				</span>
				<span class="v">{num(r.to, decimals)}{unit}</span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.db {
		display: grid;
		gap: 6px;
	}
	.legend {
		display: flex;
		align-items: center;
		gap: 6px;
		justify-content: flex-end;
	}
	.legend span {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		margin-left: 8px;
	}
	.legend .o {
		border: 1.5px solid var(--ink-3);
	}
	.legend .f {
		background: var(--mark);
	}
	.row {
		display: grid;
		grid-template-columns: 92px 1fr 48px;
		align-items: center;
		gap: 10px;
		font-size: 13px;
		line-height: 22px;
		transition: opacity var(--dur-fast);
	}
	.row.dim {
		opacity: 0.35;
	}
	.name {
		color: var(--ink-2);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.focus .name,
	.focus .v {
		color: var(--ink);
		font-weight: 700;
	}
	.track {
		position: relative;
		height: 22px;
		background: linear-gradient(var(--border), var(--border)) 0 50% / 100% 1px no-repeat;
	}
	.bar {
		position: absolute;
		top: 50%;
		height: 4px;
		margin-top: -2px;
		border-radius: 2px;
		background: var(--mark-3);
		transition:
			left 900ms var(--ease-spring),
			width 900ms var(--ease-spring);
	}
	.focus .bar {
		background: color-mix(in srgb, var(--accent) 55%, transparent);
	}
	.dot {
		position: absolute;
		top: 50%;
		width: 11px;
		height: 11px;
		margin: -5.5px 0 0 -5.5px;
		border-radius: 50%;
		transition:
			left 900ms var(--ease-spring),
			transform var(--dur-fast) var(--ease-spring);
	}
	.dot.from {
		border: 1.5px solid var(--mark-2);
		background: var(--bg);
	}
	.dot.to {
		background: var(--mark);
	}
	.focus .dot.to {
		background: var(--accent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent);
	}
	.row:hover .dot {
		transform: scale(1.35);
	}
	.v {
		text-align: right;
	}
	.na {
		grid-column: 2 / 4;
		font-style: italic;
	}
</style>
