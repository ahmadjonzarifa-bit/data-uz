<script lang="ts" module>
	import type { Freq } from '#lib/data/catalog.ts';
	import type { Point } from '#lib/data/store.ts';

	export interface ChartSeries {
		name: string;
		color?: string; // по умолчанию — основной цвет темы
		points: Point[];
		width?: number;
	}
	export type Range = '1m' | '1y' | '3y' | '5y' | 'all';

	/** период → дата на оси времени */
	export function toDate(p: string, freq: Freq): string {
		if (freq === 'daily') return p;
		if (freq === 'annual') return p + '-07-01';
		if (freq === 'quarterly') {
			const [y, q] = p.split('-Q');
			return `${y}-${String(+q * 3 - 1).padStart(2, '0')}-15`;
		}
		return p + '-15';
	}
</script>

<script lang="ts">
	import { t } from '#lib/i18n.svelte.ts';
	import { EVENTS } from '#lib/data/catalog.ts';
	import { num, period } from '#lib/data/format.ts';
	import { base, FONT, tip, type K } from '#lib/charts/theme.ts';
	import Chart from './Chart.svelte';

	let {
		series,
		freq,
		decimals = 1,
		unit = '',
		range = '3y',
		height = 280,
		events = true,
		zones = [],
		endLabels = false,
		area = false,
		axes = true,
		id = '',
		title = '',
		source = '',
		label = ''
	}: {
		series: ChartSeries[];
		freq: Freq;
		decimals?: number;
		unit?: string;
		range?: Range;
		height?: number;
		events?: boolean;
		zones?: { from: number; to: number; color: string }[];
		endLabels?: boolean;
		area?: boolean;
		axes?: boolean;
		id?: string;
		title?: string;
		source?: string;
		label?: string;
	} = $props();

	const STATUS: Record<string, () => string> = { preliminary: () => t('st.preliminary'), revised: () => t('st.revised'), final: () => '' };

	function cutoff(): string | null {
		if (range === 'all') return null;
		const last = series[0]?.points.at(-1);
		if (!last) return null;
		const d = new Date(toDate(last.period, freq) + 'T00:00:00Z');
		if (range === '1m') d.setUTCMonth(d.getUTCMonth() - 1);
		else d.setUTCFullYear(d.getUTCFullYear() - { '1y': 1, '3y': 3, '5y': 5 }[range]);
		return d.toISOString().slice(0, 10);
	}

	const rgba = (h: string, a: number) =>
		`rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

	const make = (k: K) => {
		const from = cutoff();
		const single = series.length === 1;
		return {
			...base,
			grid: axes
				? { left: 4, right: endLabels ? 96 : single ? 64 : 12, top: 16, bottom: 4, containLabel: true }
				: { left: 0, right: 0, top: 4, bottom: 0 },
			xAxis: {
				type: 'time',
				show: axes,
				min: from ?? 'dataMin',
				max: 'dataMax',
				axisLine: { lineStyle: { color: k.axis } },
				axisTick: { show: false },
				splitLine: { show: false },
				axisLabel: { color: k.ink3, fontSize: 12, fontFamily: FONT, hideOverlap: true }
			},
			yAxis: {
				type: 'value',
				show: axes,
				scale: true,
				splitNumber: 4,
				axisLine: { show: false },
				axisTick: { show: false },
				splitLine: { lineStyle: { color: k.grid } },
				axisLabel: { color: k.ink3, fontSize: 12, fontFamily: FONT, formatter: (v: number) => num(v, Math.abs(v) >= 100 ? 0 : decimals) }
			},
			tooltip: {
				...tip(k),
				trigger: 'axis',
				axisPointer: { type: 'line', lineStyle: { color: k.ink3, width: 1 }, animation: true },
				formatter: (ps: any[]) => {
					const d = ps[0]?.data;
					if (!d) return '';
					const head = `<div style="font-weight:700;margin-bottom:4px">${period(d.period, freq)}</div>`;
					const rows = ps
						.map((p) => {
							const v = p.data.value[1];
							const st = STATUS[p.data.status]?.() ? ` <i style="color:${k.ink3}">${STATUS[p.data.status]()}</i>` : '';
							const val = v == null ? `<i style="color:${k.ink3}">${t('noData')}</i>` : `${num(v, decimals)}${unit ? '&nbsp;' + unit : ''}`;
							const name = single
								? ''
								: `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};margin-right:6px"></span>${p.seriesName} `;
							return `<div style="color:${k.ink2}">${name}<b style="color:${k.ink}">${val}</b>${st}</div>`;
						})
						.join('');
					return head + rows;
				}
			},
			series: series.map((s, si) => ({
				type: 'line',
				name: s.name,
				symbol: 'none',
				showAllSymbol: true,
				connectNulls: false,
				sampling: freq === 'daily' && (range === 'all' || range === '5y') ? 'lttb' : undefined,
				z: s.width && s.width > 2 ? 3 : 2,
				lineStyle: { width: s.width ?? 2, color: s.color ?? k.accent },
				itemStyle: { color: s.color ?? k.accent },
				emphasis: { disabled: true },
				labelLayout: endLabels ? { moveOverlap: 'shiftY' } : undefined,
				areaStyle:
					area && single
						? {
								color: {
									type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
									colorStops: [
										{ offset: 0, color: rgba(s.color ?? k.accent, 0.18) },
										{ offset: 1, color: rgba(s.color ?? k.accent, 0) }
									]
								}
							}
						: undefined,
				data: s.points
					.filter((p) => !from || toDate(p.period, freq) >= from)
					.map((p) => ({
						value: [toDate(p.period, freq), p.value],
						period: p.period,
						status: p.status,
						...(p.status === 'preliminary' ? { symbol: 'emptyCircle', symbolSize: 7 } : {})
					})),
				endLabel: {
					show: axes && (endLabels || single),
					color: k.ink2,
					fontFamily: FONT,
					fontSize: 13,
					distance: 8,
					formatter: (p: any) => (endLabels ? s.name : num(p.value[1], decimals))
				},
				markLine:
					si === 0 && events && axes
						? {
								silent: true,
								symbol: 'none',
								animation: false,
								lineStyle: { color: k.ink3, type: [3, 3], width: 1 },
								label: { position: 'insideEndTop', color: k.ink3, fontStyle: 'italic', fontSize: 12, fontFamily: FONT },
								data: EVENTS.filter((e) => !from || e.date >= from).map((e) => ({ xAxis: e.date, label: { formatter: e.label } }))
							}
						: undefined,
				markArea:
					si === 0 && zones.length
						? { silent: true, animation: false, data: zones.map((z) => [{ yAxis: z.from, itemStyle: { color: z.color } }, { yAxis: z.to }]) }
						: undefined
			}))
		};
	};
</script>

<Chart {make} {height} {id} {title} {source} label={label || title} />
