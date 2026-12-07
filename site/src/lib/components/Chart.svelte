<script lang="ts">
	// Обёртка ECharts. Опция строится функцией от цветов темы; внутри инверсной доски цвета инвертируются.
	import { getContext, onMount } from 'svelte';
	import type { EChartsType } from 'echarts/core';
	import { register } from '#lib/charts/registry.ts';
	import { colors, type K } from '#lib/charts/theme.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	let {
		make,
		height = 220,
		id = '',
		title = '',
		source = '',
		label = ''
	}: { make: (k: K) => Record<string, unknown>; height?: number; id?: string; title?: string; source?: string; label?: string } = $props();

	const inverse = getContext<boolean>('inverse') ?? false;
	const k = $derived(colors((ui.theme === 'dark') !== inverse));

	let el: HTMLDivElement;
	let chart = $state<EChartsType | null>(null);
	let last = { dark: null as boolean | null, lang: '' };
	let echartsMod: typeof import('#lib/charts/echarts.ts').echarts | null = null;
	let off = () => {};

	// ECharts держит локаль (названия месяцев на осях времени) с момента создания — при смене языка пересоздаём
	function create() {
		if (!echartsMod) return;
		off();
		chart?.dispose();
		const c = echartsMod.init(el, null, { renderer: 'svg', locale: i18n.lang === 'ru' ? 'RU' : 'EN' });
		if (id) off = register(id, c, title, source);
		chart = c;
	}

	onMount(() => {
		let ro: ResizeObserver | undefined;
		let alive = true;
		import('#lib/charts/echarts.ts').then(({ echarts }) => {
			if (!alive) return;
			echartsMod = echarts;
			create();
			ro = new ResizeObserver(() => chart?.resize());
			ro.observe(el);
		});
		return () => {
			alive = false;
			off();
			ro?.disconnect();
			chart?.dispose();
		};
	});

	$effect(() => {
		const lang = i18n.lang;
		if (last.lang && lang !== last.lang && echartsMod) {
			last.lang = lang;
			create();
		}
	});

	$effect(() => {
		if (!chart) return;
		const o = make(k);
		// при смене темы или языка — полная перерисовка, при смене данных — плавное обновление
		const full = (last.dark !== null && last.dark !== k.dark) || last.lang !== i18n.lang;
		last = { dark: k.dark, lang: i18n.lang };
		chart.setOption(o, full ? { notMerge: true } : { replaceMerge: ['series'] });
	});
</script>

<div bind:this={el} class="chart" style:height="{height}px" role="img" aria-label={label || title}></div>

<style>
	.chart {
		width: 100%;
	}
</style>
