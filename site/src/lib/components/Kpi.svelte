<script lang="ts">
	import { indHref } from '#lib/link.ts';
	// Отдельная карточка-показатель (связанные показатели на странице показателя)
	import type { Latest } from '#lib/data/analytics.ts';
	import { num, period } from '#lib/data/format.ts';
	import Board from './Board.svelte';
	import Delta from './Delta.svelte';
	import Sparkline from './Sparkline.svelte';

	let { l, delay = 0 }: { l: Latest; delay?: number } = $props();
</script>

<Board href={indHref(l.ind.id)} {delay}>
	<div class="name">{l.ind.name}</div>
	<div class="value">
		{num(l.last.value, l.ind.decimals)}<span class="unit">{l.ind.unit.startsWith('%') ? l.ind.unit : ' ' + l.ind.unit}</span>
	</div>
	<div class="row">
		<Delta {l} />
		<span class="meta">{period(l.last.period, l.ind.freq, 'short')}</span>
	</div>
	<div class="spark">
		<Sparkline values={l.spark} kind={l.ind.freq === 'daily' ? 'area' : 'bars'} decimals={l.ind.decimals} />
	</div>
</Board>

<style>
	.name {
		font-size: 13px;
		line-height: 18px;
		color: var(--ink-3);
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
		margin-top: var(--s3);
	}
</style>
