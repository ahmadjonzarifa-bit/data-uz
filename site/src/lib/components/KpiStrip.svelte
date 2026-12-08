<script lang="ts">
	import { indHref } from '#lib/link.ts';
	import { t } from '#lib/i18n.svelte.ts';
	// Полоса ключевых чисел: одна карточка, ячейки разделены тонкими линиями (как полоса статистики Stanbase)
	import { onMount, untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import type { Latest } from '#lib/data/analytics.ts';
	import { num, period } from '#lib/data/format.ts';
	import { TODAY } from '#lib/data/store.ts';
	import Delta from './Delta.svelte';
	import Sparkline from './Sparkline.svelte';

	let { items }: { items: Latest[] } = $props();

	// сколько плиток в ряду: без пустых клеток — неполный последний ряд растягивается на всю ширину
	const n = $derived(items.length);
	const cd = $derived(n <= 6 ? n : Math.ceil(n / 2)); // компьютер
	const ct = $derived(n <= 4 ? n : n <= 6 ? 3 : 4); // планшет

	// перекат числа у обновлённых сегодня
	const tweens = untrack(() => items.map((l) => new Tween((l.last.published === TODAY ? l.prev.value : l.last.value) ?? 0, { duration: 800, easing: cubicOut })));
	onMount(() => {
		setTimeout(() => items.forEach((l, i) => tweens[i] && (tweens[i].target = l.last.value ?? 0)), 300);
	});
</script>

<div class="strip card rise" style:--cd={cd} style:--ct={ct}>
	{#each items as l, i (l.ind.id)}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="cell" onclick={() => goto(indHref(l.ind.id))}>
			<a class="name" href={indHref(l.ind.id)}>
				{l.ind.name}
				{#if l.last.published === TODAY}<span class="live" title={t('updatedToday')}></span>{/if}
			</a>
			<div class="value">
				{num(tweens[i]?.current ?? l.last.value, l.ind.decimals)}<span class="unit">{l.ind.unit.startsWith('%') ? l.ind.unit : ' ' + l.ind.unit}</span>
			</div>
			<div class="row">
				<Delta {l} />
				<span class="meta">{period(l.last.period, l.ind.freq, 'short')}</span>
			</div>
			<div class="spark"><Sparkline values={l.spark} height={34} kind={l.ind.freq === 'daily' ? 'area' : 'bars'} decimals={l.ind.decimals} /></div>
		</div>
	{/each}
</div>

<style>
	.strip {
		--c: var(--cd);
		display: flex;
		flex-wrap: wrap;
		overflow: hidden;
	}
	.cell {
		flex: 1 1 calc(100% / var(--c) - 1px);
		padding: 16px 18px 12px;
		min-width: 0;
		cursor: pointer;
		border-left: 1px solid var(--border);
		border-top: 1px solid var(--border);
		margin-left: -1px;
		margin-top: -1px;
		transition: background-color var(--dur-fast);
	}
	.cell:hover {
		background: var(--muted);
	}
	.name {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		font-size: 13px;
		line-height: 18px;
		color: var(--ink-3);
	}
	.live {
		display: inline-block;
		vertical-align: middle;
		margin-left: 4px;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--live);
	}
	.value {
		margin-top: 6px;
		font-size: 26px;
		line-height: 32px;
		font-weight: 600;
		letter-spacing: -0.02em;
		white-space: nowrap;
	}
	.unit {
		font-size: 13px;
		font-weight: 400;
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s2);
		margin-top: 6px;
	}
	.spark {
		margin-top: 12px;
	}
	.row .meta {
		white-space: nowrap;
	}
	@media (max-width: 1180px) {
		.strip {
			--c: var(--ct);
		}
	}
	@media (max-width: 700px) {
		.strip {
			--c: 2;
		}
		.cell {
			padding: 12px 12px 10px;
		}
		.value {
			font-size: 21px;
			line-height: 26px;
		}
		.unit {
			font-size: 11px;
		}
		.row .meta {
			display: none;
		}
	}
</style>
