// Нефть и газ: годовые отчёты АО по НСБУ с портала openinfo.uz (сборщик openinfoOilGas).
// Здесь — только расчёты поверх отчётов: рентабельность, ROE, рост; сами цифры — как в отчёте.
import { structure, bankSlug, type Point } from './store.ts';
import { i18n } from '../i18n.svelte.ts';

export type Opinion = 'unmodified' | 'qualified' | 'adverse' | 'disclaimer' | null;
export interface OgAudit {
	firm: string | null;
	opinion: Opinion;
	raw: string | null;
	date: string | null;
	auditor: string | null;
	file: string | null;
}
export interface OgReport {
	rid: string;
	pub: string;
	year: number;
	empty: boolean;
	dropped: boolean;
	revenue?: number | null;
	op_profit?: number | null;
	net_profit?: number | null;
	assets?: number | null;
	assets0?: number | null;
	equity?: number | null;
	equity0?: number | null;
	liabilities?: number | null;
	debt?: number | null;
	audit: OgAudit | null;
}
export interface OgCompany {
	id: number;
	ru: string;
	uz: string;
	inn: number | null;
	ticker: string | null;
	quarters: number;
	ifrs: { pub: string; url: string }[];
	years: Record<string, string>;
	reports: OgReport[];
}
interface OgFile {
	id: 'oilgas';
	unit: string;
	source: { name: string; url: string };
	retrieved_at: string;
	companies: OgCompany[];
}
export const OILGAS = (structure('oilgas') as unknown as OgFile | null) ?? null;
export const ogSlug = (c: OgCompany) => bankSlug(c.ru);
export const UNG_ID = 735;
/** название на языке сайта: по-русски — кириллицей, в EN и UZ — латиницей, как на портале */
export const ogName = (c: OgCompany) => (i18n.lang === 'ru' ? c.ru : c.uz || c.ru);

/** строка года: показатели отчёта + расчётные */
export interface OgYear extends OgReport {
	margin: number | null; // чистая прибыль / выручка, %
	roe: number | null; // чистая прибыль / средний капитал, %
	yoy: number | null; // рост выручки к прошлому году, %
}
export function companyYears(c: OgCompany): OgYear[] {
	const byRid = new Map(c.reports.map((r) => [r.rid, r]));
	const rows = Object.entries(c.years)
		.map(([y, rid]) => ({ ...byRid.get(rid)!, year: +y }))
		.filter((r) => r.rid)
		.sort((a, b) => a.year - b.year);
	return rows.map((r, i) => {
		const prev = rows[i - 1]?.year === r.year - 1 ? rows[i - 1] : null;
		const e0 = r.equity0 ?? prev?.equity ?? null;
		const avgE = r.equity != null && e0 != null && r.equity > 0 && e0 > 0 ? (r.equity + e0) / 2 : null;
		const np = r.net_profit ?? null;
		return {
			...r,
			margin: !r.empty && np != null && r.revenue ? (np / r.revenue) * 100 : null,
			roe: !r.empty && np != null && avgE ? (np / avgE) * 100 : null,
			yoy: !r.empty && r.revenue && prev?.revenue && !prev.empty ? (r.revenue / prev.revenue - 1) * 100 : null
		};
	});
}
export const yearRow = (c: OgCompany, y: number) => companyYears(c).find((r) => r.year === y) ?? null;
export const lastYear = (c: OgCompany) => Math.max(...Object.keys(c.years).map(Number));

/** годы, по которым есть отчёты; основной год — последний, где отчитались почти все (≥ 90% от лучшего за 3 года) */
export function ogYears(): { all: number[]; main: number } {
	const cs = OILGAS?.companies ?? [];
	const count = new Map<number, number>();
	for (const c of cs) for (const y of Object.keys(c.years)) count.set(+y, (count.get(+y) ?? 0) + 1);
	const all = [...count.keys()].sort((a, b) => a - b);
	const recent = all.slice(-3);
	const best = Math.max(...recent.map((y) => count.get(y) ?? 0));
	const main = [...recent].reverse().find((y) => (count.get(y) ?? 0) >= best * 0.9) ?? all.at(-1) ?? new Date().getFullYear() - 1;
	return { all, main };
}
export const reportHref = (rid: string) => `https://openinfo.uz/ru/reports/jsc/annual/${rid}`;
export const orgHref = (id: number) => `https://openinfo.uz/ru/organizations/${id}`;

/** точка годового ряда для графиков; дата публикации — дата раскрытия отчёта */
export const ogPoint = (y: OgYear, v: number): Point => ({ period: String(y.year), value: v, status: 'final', published: y.pub });
