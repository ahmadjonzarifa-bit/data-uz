// Цвета графиков по теме и сборщики опций ECharts.
// Интерфейс — чёрно-белый; графики — в оттенках голубого (одна шкала от светлого к глубокому синему).
import { monthTiny, num, period, t } from '../data/format.ts';
import type { Freq } from '../data/catalog.ts';
import type { Point } from '../data/store.ts';

export const FONT = 'Inter Variable, Inter, system-ui, sans-serif';
export const MONO = 'ui-monospace, Cascadia Mono, Menlo, Consolas, monospace';
// Акцент интерфейса — синий; данные — голубая шкала (проверена dataviz-валидатором как порядковая)
export const ACCENT = { light: '#1463F0', dark: '#4C8DFF' };

export interface K {
	dark: boolean;
	ink: string;
	ink2: string;
	ink3: string;
	grid: string;
	axis: string;
	mark: string; // основной цвет данных
	mark2: string; // второй ряд
	mark3: string; // фоновые/второстепенные столбики
	accent: string;
	card: string;
	hl: string; // акцент-подсветка (последний столбик и т.п.)
	hlBorder: string;
	up: string;
	down: string;
	track: string;
	bad: string;
	cats: string[]; // доли: акценты, затем оттенки серого
	heat: [string, string];
	surface: string;
	tipBg: string;
	tipBorder: string;
	upFill: string;
	upBorder: string;
	downFill: string;
}

export function colors(dark: boolean): K {
	return dark
		? {
				dark,
				ink: '#F5F5F5',
				ink2: '#A3A3A3',
				ink3: '#8A8A8A',
				grid: 'rgba(255,255,255,0.06)',
				axis: 'rgba(255,255,255,0.16)',
				mark: '#93C5FD',
				mark2: '#3B82F6',
				mark3: '#2A4F8F',
				accent: ACCENT.dark,
				card: '#141414',
				hl: '#93C5FD',
				hlBorder: '#93C5FD',
				up: '#16213A',
				down: '#93C5FD',
				track: '#1E2A40',
				bad: '#2A4F8F',
				cats: ['#C3DCFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1E40AF'],
				heat: ['#16213A', '#7DB3FB'],
				surface: '#141414',
				tipBg: '#1C1C1C',
				tipBorder: '#333333',
				upFill: '#16213A',
				upBorder: '#60A5FA',
				downFill: '#93C5FD'
			}
		: {
				dark,
				ink: '#171717',
				ink2: '#525252',
				ink3: '#737373',
				grid: 'rgba(0,0,0,0.06)',
				axis: 'rgba(0,0,0,0.16)',
				mark: '#1D4ED8',
				mark2: '#6EA8FA',
				mark3: '#9CC6FC',
				accent: ACCENT.light,
				card: '#FFFFFF',
				hl: '#1D4ED8',
				hlBorder: '#1D4ED8',
				up: '#DCEBFE',
				down: '#1D4ED8',
				track: '#EEF5FF',
				bad: '#9CC6FC',
				cats: ['#172554', '#1E3A8A', '#1D4ED8', '#3B82F6', '#6EA8FA', '#9CC6FC'],
				heat: ['#EEF5FF', '#1E3A8A'],
				surface: '#FFFFFF',
				tipBg: '#FFFFFF',
				tipBorder: '#E5E5E5',
				upFill: '#DCEBFE',
				upBorder: '#3B82F6',
				downFill: '#1D4ED8'
			};
}

/** Для текста поверх цветной заливки */
export const inkOn = (bg: string) => (['#C3DCFE', '#93C5FD', '#60A5FA', '#6EA8FA', '#9CC6FC'].includes(bg) ? '#171717' : '#FFFFFF');

export function tip(k: K) {
	return {
		confine: true,
		transitionDuration: 0.15,
		backgroundColor: k.tipBg,
		borderColor: k.tipBorder,
		borderWidth: 1,
		padding: [8, 12],
		extraCssText: 'box-shadow:0 1px 3px rgba(0,0,0,.08),0 8px 24px -12px rgba(0,0,0,.18);border-radius:10px;',
		textStyle: { fontFamily: FONT, color: k.ink, fontSize: 13 }
	};
}

const lbl = (k: K) => ({ color: k.ink3, fontSize: 10, fontFamily: MONO, hideOverlap: true });

export const base = {
	animationDuration: 800,
	animationEasing: 'cubicOut' as const,
	animationDurationUpdate: 300,
	animationEasingUpdate: 'cubicOut' as const,
	textStyle: { fontFamily: FONT }
};
const blur = { itemStyle: { opacity: 0.3 } };

/** Столбики. Последний столбик подсвечен вторым акцентом; при наведении остальные приглушаются. */
export function barOption(
	k: K,
	o: {
		categories: string[];
		series: { name: string; color?: string; data: (number | null)[]; colors?: string[] }[];
		horizontal?: boolean;
		signed?: boolean;
		decimals?: number;
		unit?: string;
		labels?: boolean;
		highlightLast?: boolean;
		axisMin?: number | 'dataMin';
	}
) {
	const d = o.decimals ?? 1;
	const r = o.horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0];
	const rNeg = o.horizontal ? [4, 0, 0, 4] : [0, 0, 4, 4];
	const valueAxis = {
		type: 'value',
		splitNumber: 3,
		min: o.axisMin,
		axisLabel: { ...lbl(k), formatter: (v: number) => num(v, Math.abs(v) >= 100 ? 0 : d > 1 ? 1 : d) },
		splitLine: { lineStyle: { color: k.grid } }
	};
	const catAxis = {
		type: 'category',
		data: o.categories,
		axisTick: { show: false },
		axisLine: { lineStyle: { color: k.axis } },
		axisLabel: { ...lbl(k), interval: o.horizontal ? 0 : 'auto', color: o.horizontal ? k.ink2 : k.ink3, fontSize: o.horizontal ? 13 : 10, fontFamily: o.horizontal ? FONT : MONO }
	};
	return {
		...base,
		grid: { left: 4, right: o.labels ? 44 : 8, top: 12, bottom: 4, containLabel: true },
		tooltip: {
			...tip(k),
			trigger: 'axis',
			axisPointer: { type: 'shadow', shadowStyle: { color: k.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' } },
			valueFormatter: (v: number) => (v == null ? t('noData') : num(v, d) + (o.unit ? ' ' + o.unit : ''))
		},
		xAxis: o.horizontal ? valueAxis : catAxis,
		yAxis: o.horizontal ? { ...catAxis, inverse: true } : valueAxis,
		series: o.series.map((s, si) => ({
			type: 'bar',
			name: s.name,
			barMaxWidth: o.horizontal ? 14 : 20,
			barGap: '18%',
			emphasis: { focus: 'self' },
			blur,
			itemStyle: { color: s.color ?? (o.highlightLast ? k.mark3 : si === 0 ? k.mark : k.mark2), borderRadius: r },
			label: o.labels ? { show: true, position: 'right', color: k.ink2, fontFamily: MONO, fontSize: 11, formatter: (p: any) => num(p.value, d) } : undefined,
			data: s.data.map((v, i) => {
				const last = o.highlightLast && si === 0 && i === s.data.length - 1;
				if (s.colors) return { value: v, itemStyle: { color: s.colors[i], borderRadius: v != null && v < 0 ? rNeg : r } };
				if (last) return { value: v, itemStyle: { color: k.mark, borderRadius: r } };
				if (o.signed && v != null && v < 0) return { value: v, itemStyle: { color: o.highlightLast ? k.mark3 : k.mark2, borderRadius: rNeg } };
				return v;
			})
		}))
	};
}

/** Столбики инфляции + ступенчатая линия ставки ЦБ: видно реальную ставку как зазор */
export function comboOption(k: K, o: { categories: string[]; bars: (number | null)[]; step: (number | null)[]; barName: string; stepName: string }) {
	return {
		...base,
		grid: { left: 4, right: 8, top: 16, bottom: 4, containLabel: true },
		tooltip: { ...tip(k), trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: k.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' } }, valueFormatter: (v: number) => num(v, 1) + '%' },
		xAxis: { type: 'category', data: o.categories, axisTick: { show: false }, axisLine: { lineStyle: { color: k.axis } }, axisLabel: lbl(k) },
		yAxis: { type: 'value', min: 0, splitNumber: 3, axisLabel: { ...lbl(k), formatter: (v: number) => num(v, 0) }, splitLine: { lineStyle: { color: k.grid } } },
		series: [
			{
				type: 'bar',
				name: o.barName,
				data: o.bars,
				barMaxWidth: 12,
				emphasis: { focus: 'self' },
				blur,
				itemStyle: { color: k.mark3, borderRadius: [3, 3, 0, 0] }
			},
			{
				type: 'line',
				name: o.stepName,
				data: o.step,
				step: 'end',
				symbol: 'none',
				lineStyle: { color: k.mark, width: 2 },
				itemStyle: { color: k.mark },
				emphasis: { disabled: true },
				z: 3
			}
		]
	};
}

/** Недельные/месячные свечи из ежедневных официальных значений */
export function toCandles(points: Point[], by: 'week' | 'month', from?: string | null) {
	const groups = new Map<string, number[]>();
	const label = new Map<string, string>();
	for (const p of points) {
		if (p.value == null || (from && p.period < from)) continue;
		const d = new Date(p.period + 'T00:00:00Z');
		let key: string;
		if (by === 'month') key = p.period.slice(0, 7);
		else {
			const monday = new Date(d);
			monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
			key = monday.toISOString().slice(0, 10);
		}
		if (!groups.has(key)) {
			groups.set(key, []);
			label.set(key, key);
		}
		groups.get(key)!.push(p.value);
	}
	const keys = [...groups.keys()];
	return {
		keys,
		ohlc: keys.map((key) => {
			const v = groups.get(key)!;
			return [v[0], v[v.length - 1], Math.min(...v), Math.max(...v)]; // open, close, low, high
		})
	};
}

export function candleOption(k: K, o: { keys: string[]; ohlc: number[][]; by: 'week' | 'month'; decimals?: number; unit?: string }) {
	const d = o.decimals ?? 2;
	const fmtKey = (key: string) => (o.by === 'month' ? period(key, 'monthly', 'short') : period(key, 'daily', 'short').slice(0, 5));
	return {
		...base,
		animationDuration: 600,
		grid: { left: 4, right: 64, top: 12, bottom: 4, containLabel: true },
		tooltip: {
			...tip(k),
			trigger: 'axis',
			axisPointer: { type: 'cross', lineStyle: { color: k.ink3, width: 1 }, crossStyle: { color: k.ink3 }, label: { backgroundColor: k.ink, color: k.surface, fontFamily: MONO, fontSize: 11, borderRadius: 6 } },
			formatter: (ps: any[]) => {
				const p = ps[0];
				if (!p) return '';
				const v = p.data.length === 5 ? p.data.slice(1) : p.data; // [open, close, low, high]
				const [o2, c, l, h] = v;
				const head = o.by === 'month' ? period(p.name, 'monthly') : t('tip.weekFrom', { date: period(p.name, 'daily') });
				return `<b>${head}</b><br>${t('tip.open')} ${num(o2, d)} · ${t('tip.close')} <b>${num(c, d)}</b><br>${t('tip.low')} ${num(l, d)} · ${t('tip.high')} ${num(h, d)}`;
			}
		},
		xAxis: {
			type: 'category',
			data: o.keys,
			boundaryGap: true,
			axisTick: { show: false },
			axisLine: { lineStyle: { color: k.axis } },
			axisLabel: { ...lbl(k), formatter: fmtKey }
		},
		yAxis: {
			type: 'value',
			scale: true,
			position: 'right',
			splitNumber: 4,
			axisLabel: { ...lbl(k), formatter: (v: number) => num(v, Math.abs(v) >= 100 ? 0 : d) },
			splitLine: { lineStyle: { color: k.grid } }
		},
		series: [
			{
				type: 'candlestick',
				data: o.ohlc,
				barMaxWidth: 12,
				itemStyle: { color: k.upFill, color0: k.downFill, borderColor: k.upBorder, borderColor0: k.downFill, borderWidth: 1 },
				emphasis: { itemStyle: { borderWidth: 2 } },
				markLine: {
					silent: true,
					symbol: 'none',
					animation: false,
					data: [{ yAxis: o.ohlc.at(-1)?.[1] }],
					lineStyle: { color: k.accent, type: [3, 3], width: 1 },
					label: {
						position: 'end',
						formatter: (p: any) => num(p.value, d),
						backgroundColor: k.accent,
						color: '#FFFFFF',
						padding: [3, 6],
						borderRadius: 6,
						fontFamily: MONO,
						fontSize: 11
					}
				}
			}
		]
	};
}

/** Тепловая карта «год × месяц» */
export function heatmapOption(k: K, o: { years: string[]; values: [number, number, number | null][]; decimals?: number; unit?: string }) {
	const months = Array.from({ length: 12 }, (_, i) => monthTiny(i));
	const vals = o.values.map((v) => v[2]).filter((v): v is number => v != null);
	return {
		...base,
		grid: { left: 4, right: 4, top: 4, bottom: 28, containLabel: true },
		tooltip: {
			...tip(k),
			formatter: (p: any) => `<b>${months[p.value[0]]} ${o.years[p.value[1]]}</b><br>${num(p.value[2], o.decimals ?? 1)}${o.unit ?? ''}`
		},
		xAxis: { type: 'category', data: months, splitArea: { show: false }, axisTick: { show: false }, axisLine: { show: false }, axisLabel: lbl(k) },
		yAxis: { type: 'category', data: o.years, axisTick: { show: false }, axisLine: { show: false }, axisLabel: { ...lbl(k), color: k.ink2 } },
		visualMap: {
			min: Math.floor(Math.min(...vals)),
			max: Math.ceil(Math.max(...vals)),
			calculable: false,
			orient: 'horizontal',
			left: 'center',
			bottom: 0,
			itemWidth: 10,
			itemHeight: 120,
			text: [num(Math.ceil(Math.max(...vals)), 0) + (o.unit ?? ''), num(Math.floor(Math.min(...vals)), 0) + (o.unit ?? '')],
			textStyle: { color: k.ink3, fontFamily: MONO, fontSize: 10 },
			inRange: { color: k.heat }
		},
		series: [
			{
				type: 'heatmap',
				// цвет цифры в клетке — по яркости клетки: на насыщенных — белый
				data: o.values.map((v) => {
					const t = v[2] == null ? 0 : (v[2] - Math.min(...vals)) / (Math.max(...vals) - Math.min(...vals) || 1);
					const onDeep = k.dark ? t > 0.55 : t > 0.5;
					return { value: v, label: { color: onDeep ? (k.dark ? '#0A0A0A' : '#FFFFFF') : k.ink } };
				}),
				itemStyle: { borderColor: k.surface, borderWidth: 2, borderRadius: 5 },
				emphasis: { itemStyle: { borderColor: k.ink, borderWidth: 2 } },
				label: {
					show: true,
					fontFamily: MONO,
					fontSize: 10,
					formatter: (p: any) => (p.value[2] == null ? '' : num(p.value[2], 0))
				}
			}
		]
	};
}

/** Кольцо долей целого */
export function donutOption(k: K, o: { items: { name: string; value: number }[]; decimals?: number; unit?: string }) {
	const total = o.items.reduce((s, i) => s + i.value, 0);
	const d = o.decimals ?? 1;
	return {
		...base,
		tooltip: { ...tip(k), trigger: 'item', formatter: (p: any) => `<b>${p.name}</b><br>${num(p.value, d)}${o.unit ? ' ' + o.unit : ''} · ${num((p.value / total) * 100, 0)}%` },
		series: [
			{
				type: 'pie',
				radius: ['56%', '82%'],
				padAngle: 1.5,
				itemStyle: { borderRadius: 4 },
				label: { show: false },
				emphasis: { scale: true, scaleSize: 6 },
				data: o.items.map((it, i) => ({ ...it, itemStyle: { color: k.cats[i % k.cats.length] } }))
			}
		]
	};
}

/** Плитки долей (treemap): площадь = доля, подпись внутри */
export function treemapOption(k: K, o: { items: { name: string; value: number }[]; unit?: string }) {
	const total = o.items.reduce((s, i) => s + i.value, 0);
	return {
		...base,
		tooltip: { ...tip(k), formatter: (p: any) => `<b>${p.name}</b><br>${num(p.value, 1)} ${o.unit ?? ''} · ${num((p.value / total) * 100, 0)}%` },
		series: [
			{
				type: 'treemap',
				roam: false,
				nodeClick: false,
				breadcrumb: { show: false },
				width: '100%',
				height: '100%',
				top: 0,
				left: 0,
				itemStyle: { borderColor: 'transparent', borderWidth: 2, gapWidth: 3, borderRadius: 8 },
				emphasis: { itemStyle: { borderColor: k.ink, borderWidth: 2 } },
				label: { fontFamily: FONT, fontSize: 13, overflow: 'truncate', lineHeight: 16 },
				data: o.items.map((it, i) => {
					const c = k.cats[i % k.cats.length];
					return {
						...it,
						itemStyle: { color: c },
						label: { color: inkOn(c), formatter: `{b}\n${num((it.value / total) * 100, 0)}%` }
					};
				})
			}
		]
	};
}

/** Шкала-кольцо индекса 0–100 с отметками зон */
export function ringOption(k: K, value: number, ticks: number[]) {
	return {
		...base,
		series: [
			{
				type: 'pie',
				radius: ['78%', '90%'],
				startAngle: 90,
				silent: true,
				label: { show: false },
				itemStyle: { borderRadius: 8 },
				data: [
					{ value, itemStyle: { color: k.accent } },
					{ value: 100 - value, itemStyle: { color: k.track } }
				]
			},
			{
				type: 'pie',
				radius: ['70%', '72%'],
				startAngle: 90,
				silent: true,
				label: { show: false },
				data: ticks
					.flatMap((t, i, a) => [
						{ value: t - (i ? a[i - 1] + 0.6 : 0) - 0.6, itemStyle: { color: 'transparent' } },
						{ value: 1.2, itemStyle: { color: k.ink3 } }
					])
					.concat([{ value: 100 - ticks[ticks.length - 1] - 0.6, itemStyle: { color: 'transparent' } }])
			}
		]
	};
}

export type { Freq };
