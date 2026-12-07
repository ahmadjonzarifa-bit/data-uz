// Расчёты поверх рядов: изменение, значимость, экстремумы, г/г. PLAN.md II.7.
// Тексты (changeText, подписи значимости) — геттеры, поэтому сами меняются при переключении языка.
import { BY_ID, type Indicator } from './catalog.ts';
import { series, type Point } from './store.ts';
import { change, monthYear, period, t } from './format.ts';

export type Significance = 'normal' | 'notable' | 'unusual';

export interface Latest {
	ind: Indicator;
	last: Point;
	prev: Point;
	delta: number; // в единицах changeUnit
	z: number;
	sig: Significance;
	readonly sigText: string;
	tone: 'good' | 'bad' | 'neutral';
	readonly changeText: string;
	spark: number[]; // последние 3 года
}

const valid = (pts: Point[]) => pts.filter((p) => p.value != null) as (Point & { value: number })[];

function diff(a: number, b: number, unit: Indicator['changeUnit']) {
	return unit === 'pct' ? (a / b - 1) * 100 : a - b;
}

export function periodsPerYear(ind: Indicator) {
	return ind.freq === 'daily' ? 250 : ind.freq === 'monthly' ? 12 : ind.freq === 'quarterly' ? 4 : 1;
}

export function latest(id: string): Latest {
	const ind = BY_ID[id];
	const pts = valid(series(id)!);
	const last = pts[pts.length - 1];
	const prev = pts[pts.length - 2];
	const delta = diff(last.value, prev.value, ind.changeUnit);

	// z-оценка: изменение против стандартного отклонения изменений за 3 года
	const n = periodsPerYear(ind) * 3;
	const window = pts.slice(-n - 1);
	const ch = window.slice(1).map((p, i) => diff(p.value, window[i].value, ind.changeUnit));
	const mean = ch.reduce((s, x) => s + x, 0) / ch.length;
	const sd = Math.sqrt(ch.reduce((s, x) => s + (x - mean) ** 2, 0) / (ch.length - 1)) || 1;
	const z = (delta - mean) / sd;
	const az = Math.abs(z);
	const sig: Significance = az >= 2 ? 'unusual' : az >= 1 ? 'notable' : 'normal';

	let tone: Latest['tone'] = 'neutral';
	if (delta !== 0 && ind.direction !== 'neutral') {
		tone = (ind.direction === 'higher_better') === delta > 0 ? 'good' : 'bad';
	}

	return {
		ind,
		last,
		prev,
		delta,
		z,
		sig,
		get sigText() {
			return t(`sig.${sig}`);
		},
		tone,
		get changeText() {
			return change(delta, ind.changeUnit, ind);
		},
		spark: pts.slice(-n).map((p) => p.value)
	};
}

/** «минимум с марта 2024» — если последнее значение экстремально с какой-то даты */
export function extremeSince(id: string): string | null {
	const ind = BY_ID[id];
	const pts = valid(series(id)!);
	const last = pts[pts.length - 1].value;
	const isMin = last < pts[pts.length - 2].value;
	for (let i = pts.length - 2; i >= 0; i--) {
		const v = pts[i].value;
		if (isMin ? v <= last : v >= last) {
			if (pts.length - 2 - i < periodsPerYear(ind) / 2) return null; // слишком близко — не новость
			const p = pts[i].period;
			const when = ind.freq === 'quarterly' ? period(p, 'quarterly') : monthYear(p);
			return t(isMin ? 'minSince' : 'maxSince', { when });
		}
	}
	return t(isMin ? 'minAll' : 'maxAll');
}

/** Годовое изменение: для уровней — %, для процентов — п.п. */
export function yoy(id: string): string | null {
	const ind = BY_ID[id];
	const pts = valid(series(id)!);
	const k = periodsPerYear(ind);
	if (pts.length <= k) return null;
	return change(diff(pts[pts.length - 1].value, pts[pts.length - 1 - k].value, ind.changeUnit), ind.changeUnit, ind) + ' ' + t('perYear');
}

/** Ряд г/г для показателей-уровней */
export function yoySeries(pts: Point[], ind: Indicator): Point[] {
	const k = periodsPerYear(ind);
	return pts.slice(k).map((p, i) => ({
		...p,
		value: p.value != null && pts[i].value ? +((p.value / pts[i].value! - 1) * 100).toFixed(1) : null,
		vintages: undefined
	}));
}
