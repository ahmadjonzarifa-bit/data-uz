<script lang="ts">
	import { indHref } from '#lib/link.ts';
	// «Что тянет вверх, что вниз»: вклады в изменение индекса от нулевой линии
	import { BY_ID } from '#lib/data/catalog.ts';
	import { signed } from '#lib/data/format.ts';

	let { items }: { items: { id: string; value: number }[] } = $props();
	const max = $derived(Math.max(...items.map((i) => Math.abs(i.value))) || 1);
</script>

<ul class="contrib">
	{#each items as it (it.id)}
		<li>
			<a class="name" href={indHref(it.id)}>{BY_ID[it.id].name}</a>
			<span class="axis">
				<span
					class="bar"
					class:neg={it.value < 0}
					style:width="{(Math.abs(it.value) / max) * 50}%"
					style:left={it.value < 0 ? `${50 - (Math.abs(it.value) / max) * 50}%` : '50%'}
				></span>
			</span>
			<span class="v">{signed(it.value, 1)}</span>
		</li>
	{/each}
</ul>

<style>
	.contrib {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 3px;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 90px 36px;
		align-items: center;
		gap: var(--s2);
		font-size: 13px;
		line-height: 18px;
	}
	.name {
		color: var(--ink-2);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.axis {
		position: relative;
		height: 10px;
		background: linear-gradient(var(--ink-3), var(--ink-3)) 50% 0 / 1px 100% no-repeat;
	}
	.bar {
		position: absolute;
		top: 0;
		height: 100%;
		border-radius: 3px;
		background: var(--mark);
		transform-origin: left;
		animation: grow 700ms var(--ease-spring) both;
	}
	.bar.neg {
		background: var(--mark-3);
		transform-origin: right;
	}
	@keyframes grow {
		from {
			transform: scaleX(0);
		}
	}
	li {
		transition: opacity var(--dur-fast);
	}
	.contrib:hover li:not(:hover) {
		opacity: 0.4;
	}
	.v {
		text-align: right;
	}
</style>
