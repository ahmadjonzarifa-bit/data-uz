// Выгрузка в Excel (.xlsx) с готовым оформлением, на текущем языке сайта.
// Библиотека exceljs грузится только при нажатии кнопки (~1 МБ), страница её не ждёт.
import type { Workbook, Worksheet, Cell } from 'exceljs';
import { BY_ID, INDICATORS, THEMES, type Indicator } from './catalog.ts';
import { DATA_AS_OF, MOCK, series, TODAY, type Point } from './store.ts';
import { latest } from './analytics.ts';
import { period, pp, t } from './format.ts';
import { cite, download } from './cite.ts';
import { i18n } from '../i18n.svelte.ts';

const C = {
	ink: 'FF171717',
	ink2: 'FF525252',
	ink3: 'FF737373',
	border: 'FFE5E5E5',
	muted: 'FFF5F5F5',
	blue: 'FF1D4ED8',
	blueSoft: 'FFEEF5FF',
	warn: 'FFB91C1C',
	white: 'FFFFFFFF'
};
const FONT = 'Calibri';
const thin = { style: 'thin' as const, color: { argb: C.border } };

const toDate = (iso: string | null) => (iso ? new Date(iso.slice(0, 10) + 'T00:00:00Z') : '—');
const dateFmt = () => (i18n.lang === 'en' ? 'dd mmm yyyy' : 'dd.mm.yyyy');

/** Формат числа Excel: разделители подставит сам Excel по настройкам пользователя */
function numFmt(decimals: number) {
	return decimals > 0 ? `#,##0.${'0'.repeat(decimals)}` : '#,##0';
}
function changeFmt(ind: Indicator) {
	if (ind.changeUnit === 'pct') return '+0.00%;-0.00%;0.00%';
	if (ind.changeUnit === 'pp') return `+0.0" ${pp()}";-0.0" ${pp()}";0.0" ${pp()}"`;
	const d = ind.decimals > 0 ? '.' + '0'.repeat(ind.decimals) : '';
	return `+#,##0${d};-#,##0${d};0${d}`;
}
function changeValue(ind: Indicator, cur: number | null, prev: number | null) {
	if (cur == null || prev == null || prev === 0) return null;
	if (ind.changeUnit === 'pct') return cur / prev - 1; // доля — Excel покажет в %
	return +(cur - prev).toFixed(Math.max(ind.decimals, 2));
}

function sheetName(ind: Indicator, used: Set<string>) {
	let base = ind.short.replace(/\//g, '-').replace(/[\\?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31);
	let name = base;
	for (let i = 2; used.has(name); i++) name = base.slice(0, 28) + ' ' + i;
	used.add(name);
	return name;
}

function title(ws: Worksheet, text: string, sub: string, cols: number) {
	ws.mergeCells(1, 1, 1, cols);
	const a = ws.getCell(1, 1);
	a.value = text;
	a.font = { name: FONT, size: 16, bold: true, color: { argb: C.ink } };
	ws.getRow(1).height = 26;
	ws.mergeCells(2, 1, 2, cols);
	const b = ws.getCell(2, 1);
	b.value = sub;
	b.font = { name: FONT, size: 10, color: { argb: C.ink3 } };
	let r = 3;
	if (MOCK) {
		ws.mergeCells(r, 1, r, cols);
		const w = ws.getCell(r, 1);
		w.value = t('x.mock');
		w.font = { name: FONT, size: 10, italic: true, bold: true, color: { argb: C.warn } };
		r++;
	}
	return r + 1; // пустая строка после шапки
}

function meta(ws: Worksheet, row: number, label: string, value: Cell['value'], fmt?: string) {
	const l = ws.getCell(row, 1);
	l.value = label;
	l.font = { name: FONT, size: 10, color: { argb: C.ink3 } };
	const v = ws.getCell(row, 2);
	v.value = value;
	v.font = { name: FONT, size: 11, color: { argb: C.ink } };
	if (fmt) v.numFmt = fmt;
	if (value && typeof value === 'object' && 'hyperlink' in value) v.font = { name: FONT, size: 11, color: { argb: C.blue }, underline: true };
	v.alignment = { horizontal: 'left' };
	return row + 1;
}

function header(ws: Worksheet, row: number, labels: string[]) {
	const r = ws.getRow(row);
	labels.forEach((text, i) => {
		const c = r.getCell(i + 1);
		c.value = text;
		c.font = { name: FONT, size: 10, bold: true, color: { argb: C.white } };
		c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.blue } };
		c.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'center', wrapText: true };
		c.border = { bottom: thin };
	});
	r.height = 30;
}

/** Лист с рядом показателя: шапка, справка, таблица (новые значения сверху) */
function dataSheet(wb: Workbook, ind: Indicator, name: string, summaryName?: string) {
	const ws = wb.addWorksheet(name, { properties: { defaultRowHeight: 18 }, views: [{ showGridLines: false }] });
	const pts: Point[] = series(ind.id)!;
	const l = latest(ind.id);
	const theme = THEMES.find((x) => x.id === ind.theme)?.name ?? '';
	let row = title(ws, ind.name, `${theme} · ${ind.unit} · ${ind.freqLabel}`, 6);

	row = meta(ws, row, t('source'), { text: ind.source.name, hyperlink: ind.source.url });
	row = meta(ws, row, t('x.unit'), ind.unit);
	row = meta(ws, row, t('freq'), ind.freqLabel);
	row = meta(ws, row, t('x.lastValue'), l.last.value, numFmt(ind.decimals));
	row = meta(ws, row, t('x.lastPeriod'), period(l.last.period, ind.freq));
	row = meta(ws, row, t('x.definition'), ind.definition);
	ws.getCell(row - 1, 2).alignment = { wrapText: true, vertical: 'top' };
	ws.mergeCells(row - 1, 2, row - 1, 6);
	ws.getRow(row - 1).height = 32;
	if (ind.derived) row = meta(ws, row, t('formula'), ind.derived);
	row = meta(ws, row, t('x.generated'), toDate(DATA_AS_OF), dateFmt());
	if (summaryName) row = meta(ws, row, t('x.summary'), { text: '← ' + t('x.summary'), hyperlink: `#'${summaryName}'!A1` });
	row++;

	const head = row;
	header(ws, head, [t('period'), `${t('th.value')}, ${ind.unit}`, t('x.change'), t('status'), t('published'), t('source')]);

	const rows = [...pts].reverse();
	rows.forEach((p, i) => {
		const prev = rows[i + 1];
		const r = ws.getRow(head + 1 + i);
		r.getCell(1).value = period(p.period, ind.freq);
		r.getCell(2).value = p.value;
		r.getCell(2).numFmt = numFmt(ind.decimals);
		r.getCell(3).value = changeValue(ind, p.value, prev?.value ?? null);
		r.getCell(3).numFmt = changeFmt(ind);
		r.getCell(4).value = p.status === 'final' ? t('st.final') : t(`st.${p.status}` as 'st.final');
		r.getCell(5).value = toDate(p.published);
		r.getCell(5).numFmt = dateFmt();
		r.getCell(6).value = { text: ind.source.short, hyperlink: ind.source.url };
		for (let c = 1; c <= 6; c++) {
			const cell = r.getCell(c);
			cell.font = { name: FONT, size: 11, color: { argb: c === 6 ? C.blue : c === 4 && p.status !== 'final' ? C.ink3 : C.ink }, italic: c === 4 && p.status !== 'final' };
			cell.border = { bottom: thin };
			if (c > 1 && c < 6) cell.alignment = { horizontal: c === 4 ? 'center' : 'right' };
		}
		if (i === 0) r.getCell(2).font = { name: FONT, size: 11, bold: true, color: { argb: C.ink } };
	});

	ws.columns = [{ width: 24 }, { width: 18 }, { width: 22 }, { width: 18 }, { width: 15 }, { width: 22 }];
	ws.views = [{ state: 'frozen', ySplit: head, showGridLines: false }];
	ws.autoFilter = { from: { row: head, column: 1 }, to: { row: head + rows.length, column: 6 } };
	ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${head}:${head}` };
	return ws;
}

/** Лист «О показателе»: определение, как читать, цитаты */
function aboutSheet(wb: Workbook, ind: Indicator) {
	const ws = wb.addWorksheet(t('x.about').slice(0, 31), { views: [{ showGridLines: false }] });
	let row = title(ws, ind.name, `${ind.source.name}`, 2);
	const l = latest(ind.id);
	const add = (label: string, value: Cell['value']) => {
		row = meta(ws, row, label, value);
		ws.getCell(row - 1, 2).alignment = { wrapText: true, vertical: 'top' };
		ws.getCell(row - 1, 1).alignment = { vertical: 'top' };
	};
	add(t('x.definition'), ind.definition);
	add(t('x.howToRead'), ind.howToRead);
	if (ind.context) add(t('x.context'), ind.context);
	if (ind.derived) add(t('formula'), ind.derived);
	add(t('freq'), ind.freqLabel);
	add(t('source'), { text: ind.source.name, hyperlink: ind.source.url });
	add(t('x.sourceUrl'), { text: ind.source.url, hyperlink: ind.source.url });
	row++;
	add(t('x.citeText'), cite(ind, l.last, DATA_AS_OF, 'text'));
	add(t('x.citeGost'), cite(ind, l.last, DATA_AS_OF, 'gost'));
	add(t('x.citeApa'), cite(ind, l.last, DATA_AS_OF, 'apa'));
	row++;
	add('', t('footer.disclaimer'));
	ws.columns = [{ width: 24 }, { width: 100 }];
	return ws;
}

/** Лист «Сводка»: последние значения всех показателей со ссылками на листы */
function summarySheet(wb: Workbook, name: string, sheets: Record<string, string>) {
	const ws = wb.getWorksheet(name)!;
	let row = title(ws, t('x.title'), `${t('x.generated')}: ${period(TODAY, 'daily')}`, 9);
	const head = row;
	header(ws, head, [t('th.indicator'), t('f.label'), t('th.value'), t('x.unit'), t('x.change'), t('period'), t('published'), t('source'), t('x.sheet')]);
	INDICATORS.forEach((ind, i) => {
		const l = latest(ind.id);
		const r = ws.getRow(head + 1 + i);
		const sheet = sheets[ind.id];
		r.getCell(1).value = { text: ind.name, hyperlink: `#'${sheet}'!A1` };
		r.getCell(2).value = THEMES.find((x) => x.id === ind.theme)?.name ?? '';
		r.getCell(3).value = l.last.value;
		r.getCell(3).numFmt = numFmt(ind.decimals);
		r.getCell(4).value = ind.unit;
		r.getCell(5).value = changeValue(ind, l.last.value, l.prev.value);
		r.getCell(5).numFmt = changeFmt(ind);
		r.getCell(6).value = period(l.last.period, ind.freq);
		r.getCell(7).value = toDate(l.last.published);
		r.getCell(7).numFmt = dateFmt();
		r.getCell(8).value = { text: ind.source.short, hyperlink: ind.source.url };
		r.getCell(9).value = { text: t('x.open') + ' →', hyperlink: `#'${sheet}'!A1` };
		for (let c = 1; c <= 9; c++) {
			const cell = r.getCell(c);
			const link = c === 1 || c === 8 || c === 9;
			cell.font = { name: FONT, size: 11, bold: c === 1 || c === 3, color: { argb: link ? C.blue : c === 2 || c === 4 ? C.ink3 : C.ink } };
			cell.border = { bottom: thin };
			if ([3, 5, 7].includes(c)) cell.alignment = { horizontal: 'right' };
		}
		if (i % 2 === 1) for (let c = 1; c <= 9; c++) r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAFAFA' } };
	});
	ws.columns = [{ width: 34 }, { width: 22 }, { width: 14 }, { width: 12 }, { width: 22 }, { width: 18 }, { width: 14 }, { width: 18 }, { width: 12 }];
	ws.views = [{ state: 'frozen', ySplit: head, showGridLines: false }];
	ws.autoFilter = { from: { row: head, column: 1 }, to: { row: head + INDICATORS.length, column: 9 } };
	ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

async function workbook() {
	const ExcelJS = (await import('exceljs')).default;
	const wb = new ExcelJS.Workbook();
	wb.creator = 'data.uz';
	wb.created = new Date();
	wb.title = t('x.title');
	return wb;
}

async function save(wb: Workbook, file: string) {
	const buf = await wb.xlsx.writeBuffer();
	download(file, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

/** Один показатель: лист данных + лист «О показателе» */
export async function exportIndicator(id: string) {
	const ind = BY_ID[id];
	const wb = await workbook();
	dataSheet(wb, ind, t('x.data'));
	aboutSheet(wb, ind);
	await save(wb, `data-uz_${id}_${TODAY}_${i18n.lang}.xlsx`);
}

/** Все показатели: «Сводка» + по листу на каждый показатель */
export async function exportAll() {
	const wb = await workbook();
	const summary = t('x.summary').slice(0, 31);
	wb.addWorksheet(summary, { views: [{ showGridLines: false }] });
	const used = new Set([summary]);
	const sheets: Record<string, string> = {};
	for (const ind of INDICATORS) sheets[ind.id] = sheetName(ind, used);
	for (const ind of INDICATORS) dataSheet(wb, ind, sheets[ind.id], summary);
	summarySheet(wb, summary, sheets);
	await save(wb, `data-uz_${TODAY}_${i18n.lang}.xlsx`);
}
