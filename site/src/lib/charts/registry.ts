// Реестр графиков на экране — чтобы правая панель могла выгрузить PNG/SVG.
import type { EChartsType } from 'echarts/core';
import { download } from '../data/cite.ts';

const charts = new Map<string, { chart: EChartsType; title: string; source: string }>();

export function register(id: string, chart: EChartsType, title: string, source: string) {
	charts.set(id, { chart, title, source });
	return () => charts.delete(id);
}

export function has(id: string) {
	return charts.has(id);
}

/** SVG с заголовком и подписью источника */
function compose(id: string): string | null {
	const c = charts.get(id);
	if (!c) return null;
	const svg = c.chart.renderToSVGString();
	const w = c.chart.getWidth();
	const h = c.chart.getHeight();
	const body = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
	const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + 72}" viewBox="0 0 ${w} ${h + 72}" font-family="Times New Roman, serif">
<rect width="100%" height="100%" fill="#F7F4EE"/>
<text x="0" y="22" font-size="18" font-weight="700" fill="#1F1E1C">${esc(c.title)}</text>
<g transform="translate(0,36)">${body}</g>
<text x="0" y="${h + 62}" font-size="12" fill="#736D64">Источник: ${esc(c.source)} · data.uz</text>
</svg>`;
}

export function exportSVG(id: string, name: string) {
	const s = compose(id);
	if (s) download(name + '.svg', new Blob([s], { type: 'image/svg+xml' }));
}

export function exportPNG(id: string, name: string) {
	const s = compose(id);
	if (!s) return;
	const img = new Image();
	img.onload = () => {
		const k = 2;
		const canvas = document.createElement('canvas');
		canvas.width = img.width * k;
		canvas.height = img.height * k;
		const ctx = canvas.getContext('2d')!;
		ctx.scale(k, k);
		ctx.drawImage(img, 0, 0);
		canvas.toBlob((b) => b && download(name + '.png', b));
	};
	img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}
