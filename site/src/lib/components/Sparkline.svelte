<script lang="ts">
	// Мини-график: «area» для ежедневных рядов, «bars» для месячных и квартальных.
	// Голубые столбики, последний — насыщенный синий. При наведении — значение.
	import { num } from '#lib/data/format.ts';

	let {
		values,
		height = 40,
		kind = 'area',
		decimals = 1
	}: { values: number[]; height?: number; kind?: 'area' | 'bars'; decimals?: number } = $props();

	const W = 200;
	const uid = 'sp' + Math.random().toString(36).slice(2, 8);
	let hi = $state<number | null>(null);

	const v = $derived.by(() => {
		if (kind === 'bars') return values.slice(-24);
		const step = Math.ceil(values.length / 120);
		return step > 1 ? values.filter((_, i) => i % step === 0 || i === values.length - 1) : values;
	});
	const geo = $derived.by(() => {
		const min = Math.min(...v);
		const max = Math.max(...v);
		const k = max - min || 1;
		const lo = kind === 'bars' && min > 0 ? min - k * 0.6 : min;
		const kk = max - lo || 1;
		const y = (x: number) => height - 3 - ((x - lo) / kk) * (height - 8);
		const pts = v.map((x, i) => [(i / (v.length - 1)) * W, y(x)]);
		const line = 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L');
		return { line, area: `${line}L${W},${height}L0,${height}Z`, pts, y };
	});

	function move(e: PointerEvent) {
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		hi = Math.max(0, Math.min(v.length - 1, Math.round(((e.clientX - r.left) / r.width) * (v.length - 1))));
	}
</script>

<div class="spark" style:height="{height}px" onpointermove={move} onpointerleave={() => (hi = null)} role="presentation">
	<svg viewBox="0 0 {W} {height}" preserveAspectRatio="none" aria-hidden="true">
		{#if kind === 'area'}
			<defs>
				<linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" style="stop-color: var(--mark-2); stop-opacity: 0.28" />
					<stop offset="1" style="stop-color: var(--mark-2); stop-opacity: 0" />
				</linearGradient>
			</defs>
			<path d={geo.area} fill="url(#{uid})" />
			<path class="line" d={geo.line} fill="none" style="stroke: var(--mark)" stroke-width="1.4" vector-effect="non-scaling-stroke" pathLength="1" />
		{:else}
			{#each v as x, i}
				{@const bw = W / v.length}
				<rect
					class="bar"
					class:last={i === v.length - 1}
					class:on={hi === i}
					x={i * bw + bw * 0.2}
					y={geo.y(x)}
					width={bw * 0.6}
					height={height - geo.y(x)}
					rx="1.2"
					style:animation-delay="{i * 15}ms"
				/>
			{/each}
		{/if}
	</svg>
	{#if kind === 'area'}
		{@const p = geo.pts[hi ?? geo.pts.length - 1]}
		<span class="dot" style:left="{(p[0] / W) * 100}%" style:top="{(p[1] / height) * 100}%"></span>
	{/if}
	{#if hi != null}
		<span class="tip mono" style:left="{(hi / Math.max(1, v.length - 1)) * 100}%">{num(v[hi], decimals)}</span>
	{/if}
</div>

<style>
	.spark {
		position: relative;
		width: 100%;
	}
	svg {
		width: 100%;
		height: 100%;
		display: block;
		overflow: visible;
	}
	.line {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw 900ms var(--ease-out) 150ms forwards;
	}
	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}
	.bar {
		fill: var(--mark-3);
		transform-box: fill-box;
		transform-origin: bottom;
		animation: grow 500ms var(--ease-out) both;
		transition: fill var(--dur-fast);
	}
	.bar.last,
	.bar.on {
		fill: var(--mark);
	}
	@keyframes grow {
		from {
			transform: scaleY(0);
		}
	}
	.dot {
		position: absolute;
		width: 6px;
		height: 6px;
		margin: -3px 0 0 -3px;
		border-radius: 50%;
		background: var(--mark);
		box-shadow: 0 0 0 2px var(--card);
		transition:
			left 80ms linear,
			top 80ms linear;
	}
	.tip {
		position: absolute;
		top: -22px;
		transform: translateX(-50%);
		padding: 1px 6px;
		border-radius: 6px;
		line-height: 16px;
		background: var(--ink);
		color: var(--card);
		white-space: nowrap;
		pointer-events: none;
	}
</style>
