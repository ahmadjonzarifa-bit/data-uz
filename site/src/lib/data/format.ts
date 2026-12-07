// Форматирование чисел, периодов и дат на текущем языке (ru / en / uz).
import type { ChangeUnit, Freq, Indicator } from './catalog.ts';
import { i18n, t } from '../i18n.svelte.ts';

const M = {
	ru: {
		long: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
		gen: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
		short: ['янв.', 'февр.', 'март', 'апр.', 'май', 'июнь', 'июль', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'],
		tiny: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
		dat: ['январю', 'февралю', 'марту', 'апрелю', 'маю', 'июню', 'июлю', 'августу', 'сентябрю', 'октябрю', 'ноябрю', 'декабрю']
	},
	en: {
		long: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
		gen: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
		short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
		tiny: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
		dat: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
	},
	uz: {
		long: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
		gen: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
		short: ['yan.', 'fev.', 'mar.', 'apr.', 'may', 'iyun', 'iyul', 'avg.', 'sen.', 'okt.', 'noy.', 'dek.'],
		tiny: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
		dat: ['yanvarga', 'fevralga', 'martga', 'aprelga', 'mayga', 'iyunga', 'iyulga', 'avgustga', 'sentabrga', 'oktabrga', 'noyabrga', 'dekabrga']
	}
};
const QUARTERS = ['I', 'II', 'III', 'IV'];
const WEEKDAYS = {
	ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
	en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
	uz: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba']
};

const MINUS = '−';
const NBSP = ' ';
const months = () => M[i18n.lang];

/** Короткое название месяца по номеру 0–11 */
export const monthTiny = (m: number) => months().tiny[m];

/** 12 084,47 (ru, uz) · 12,084.47 (en); настоящий минус */
export function num(v: number | null | undefined, decimals = 1): string {
	if (v == null || Number.isNaN(v)) return '—';
	const locale = i18n.lang === 'en' ? 'en-US' : 'ru-RU';
	return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
		.format(v)
		.replace(/ /g, NBSP)
		.replace('-', MINUS);
}

export function signed(v: number, decimals = 1): string {
	if (v === 0) return num(0, decimals);
	return (v > 0 ? '+' : '') + num(v, decimals);
}

export function withUnit(v: number | null, ind: Indicator): string {
	const n = num(v, ind.decimals);
	const u = ind.unit.replace(/ /g, NBSP);
	return u.startsWith('%') ? n + u : n + NBSP + u;
}

/** Единица процентного пункта */
export const pp = () => ({ ru: 'п.п.', en: 'pp', uz: 'f.p.' })[i18n.lang];

export function change(delta: number, unit: ChangeUnit, ind: Indicator): string {
	if (unit === 'pct') return signed(delta, 2) + '%';
	if (unit === 'pp') return signed(delta, 1) + NBSP + pp();
	return signed(delta, ind.decimals) + NBSP + ind.unit.replace(/ /g, NBSP);
}

/** Период для подписи: «ноябрь 2026» / «November 2026» / «2026-yil noyabr»; квартал; день */
export function period(p: string, freq: Freq, style: 'long' | 'short' = 'long'): string {
	const L = i18n.lang;
	if (freq === 'annual') return L === 'uz' ? `${p}-yil` : p;
	if (freq === 'daily') {
		const [y, m, d] = p.split('-');
		if (style === 'short') return L === 'en' ? `${+d} ${months().short[+m - 1]} ${y}` : `${d}.${m}.${y}`;
		if (L === 'en') return `${+d} ${months().gen[+m - 1]} ${y}`;
		if (L === 'uz') return `${y}-yil ${+d}-${months().gen[+m - 1]}`;
		return `${+d} ${months().gen[+m - 1]} ${y}`;
	}
	if (freq === 'quarterly') {
		const [y, q] = p.split('-Q');
		if (L === 'en') return `Q${q} ${y}`;
		if (L === 'uz') return `${y}, ${QUARTERS[+q - 1]}${NBSP}chorak`;
		return `${QUARTERS[+q - 1]}${NBSP}кв. ${y}`;
	}
	const [y, m] = p.split('-');
	const name = (style === 'long' ? months().long : months().short)[+m - 1];
	if (L === 'uz') return style === 'long' ? `${y}-yil ${name}` : `${name} ${y}`;
	return `${name} ${y}`;
}

/** «к октябрю» / «vs Oct» / «oktabrga nisbatan» */
export function periodTo(p: string, freq: Freq): string {
	const L = i18n.lang;
	if (freq === 'daily') return { ru: 'к пред. дню', en: 'vs prev. day', uz: 'oldingi kunga nisbatan' }[L];
	if (freq === 'annual') return { ru: `к ${p}`, en: `vs ${p}`, uz: `${p}-yilga nisbatan` }[L];
	if (freq === 'quarterly') {
		const q = +p.split('-Q')[1];
		return { ru: `к ${QUARTERS[q - 1]}${NBSP}кв.`, en: `vs Q${q}`, uz: `${QUARTERS[q - 1]}${NBSP}chorakka nisbatan` }[L];
	}
	const m = +p.split('-')[1] - 1;
	return { ru: 'к ' + M.ru.dat[m], en: 'vs ' + M.en.short[m], uz: M.uz.dat[m] + ' nisbatan' }[L];
}

/** Месяц-год для «минимум с …»: «марта 2024» / «March 2024» / «2024-yil mart» */
export function monthYear(p: string): string {
	const [y, m] = p.split('-');
	if (!m) return i18n.lang === 'uz' ? `${y}-yil` : y;
	if (i18n.lang === 'uz') return `${y}-yil ${M.uz.long[+m - 1]}`;
	return `${months().gen[+m - 1]} ${y}`;
}

export function date(iso: string | null | undefined, style: 'long' | 'short' = 'short'): string {
	if (!iso) return '—';
	return period(iso.slice(0, 10), 'daily', style);
}

export function weekdayLong(iso: string): string {
	const d = new Date(iso.slice(0, 10) + 'T00:00:00Z');
	return `${WEEKDAYS[i18n.lang][d.getUTCDay()]}, ${date(iso, 'long')}`;
}

export { t };
