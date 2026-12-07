// Шаблоны цитат (PLAN.md II.9). Ссылка — всегда на первоисточник.
import type { Indicator } from './catalog.ts';
import type { Point } from './store.ts';
import { date, period, t, withUnit } from './format.ts';
import { i18n } from '../i18n.svelte.ts';
import type { CiteFormat } from '../state.svelte.ts';

export function cite(ind: Indicator, p: Point, retrieved: string, fmt: CiteFormat): string {
	const src = ind.source;
	const when = period(p.period, ind.freq);
	const pub = date(p.published);
	const got = date(retrieved);
	const L = i18n.lang;
	if (fmt === 'gost') {
		return {
			ru: `${src.name}. ${ind.name} : [сайт]. — URL: ${src.url} (дата обращения: ${got}).`,
			en: `${src.name}. ${ind.name} : [website]. — URL: ${src.url} (accessed: ${got}).`,
			uz: `${src.name}. ${ind.name} : [sayt]. — URL: ${src.url} (murojaat sanasi: ${got}).`
		}[L];
	}
	if (fmt === 'apa') {
		return `${src.name}. (${(p.published ?? p.period).slice(0, 4)}). ${ind.name}. Retrieved ${got}, from ${src.url}`;
	}
	const value = withUnit(p.value, ind);
	const prelim = p.status === 'preliminary';
	if (L === 'en') {
		return `${ind.name} in Uzbekistan ${ind.freq === 'daily' ? 'on' : 'for'} ${when}: ${value} (${src.name}; published ${pub}${prelim ? ', preliminary data' : ''}). ${src.url}
Found via data.uz, ${got}.`;
	}
	if (L === 'uz') {
		return `Oʻzbekistonda ${ind.name.toLowerCase()}, ${when}: ${value} (${src.name}; eʼlon qilingan: ${pub}${prelim ? ', dastlabki maʼlumotlar' : ''}). ${src.url}
Maʼlumot data.uz orqali topildi, ${got}.`;
	}
	return `${ind.name} в Узбекистане ${ind.freq === 'daily' ? 'на' : 'за'} ${when} — ${value} (${src.name}; опубл. ${pub}${prelim ? ', предварительные данные' : ''}). ${src.url}
Данные найдены через data.uz, ${got}.`;
}

export function csv(ind: Indicator, pts: Point[]): string {
	const head = `# ${ind.name}, ${ind.unit}. ${t('source')}: ${ind.source.name}, ${ind.source.url}\n`;
	const rows = pts.map((p) => [p.period, p.value ?? '', p.status, p.published, ind.source.url].join(','));
	return head + 'period,value,status,published,source_url\n' + rows.join('\n') + '\n';
}

export function download(name: string, content: string | Blob, type = 'text/csv;charset=utf-8') {
	const blob = content instanceof Blob ? content : new Blob(['﻿' + content], { type });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
