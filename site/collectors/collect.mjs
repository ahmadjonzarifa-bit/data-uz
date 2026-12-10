// Сборщик официальных данных для data.uz. Запуск: node collectors/collect.mjs  (из папки site/)
// Правила (PLAN.md II.6): один источник — одна функция; сбой одного не ломает остальные;
// ничего не подставляем — нет значения, значит нет точки; источник не ответил — старый ряд остаётся, помечается stale.
// Источники и форматы описаны в docs/stage2-sources.md.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const DATA = path.resolve(import.meta.dirname, '..', 'data');
const SERIES = path.join(DATA, 'series');
const PEERS = path.join(DATA, 'peers');
const STRUCT = path.join(DATA, 'structures');
const START = '2016-01-01';
// честное название клиента; без слова «collector» — его отклоняет фильтр сайта биржи
const UA = { 'User-Agent': 'data.uz/1.0 (open economic data dashboard)', Accept: 'application/json, text/html, */*' };
const NOW = new Date();
const TODAY = NOW.toISOString().slice(0, 10);
const RETRIEVED = NOW.toISOString();

// ---------- утилиты ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, as = 'json', tries = 3) {
	for (let i = 1; ; i++) {
		try {
			const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(url.includes("worldbank") ? 90000 : 30000) });
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return as === 'json' ? await r.json() : as === 'text' ? await r.text() : Buffer.from(await r.arrayBuffer());
		} catch (e) {
			if (i >= tries) throw new Error(`${url}: ${e.message}`);
			await sleep(1000 * i);
		}
	}
}
async function readJson(file, fallback = null) {
	try {
		return JSON.parse(await readFile(file, 'utf8'));
	} catch {
		return fallback;
	}
}
async function writeJson(file, obj) {
	await mkdir(path.dirname(file), { recursive: true });
	await writeFile(file, JSON.stringify(obj, null, 1) + '\n');
}
const dmy = (s) => {
	const [d, m, y] = s.trim().split('.');
	return `${y}-${m}-${d}`;
};

/** Слияние: новые точки добавляются, изменившиеся — уходят в vintages (история пересмотров) */
function merge(old, fresh) {
	// дата публикации неизвестна у источника → при первой загрузке истории оставляем null,
	// при последующих запусках новая точка получает дату, когда мы впервые её увидели
	const seen = old ? TODAY : null;
	const byP = new Map((old?.points ?? []).map((p) => [p.period, p]));
	for (const p of fresh) {
		const prev = byP.get(p.period);
		if (!prev) {
			byP.set(p.period, { ...p, published: p.published ?? seen });
		} else if (prev.value !== p.value && p.value != null) {
			const vintages = [...(prev.vintages ?? []), { value: prev.value, published: prev.published }];
			byP.set(p.period, { ...p, published: p.published ?? seen, status: 'revised', vintages });
		}
	}
	return [...byP.values()].sort((a, b) => a.period.localeCompare(b.period));
}

async function saveSeries(id, meta, fresh, dir = SERIES) {
	const file = path.join(dir, `${id}.json`);
	const old = await readJson(file);
	const points = merge(old, fresh);
	await writeJson(file, { id, ...meta, retrieved_at: RETRIEVED, status: 'ok', points });
	return points.length;
}
async function markStale(id, dir = SERIES) {
	const file = path.join(dir, `${id}.json`);
	const old = await readJson(file);
	if (old) await writeJson(file, { ...old, status: 'stale' });
}

const CBU = { name: 'Центральный банк Республики Узбекистан', url: 'https://cbu.uz/ru/arkhiv-kursov-valyut/' };

// ---------- ЦБ РУз: официальные курсы валют по дням ----------
const RATES = { USD: 'usd_uzs', EUR: 'eur_uzs', RUB: 'rub_uzs', GBP: 'gbp_uzs', JPY: 'jpy_uzs', CHF: 'chf_uzs', CNY: 'cny_uzs' };
async function cbuRates() {
	// история уже есть → запрашиваем только дни после последней точки (с запасом 10 дней на пересчёт);
	// у новой валюты истории нет → весь ряд с START (один ответ ЦБ содержит сразу все валюты).
	// До 2021 года ЦБ устанавливал курс раз в неделю, поэтому «дыры» в будни старых лет — это не пропуски
	const lasts = await Promise.all(Object.values(RATES).map(async (id) => (await readJson(path.join(SERIES, `${id}.json`)))?.points?.at(-1)?.period ?? null));
	const lastHave = lasts.includes(null) ? null : lasts.sort()[0];
	const from = lastHave ? new Date(new Date(lastHave + 'T00:00:00Z').getTime() - 10 * 864e5) : new Date(START + 'T00:00:00Z');
	const days = [];
	for (let d = from; d <= NOW; d.setUTCDate(d.getUTCDate() + 1)) {
		if (d.getUTCDay() !== 0) days.push(d.toISOString().slice(0, 10));
	}
	const by = Object.fromEntries(Object.keys(RATES).map((c) => [c, new Map()]));
	let i = 0;
	const worker = async () => {
		while (i < days.length) {
			const day = days[i++];
			try {
				const list = await get(`https://cbu.uz/ru/arkhiv-kursov-valyut/json/all/${day}/`);
				for (const x of list) {
					if (!by[x.Ccy]) continue;
					const period = dmy(x.Date); // дата установления курса — может отличаться от запрошенной
					if (period < START) continue;
					// курс за номинал (у части валют ЦБ котирует за 10 или 100 единиц) → за 1 единицу
					by[x.Ccy].set(period, { period, value: +(+x.Rate / +x.Nominal).toFixed(4), status: 'final', published: period });
				}
			} catch (e) {
				console.warn('  пропуск', day, e.message);
			}
		}
	};
	await Promise.all(Array.from({ length: 6 }, worker));
	const meta = { unit: 'сум', frequency: 'daily', source: CBU };
	const out = [];
	for (const [ccy, id] of Object.entries(RATES)) out.push(`${ccy} ${await saveSeries(id, meta, [...by[ccy].values()])}`);
	return `${out.join(', ')} точек (запрошено дней: ${days.length})`;
}

// ---------- ЦБ РУз: основная ставка ----------
const RATE_XLSX = 'https://cbu.uz/upload/medialibrary/d2a/ky3l6zp626td8govozbvgi32h2yaf0ar/asosiy_stavka.xlsx';
async function policyRate() {
	const wb = new ExcelJS.Workbook();
	await wb.xlsx.load(await get(RATE_XLSX, 'buffer'));
	const ws = wb.worksheets[0];
	const decisions = [];
	ws.eachRow((row, n) => {
		if (n === 1) return;
		const [range, value] = [String(row.getCell(1).value ?? ''), Number(row.getCell(2).value)];
		const from = range.split('—')[0];
		if (/\d{2}\.\d{2}\.\d{4}/.test(from) && Number.isFinite(value)) decisions.push({ from: dmy(from), value, source: RATE_XLSX });
	});
	// текущая ставка с главной страницы ЦБ: «Основная ставка 14% с 04.11.2026»
	try {
		const html = await get('https://cbu.uz/ru/', 'text');
		const m = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/Основная ставка\s+([\d.,]+)\s*%\s*с\s*(\d{2}\.\d{2}\.\d{4})/);
		if (m) {
			const value = +m[1].replace(',', '.');
			const last = decisions.sort((a, b) => a.from.localeCompare(b.from)).at(-1);
			// новое решение добавляем, только если значение изменилось
			if (!last || last.value !== value) decisions.push({ from: dmy(m[2]), value, source: 'https://cbu.uz/ru/' });
		}
	} catch (e) {
		console.warn('  главная ЦБ недоступна:', e.message);
	}
	decisions.sort((a, b) => a.from.localeCompare(b.from));
	await writeJson(path.join(DATA, 'policy_rate_decisions.json'), { retrieved_at: RETRIEVED, decisions });
	// помесячный ряд: ставка, действующая на конец месяца
	const pts = [];
	for (let d = new Date(START + 'T00:00:00Z'); d <= NOW; d.setUTCMonth(d.getUTCMonth() + 1)) {
		const y = d.getUTCFullYear();
		const mo = d.getUTCMonth();
		const end = new Date(Date.UTC(y, mo + 1, 0)).toISOString().slice(0, 10);
		const cut = end < TODAY ? end : TODAY;
		const dec = decisions.filter((x) => x.from <= cut).at(-1);
		if (dec) pts.push({ period: `${y}-${String(mo + 1).padStart(2, '0')}`, value: dec.value, status: 'final', published: dec.from });
	}
	const n = await saveSeries('policy_rate', { unit: '%', frequency: 'monthly', source: { name: CBU.name, url: 'https://cbu.uz/ru/monetary-policy/refinancing-rate/' } }, pts);
	return `${n} мес., решений ${decisions.length}, текущая ${decisions.at(-1).value}% с ${decisions.at(-1).from}`;
}

// ---------- ЦБ РУз: денежная масса M2 (файл «Денежные агрегаты») ----------
const M2_PAGE = 'https://cbu.uz/ru/statistics/dks/4900658/';
async function cbuM2() {
	const html = await get(M2_PAGE, 'text');
	const href = html.match(/href="([^"]+\.xlsx)"/)?.[1];
	if (!href) throw new Error('ссылка на xlsx не найдена');
	const url = new URL(href, 'https://cbu.uz').href;
	const wb = new ExcelJS.Workbook();
	await wb.xlsx.load(await get(url, 'buffer'));
	const ws = wb.worksheets[0];
	const pts = [];
	ws.eachRow((row) => {
		const d = row.getCell(1).value;
		const v = Number(row.getCell(2).value?.result ?? row.getCell(2).value);
		if (!(d instanceof Date) || !Number.isFinite(v)) return;
		// значение на 1-е число месяца = остаток на конец предыдущего месяца
		const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0));
		const period = end.toISOString().slice(0, 7);
		if (period >= START.slice(0, 7)) pts.push({ period, value: +(v / 1000).toFixed(2), status: 'final', published: null });
	});
	if (!pts.length) throw new Error('нет строк с данными');
	const n = await saveSeries('m2', { unit: 'трлн сум', frequency: 'monthly', source: { name: CBU.name, url: M2_PAGE, file: url }, note: 'Широкая денежная масса М2 (методика МВФ РСДФС 2016). Значение на 1-е число месяца отнесено к концу предыдущего месяца.' }, pts);
	return `${n} мес., последнее ${pts.at(-1).period} = ${pts.at(-1).value} трлн сум`;
}

// ---------- ЦБ РУз: цена мерных слитков золота ----------
const GOLD_PAGE = 'https://cbu.uz/ru/banknotes-coins/gold-bars/prices/';
/** дата цены и цена 10-граммового слитка (без наценки мелких слитков) → тыс. сум за грамм */
function parseGold(html) {
	const date = html.match(/<b>(\d{2}\.\d{2}\.\d{4})<\/b>/)?.[1];
	for (const row of html.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? []) {
		const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
		if (/^10 грамм/.test(cells[0] ?? '') && cells[1]) {
			const price = Number(cells[1].replace(/[^\d]/g, ''));
			if (date && price) return { period: dmy(date), value: +(price / 10 / 1000).toFixed(1) };
		}
	}
	return null;
}
async function cbuGold() {
	const file = path.join(SERIES, 'gold.json');
	const fresh = [];
	// первая загрузка: история из архивных копий этой же страницы ЦБ (web.archive.org), по одной в месяц
	if (!existsSync(file)) {
		const cdx = await get(`https://web.archive.org/cdx/search/cdx?url=cbu.uz/ru/banknotes-coins/gold-bars/prices/&output=json&filter=statuscode:200&collapse=timestamp:6&fl=timestamp`);
		for (const [ts] of cdx.slice(1)) {
			try {
				const p = parseGold(await get(`https://web.archive.org/web/${ts}id_/${GOLD_PAGE}`, 'text', 2));
				if (p && p.period >= START) fresh.push({ ...p, status: 'final', published: p.period, archive: `https://web.archive.org/web/${ts}/${GOLD_PAGE}` });
			} catch (e) {
				console.warn('  архив', ts, e.message);
			}
		}
	}
	const now = parseGold(await get(GOLD_PAGE, 'text'));
	if (!now) throw new Error('таблица цен не разобрана');
	fresh.push({ ...now, status: 'final', published: now.period });
	const n = await saveSeries('gold', { unit: 'тыс. сум', frequency: 'daily', source: { name: CBU.name, url: GOLD_PAGE }, note: 'Цена продажи мерного слитка 10 г, делённая на 10. История до декабря 2026 — архивные копии официальной страницы ЦБ (web.archive.org), примерно раз в месяц; далее — ежедневно.' }, fresh);
	return `${n} точек, текущая ${now.value} тыс. сум/г на ${now.period}`;
}

// ---------- Биржа «Тошкент»: индекс UPI ----------
async function uzse() {
	const first = (await get('https://uzse.uz/api/upi/upi/first_date')).firstDate;
	const pts = [];
	// API отдаёт не больше 366 дней за запрос — идём по годам
	for (let y = +first.slice(0, 4); y <= NOW.getUTCFullYear(); y++) {
		const from = y === +first.slice(0, 4) ? first : `${y}-01-01`;
		const to = `${y}-12-31` < TODAY ? `${y}-12-31` : TODAY;
		const rows = await get(`https://uzse.uz/api/upi/upi/history?dateFrom=${from}&dateTo=${to}`);
		for (const r of rows) if (r.value != null) pts.push({ period: r.tradeDate, value: +(+r.value).toFixed(2), status: 'final', published: r.tradeDate });
	}
	if (!pts.length) throw new Error('пустая история');
	const n = await saveSeries('uzse_index', { unit: 'п.', frequency: 'daily', source: { name: 'Республиканская фондовая биржа «Тошкент»', url: 'https://uzse.uz/' }, note: `Индекс UPI биржи «Тошкент», рассчитывается с ${first} (база 1000).` }, pts);
	return `${n} торговых дней с ${first}, последний ${pts.at(-1).period} = ${pts.at(-1).value}`;
}

// ---------- ЦБ: международные резервы помесячно (шаблон МВФ) ----------
const RES_LIST = (y) => `https://cbu.uz/ru/statistics/intlreserves/?arFilter_ff%5BSECTION_ID%5D=3493&year=${y}&month=12&set_filter=Y`;
const cellText = (v) => (v?.richText ? v.richText.map((r) => r.text).join('') : typeof v === 'string' ? v : '').trim();
const addMonth = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
/** Лист «Rus»: строка с датами (остаток на 1-е число), строки показателей ищутся по подписи */
function parseReserves(wb) {
	const ws = wb.worksheets[0];
	let cols = null;
	const rows = {};
	const want = { total: /^[AА]\.\s*Официальные резервные активы/, fx: /^(\(1\))?\s*Резервы в иностранной валюте/, imf: /Резервная позиция в МВФ/, sdr: /^(\(3\))?\s*СДР/, gold: /^(\(4\))?\s*Золото$/ };
	ws.eachRow((row) => {
		const vals = row.values;
		if (!cols) {
			const ds = [];
			for (let j = 2; j < vals.length; j++) if (vals[j] instanceof Date) ds.push([j, vals[j]]);
			if (ds.length >= 2) cols = ds;
			return;
		}
		const label = cellText(row.getCell(1).value) || cellText(row.getCell(2).value);
		for (const [k, re] of Object.entries(want)) if (!rows[k] && re.test(label)) rows[k] = row;
	});
	if (!cols || !rows.total) return [];
	// даты: в части файлов день и месяц переставлены (2023-01-11 = 1 ноября); встречаются опечатки в годе
	let ds = cols.map(([, d]) => (d.getUTCDate() !== 1 ? new Date(Date.UTC(d.getUTCFullYear(), d.getUTCDate() - 1, 1)) : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))));
	for (let i = 1; i < ds.length; i++) {
		const bad = ds[i] <= ds[i - 1] || (i + 1 < ds.length && ds[i] >= ds[i + 1] && ds[i + 1] > ds[i - 1]);
		if (bad) ds[i] = addMonth(ds[i - 1], 1);
	}
	const num = (row, j) => {
		const v = row?.getCell(j).value;
		const n = Number(v?.result ?? v);
		return v == null || v === '' || !Number.isFinite(n) ? null : n;
	};
	return cols
		.map(([j], i) => ({ period: addMonth(ds[i], -1).toISOString().slice(0, 7), total: num(rows.total, j), fx: num(rows.fx, j), imf: num(rows.imf, j), sdr: num(rows.sdr, j), gold: num(rows.gold, j) }))
		.filter((p) => p.total != null);
}
async function cbuReserves() {
	const file = path.join(SERIES, 'reserves.json');
	const old = await readJson(file);
	const y = NOW.getUTCFullYear();
	// первая загрузка — все годы; дальше — текущий и прошлый
	const years = old?.frequency === 'monthly' ? [y - 1, y] : Array.from({ length: y - 2017 }, (_, i) => 2018 + i);
	const by = new Map();
	let lastFile = null;
	for (const yr of years) {
		const ids = [...new Set((await get(RES_LIST(yr), 'text')).match(/\/ru\/statistics\/intlreserves\/\d+\//g) ?? [])];
		for (const rel of ids.reverse()) {
			const href = (await get('https://cbu.uz' + rel, 'text')).match(/href="([^"]+\.xlsx?)"/)?.[1];
			if (!href) continue;
			const url = new URL(href, 'https://cbu.uz').href;
			const wb = new ExcelJS.Workbook();
			try {
				await wb.xlsx.load(await get(url, 'buffer'));
			} catch {
				continue; // старый формат .xls — пропускаем
			}
			const pts = parseReserves(wb);
			for (const p of pts) by.set(p.period, p);
			if (pts.length) lastFile = { page: 'https://cbu.uz' + rel, file: url };
		}
	}
	const all = [...by.values()].sort((a, b) => a.period.localeCompare(b.period));
	if (!all.length) throw new Error('нет данных в файлах');
	if (old && old.frequency !== 'monthly') await writeFile(file, 'null'); // раньше был годовой ряд Всемирного банка
	const source = { name: CBU.name, url: lastFile.page, file: lastFile.file };
	const n = await saveSeries('reserves', { unit: 'млрд $', frequency: 'monthly', source, note: 'Официальные резервные активы по шаблону МВФ. Значение на 1-е число месяца отнесено к концу предыдущего месяца.' }, all.map((p) => ({ period: p.period, value: +(p.total / 1000).toFixed(2), status: 'final', published: null })));
	const last = all.at(-1);
	const b = (v) => +((v ?? 0) / 1000).toFixed(2);
	await writeJson(path.join(STRUCT, 'reserves.json'), {
		id: 'reserves', unit: 'млрд $', period: last.period, source, retrieved_at: RETRIEVED,
		items: [{ key: 'gold', value: b(last.gold) }, { key: 'fx', value: b(last.fx) }, { key: 'sdr', value: b((last.sdr ?? 0) + (last.imf ?? 0)) }],
		history: all.filter((p) => p.gold != null).map((p) => ({ period: p.period, gold: b(p.gold), fx: b(p.fx), sdr: b((p.sdr ?? 0) + (p.imf ?? 0)) }))
	});
	return `${n} мес., последнее ${last.period} = ${b(last.total)} млрд $ (золото ${b(last.gold)}, валюта ${b(last.fx)})`;
}


// ---------- ЦБ: банковский сектор и банки, ежемесячно (PLAN.md, часть VI) ----------
const BANK_LIST = (y, m) => `https://cbu.uz/ru/statistics/bankstats/?arFilter_ff%5BSECTION_ID%5D=3490&year=${y}&month=${m}&set_filter=Y`;
const BANK_FILES = {
	main: /основных показателях коммерческих банков/i, // по банкам: активы, кредиты, капитал, депозиты
	npl: /проблемных кредитах/i, // по банкам: портфель, NPL, доля
	car: /Достаточность собственного капитала банковского сектора/i,
	profit: /Показатели доходности банковского сектора/i
};
const cellStr = (v) => (v?.richText ? v.richText.map((r) => r.text).join('') : v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();
const cellNum = (v) => {
	const n = Number(v?.result ?? v);
	return v == null || v === '' || !Number.isFinite(n) ? null : n;
};

/** выпуски месяца: заголовок → ссылка на страницу выпуска */
async function bankReleases(y, m) {
	const html = await get(BANK_LIST(y, m), 'text');
	const out = {};
	for (const [, href, title] of html.matchAll(/href="(\/ru\/statistics\/bankstats\/\d+\/)"[^>]*>\s*<div class="link_box__title">([^<]+)<\/div>/g)) {
		const t = title.replace(/\s+/g, ' ');
		for (const [k, re] of Object.entries(BANK_FILES)) if (!out[k] && re.test(t)) out[k] = 'https://cbu.uz' + href;
	}
	return out;
}
async function releaseSheet(page) {
	const href = (await get(page, 'text')).match(/href="([^"]+\.xlsx)"/)?.[1];
	if (!href) return null;
	const wb = new ExcelJS.Workbook();
	await wb.xlsx.load(await get(new URL(href, 'https://cbu.uz').href, 'buffer'));
	return { ws: wb.worksheets[0], file: new URL(href, 'https://cbu.uz').href };
}
/** таблица по банкам: группа (гос / другие) берётся из строки-заголовка над банком */
function perBank(ws, cols) {
	const rows = [];
	let group = null;
	ws.eachRow((r) => {
		const no = cellStr(r.getCell(1).value);
		const name = cellStr(r.getCell(2).value);
		if (/гос/i.test(no)) group = 'state';
		else if (/Другие/i.test(no)) group = 'private';
		if (!/^\d+$/.test(no) || !name) return;
		const row = { name, group };
		for (const [k, c] of Object.entries(cols)) row[k] = cellNum(r.getCell(c).value);
		rows.push(row);
	});
	return rows;
}
const totalRow = (ws, cols) => {
	let out = null;
	ws.eachRow((r) => {
		if (!out && /^Всего$/i.test(cellStr(r.getCell(1).value))) out = Object.fromEntries(Object.entries(cols).map(([k, c]) => [k, cellNum(r.getCell(c).value)]));
	});
	return out;
};
const rowByLabel = (ws, re, col) => {
	let v = null;
	ws.eachRow((r) => {
		if (v == null && re.test(cellStr(r.getCell(1).value))) v = cellNum(r.getCell(col).value);
	});
	return v;
};
/** последняя дата в шапке («01.11.2026 г.») → период: конец предыдущего месяца */
function headerPeriod(ws) {
	let last = null;
	ws.getRow(3).eachCell((c) => {
		const m = cellStr(c.value).match(/(\d{2})\.(\d{2})\.(\d{4})/);
		if (m) last = new Date(Date.UTC(+m[3], +m[2] - 2, 1)).toISOString().slice(0, 7);
	});
	return last;
}

async function cbuBanks() {
	const file = path.join(STRUCT, 'banks.json');
	const old = await readJson(file);
	// первая загрузка — с января 2023; дальше — последние 3 месяца (ЦБ иногда публикует с опозданием)
	const months = [];
	const start = old ? new Date(Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth() - 2, 1)) : new Date(Date.UTC(2023, 0, 1));
	for (let d = start; d <= NOW; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push([d.getUTCFullYear(), d.getUTCMonth() + 1]);

	const sector = { assets: [], loans: [], capital: [], deposits: [], npl: [], car: [], roe: [] };
	const banks = new Map((old?.banks ?? []).map((b) => [b.name, b]));
	const periods = new Set(old?.periods ?? []);
	let source = old?.source ?? null;

	for (const [y, m] of months) {
		let rel;
		try {
			rel = await bankReleases(y, m);
		} catch (e) {
			console.warn('  банки: список', y, m, e.message);
			continue;
		}
		if (!rel.main) continue;
		const fallback = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
		const pt = (period, value) => ({ period, value: value == null ? null : +value.toFixed(2), status: 'final', published: null });
		try {
			const main = await releaseSheet(rel.main);
			if (main) {
				const period = fallback;
				const tot = totalRow(main.ws, { assets: 3, loans: 5, capital: 7, deposits: 9 });
				if (tot) for (const k of ['assets', 'loans', 'capital', 'deposits']) sector[k].push(pt(period, tot[k] / 1000));
				for (const b of perBank(main.ws, { assets: 3, loans: 5, capital: 7, deposits: 9 })) {
					const cur = banks.get(b.name) ?? { name: b.name, group: b.group, series: {} };
					cur.group = b.group ?? cur.group;
					for (const k of ['assets', 'loans', 'capital', 'deposits']) (cur.series[k] ??= {})[period] = b[k] == null ? null : +b[k].toFixed(1);
					banks.set(b.name, cur);
				}
				periods.add(period);
				source = { name: CBU.name, url: rel.main, file: main.file };
			}
			if (rel.npl) {
				const s = await releaseSheet(rel.npl);
				if (s) {
					const tot = totalRow(s.ws, { share: 5 });
					if (tot?.share != null) sector.npl.push(pt(fallback, tot.share * 100));
					for (const b of perBank(s.ws, { portfolio: 3, npl: 4, share: 5 })) {
						const cur = banks.get(b.name) ?? { name: b.name, group: b.group, series: {} };
						(cur.series.npl_share ??= {})[fallback] = b.share == null ? null : +(b.share * 100).toFixed(2);
						banks.set(b.name, cur);
					}
				}
			}
			if (rel.car) {
				const s = await releaseSheet(rel.car);
				const period = s && (headerPeriod(s.ws) ?? fallback);
				const v = s && rowByLabel(s.ws, /^Коэффициент достаточности капитала$/i, 4);
				if (v != null) sector.car.push(pt(period, v * 100));
			}
			if (rel.profit) {
				const s = await releaseSheet(rel.profit);
				const period = s && (headerPeriod(s.ws) ?? fallback);
				const v = s && rowByLabel(s.ws, /\(ROE\)/i, 3);
				if (v != null) sector.roe.push(pt(period, v));
			}
		} catch (e) {
			console.warn('  банки:', y, m, e.message);
		}
	}
	if (!sector.assets.length && !old) throw new Error('нет выпусков');

	const S = { name: CBU.name, url: 'https://cbu.uz/ru/statistics/bankstats/' };
	const note = 'Данные ЦБ на 1-е число месяца отнесены к концу предыдущего месяца.';
	const series = [
		['bank_assets', 'assets', 'трлн сум'],
		['bank_loans', 'loans', 'трлн сум'],
		['bank_deposits', 'deposits', 'трлн сум'],
		['bank_capital', 'capital', 'трлн сум'],
		['bank_npl', 'npl', '%'],
		['bank_car', 'car', '%'],
		['bank_roe', 'roe', '%']
	];
	for (const [id, k, unit] of series) if (sector[k].length) await saveSeries(id, { unit, frequency: 'monthly', source: S, note }, sector[k]);

	const list = [...banks.values()].sort((a, b) => {
		const last = (x) => Object.entries(x.series.assets ?? {}).sort().at(-1)?.[1] ?? 0;
		return last(b) - last(a);
	});
	await writeJson(file, { id: 'banks', unit: 'млрд сум', source, retrieved_at: RETRIEVED, periods: [...periods].sort(), banks: list });
	const lastA = sector.assets.at(-1);
	return `${months.length} мес. просмотрено, банков ${list.length}, последнее: активы ${lastA?.value ?? '—'} трлн сум (${lastA?.period ?? '—'}), NPL ${sector.npl.at(-1)?.value ?? '—'}%, ROE ${sector.roe.at(-1)?.value ?? '—'}%`;
}

// ---------- Нефть и газ: годовые отчёты АО на openinfo.uz ----------
// Единый портал корпоративной информации: АО раскрывают годовой отчёт по НСБУ (баланс — форма 1,
// финансовые результаты — форма 2, сведения об аудиторе). Портал отдаёт их через открытый API в JSON.
// Суммы в отчётах — в тысячах сумов; храним в млрд сум.
const OI_API = 'https://new-api.openinfo.uz/api/v2';
// id на портале → название по-русски (узбекское латиницей берём из портала)
const OIL_GAS = {
	735: 'Узбекнефтегаз', 702: 'Узтрансгаз', 817: 'Худудгазтаъминот', 375: 'Еростигаз', 736: 'Сарбон-Нефтегаз',
	739: 'Узташкинефтгаз', 534: 'УзЛИТИнефтгаз', 559: 'Махсусэнергогаз', 560: 'Нефть таъминот', 155: 'Узнефтгазкудуктаъмирлаш',
	153: 'Бухоронефтгазпармалаш', 438: 'Кукон НГПИ', 220: 'Нефть ва газ кудукларини синаш', 225: 'Нефть ва газ ишлаб чикаришни таъмирлаш',
	224: 'Муборакнефтгазтранс', 226: 'Муборакнефтгазмонтаж', 147: 'Бухоронефтгазавтонакл', 131: 'Нефтгазкурилиштаъмир',
	132: 'Нефтгазтадкикот', 133: 'Бухорогазсаноаткурилиш', 198: 'Кашкадарё нефть-газ курилиш ва таъмирлаш',
	199: 'Кашкадарёнефтгазсаноаткурилиш', 216: 'Кашкадарёнефтгазишчитаъминот', 482: 'Юггазстрой', 558: 'Узнефтгазинформатика',
	590: 'Электрогаз', 603: 'Газавтоматика', 614: 'Тошнефтегазкурилиш', 737: 'Трансгазмахсускурилиш'
};
// вид аудиторского заключения: в портале — свободный текст на трёх языках
function auditOpinion(raw = '') {
	const s = raw.toLowerCase();
	if (/оговорк|shartli/.test(s)) return 'qualified';
	if (/отриц|салбий|salbiy/.test(s)) return 'adverse';
	if (/отказ|rad etish/.test(s)) return 'disclaimer';
	if (/полож|полаж|ижобий|ijobiy|достовер/.test(s)) return 'unmodified';
	return null; // текст не говорит о виде мнения — показываем как есть
}
const oiNum = (row, k) => {
	const v = parseFloat(row?.[k]);
	return Number.isFinite(v) ? v / 1e6 : null; // тыс. сум → млрд сум
};
const r3 = (v) => (v == null ? null : Math.round(v * 1000) / 1000);
function oiReport(j, rid, pub) {
	const bs = Object.fromEntries((j.balance_sheet_report ?? []).map((x) => [x.tnum, x]));
	const fr = Object.fromEntries((j.financial_results_report ?? []).map((x) => [x.tnum, x]));
	const pl = (t) => (fr[t] ? (oiNum(fr[t], 'value3') ?? 0) - (oiNum(fr[t], 'value4') ?? 0) : null);
	const debt = ['570', '580', '730', '740'].reduce((s, t) => s + (oiNum(bs[t], 'value2') ?? 0), 0);
	const m = {
		revenue: oiNum(fr['010'], 'value3'),
		revenue_prev: oiNum(fr['010'], 'value1'),
		op_profit: pl('100'),
		net_profit: pl('270'),
		assets: oiNum(bs['400'], 'value2'),
		assets0: oiNum(bs['400'], 'value1'),
		equity: oiNum(bs['480'], 'value2'),
		equity0: oiNum(bs['480'], 'value1'),
		liabilities: oiNum(bs['770'], 'value2'),
		debt
	};
	const empty = !m.assets && !m.revenue; // общество сдало форму с нулями
	const a = (j.audition_result_report ?? [])[0];
	const file = a?.conclusion_file ? (/^https?:/.test(a.conclusion_file) ? a.conclusion_file : 'https://openinfo.uz/media/' + encodeURI(a.conclusion_file)) : null;
	return {
		rid,
		pub: pub.slice(0, 10),
		ry: j.reporting_year ?? null,
		empty,
		...(empty ? {} : Object.fromEntries(Object.entries(m).map(([k, v]) => [k, r3(v)]))),
		audit: a
			? { firm: (a.org_name ?? '').replace(/\s+/g, ' ').trim() || null, opinion: auditOpinion(a.conclusion_type), raw: (a.conclusion_type ?? '').replace(/\s+/g, ' ').trim() || null, date: a.conclusion_date ?? null, auditor: (a.auditor_name ?? '').trim() || null, file }
			: null
	};
}
// Год отчёта: в портале поле «отчётный год» часто пустое или неверное (дата заполнения, будущий год).
// Надёжно — только «ГГГГ-12-31» не позже года до публикации; иначе год публикации − 1.
// Если на один год пришлось два отчёта: более ранний, чья выручка или активы совпадают с «прошлым годом»
// в другом, — это отчёт за предыдущий год; иначе это повторная подача, остаётся последняя.
function assignYears(reps) {
	const close = (a, b) => a > 0 && b > 0 && Math.abs(a - b) / Math.max(a, b) <= 0.005;
	for (const r of reps) {
		const py = +r.pub.slice(0, 4);
		const ry = /^\d{4}-12-31/.test(r.ry ?? '') ? +r.ry.slice(0, 4) : null;
		r.firm = ry != null && ry <= py - 1;
		r.year = r.firm ? ry : py - 1;
		r.dropped = false;
	}
	for (let guard = 0; guard < 50; guard++) {
		const live = reps.filter((r) => !r.dropped);
		const byYear = Map.groupBy(live, (r) => r.year);
		const dup = [...byYear.values()].find((g) => g.length > 1);
		if (!dup) break;
		dup.sort((a, b) => +b.firm - +a.firm || +!b.empty - +!a.empty || b.pub.localeCompare(a.pub));
		const [keep, ...rest] = dup;
		for (const o of rest) {
			const pred = !o.firm && (close(o.revenue, keep.revenue_prev) || close(o.assets, keep.assets0));
			if (pred && o.year - 1 >= +o.pub.slice(0, 4) - 4) o.year -= 1;
			else o.dropped = true;
		}
	}
	return reps;
}
async function pool(items, n, fn) {
	const out = [];
	let i = 0;
	await Promise.all(Array.from({ length: n }, async () => {
		while (i < items.length) {
			const k = i++;
			out[k] = await fn(items[k]);
		}
	}));
	return out;
}
async function openinfoOilGas() {
	const file = path.join(STRUCT, 'oilgas.json');
	const old = await readJson(file);
	const cache = new Map((old?.companies ?? []).flatMap((c) => (c.reports ?? []).map((r) => [r.rid, r])));
	let fetched = 0;
	const companies = [];
	for (const [id, ru] of Object.entries(OIL_GAS)) {
		try {
			const org = await get(`${OI_API}/organizations/organizations/${id}/`);
			const list = (await get(`${OI_API}/reports/unified-financial-reports/?page=1&page_size=200&organization=${id}`)).results ?? [];
			const annual = list.filter((r) => r.properties?.report_type === 'annual' && r.properties?.org_type === 'jsc');
			const reports = await pool(annual, 4, async (r) => {
				const rid = String(r.report_link.split('/').pop());
				if (cache.has(rid)) return { ...cache.get(rid) };
				fetched++;
				return oiReport(await get(`${OI_API}/reports/jsc/annual/${rid}/`), rid, r.pub_date);
			});
			assignYears(reports);
			const years = {};
			for (const r of reports.filter((r) => !r.dropped)) years[r.year] = r.rid;
			companies.push({
				id: +id,
				ru,
				uz: (org.short_name_text || org.full_name_text || '').replace(/["“”«»]/g, '').replace(/\s+AJ$|\s+АJ$/i, '').split(/[;,]/)[0].trim(),
				inn: org.inn ?? null,
				ticker: org.exchange_ticket_name ?? null,
				quarters: list.filter((r) => r.properties?.report_type === 'quarter').length,
				ifrs: list.filter((r) => r.report_type === 'MSFO' && r.pdf_url).map((r) => ({ pub: r.pub_date.slice(0, 10), url: r.pdf_url })),
				years,
				reports: reports.map(({ firm, dropped, ...r }) => ({ ...r, dropped }))
			});
		} catch (e) {
			console.warn('  openinfo:', id, ru, e.message);
			const prevC = old?.companies?.find((c) => c.id === +id);
			if (prevC) companies.push(prevC);
		}
	}
	if (!companies.length) throw new Error('портал не ответил');
	await writeJson(file, {
		id: 'oilgas',
		unit: 'млрд сум',
		source: { name: 'Единый портал корпоративной информации', url: 'https://openinfo.uz/' },
		retrieved_at: RETRIEVED,
		companies
	});
	const withYear = (y) => companies.filter((c) => c.years[y]).length;
	const lastY = Math.max(...companies.flatMap((c) => Object.keys(c.years).map(Number)));
	return `компаний ${companies.length}, новых отчётов ${fetched}; за ${lastY} — ${withYear(lastY)}, за ${lastY - 1} — ${withYear(lastY - 1)}`;
}

// ---------- Статагентство (SIAT) ----------
const STAT =(id) => ({ name: 'Агентство статистики при Президенте Республики Узбекистан', url: `https://siat.stat.uz/` , dataset: id });
async function siatRow(id, pick) {
	const rows = await get(`https://siat.stat.uz/api/sdmx/${id}/table/`);
	const row = rows.find(pick) ?? rows[0];
	return row.data.map((x) => {
		const [k, v] = Object.entries(x)[0];
		return { key: k, value: v == null || v === '' ? null : +v };
	});
}
const monthKey = (k) => k.replace('-M', '-'); // 2026-M11 → 2026-11

/** нарастающий итог с начала года → значения за месяц */
function decumulate(rows, scale) {
	const out = [];
	for (let i = 0; i < rows.length; i++) {
		const { key, value } = rows[i];
		if (value == null) continue;
		const prev = rows[i - 1];
		const sameYear = prev && prev.key.slice(0, 4) === key.slice(0, 4);
		if (key.endsWith('-M01')) out.push({ period: monthKey(key), value: +(value / scale).toFixed(3) });
		else if (sameYear && prev.value != null) out.push({ period: monthKey(key), value: +((value - prev.value) / scale).toFixed(3) });
	}
	return out.map((p) => ({ ...p, status: 'final', published: null }));
}

async function siatCpi() {
	const rows = await siatRow(4689, (r) => r.code === '1' || /Сводный/.test(r.name_ru));
	const pts = rows.filter((r) => r.value != null).map((r) => ({ period: monthKey(r.key), value: +(r.value - 100).toFixed(1), status: 'final', published: null }));
	const n = await saveSeries('cpi_yoy', { unit: '%', frequency: 'monthly', source: STAT(4689), note: 'ИПЦ по КИПЦ-2018 к соответствующему месяцу прошлого года, минус 100' }, pts);
	return `${n} мес., последнее ${pts.at(-1).period} = ${pts.at(-1).value}%`;
}

async function siatTrade() {
	const uz = (r) => /Узбекистан/.test(r.name_ru);
	const ex = decumulate(await siatRow(1141, uz), 1000);
	const im = decumulate(await siatRow(1166, uz), 1000);
	const meta = (id, note) => ({ unit: 'млрд $', frequency: 'monthly', source: STAT(id), note });
	const a = await saveSeries('exports', meta(1141, 'Экспорт товаров в ценах FOB; месячные значения = разность нарастающих итогов'), ex);
	const b = await saveSeries('imports', meta(1166, 'Импорт товаров в ценах CIF; месячные значения = разность нарастающих итогов'), im);
	const imBy = new Map(im.map((p) => [p.period, p.value]));
	const bal = ex.filter((p) => imBy.has(p.period)).map((p) => ({ ...p, value: +(p.value - imBy.get(p.period)).toFixed(3) }));
	const c = await saveSeries('trade_balance', meta('1141 − 1166', 'Экспорт товаров минус импорт товаров'), bal);
	return `экспорт ${a}, импорт ${b}, сальдо ${c} мес.`;
}

/** Структура экспорта по разделам МСТК (товары + услуги), нарастающим итогом с начала года, млн $ */
async function siatExportStructure() {
	const rows = await get('https://siat.stat.uz/api/sdmx/3082/table/');
	const val = (r, key) => {
		const x = r.data.find((d) => key in d);
		const v = x?.[key];
		return v == null || v === '' ? null : +v;
	};
	const keys = rows[0].data.map((d) => Object.keys(d)[0]).filter((k) => rows.every((r) => val(r, k) != null));
	const key = keys.at(-1);
	if (!key) throw new Error('нет значений');
	const [y, m] = key.split('-M');
	const prevKey = `${+y - 1}-M${m}`;
	const items = rows.map((r) => ({ code: String(r.code), name_ru: r.name_ru, value: +val(r, key).toFixed(1), prev: val(r, prevKey) })).sort((a, b) => b.value - a.value);
	const total = items.reduce((s, i) => s + i.value, 0);
	await writeJson(path.join(STRUCT, 'exports.json'), { id: 'exports', unit: 'млн $', period: monthKey(key), months: +m, basis: 'нарастающим итогом с начала года', classifier: 'МСТК-2008 (SITC Rev. 4), разделы; 99 — услуги', source: STAT(3082), retrieved_at: RETRIEVED, total: +total.toFixed(1), items });
	return `${monthKey(key)}: ${items.length} разделов, всего ${(total / 1000).toFixed(1)} млрд долл.`;
}

async function siatRetail() {
	const pts = decumulate(await siatRow(2699, (r) => /Республика Узбекистан/.test(r.name_ru)), 1e6);
	const n = await saveSeries('retail', { unit: 'трлн сум', frequency: 'monthly', source: STAT(2699), note: 'Объём розничной торговли; месячные значения = разность нарастающих итогов' }, pts);
	return `${n} мес.`;
}

// ---------- Всемирный банк: годовые ряды ----------
const COUNTRIES = ['UZB', 'KAZ', 'RUS', 'TJK', 'KGZ', 'TKM'];
async function wb(code, countries) {
	const res = await get(`https://api.worldbank.org/v2/country/${countries.join(';')}/indicator/${code}?format=json&date=2016:2030&per_page=1000`);
	if (!Array.isArray(res) || !res[1]) throw new Error('пустой ответ');
	const by = {};
	for (const r of res[1]) if (r.value != null) (by[r.countryiso3code] ??= []).push({ period: r.date, value: r.value });
	return { by, updated: res[0]?.lastupdated ?? null };
}
const WBSRC = (code) => ({ name: 'Всемирный банк, World Development Indicators', url: `https://data.worldbank.org/indicator/${code}?locations=UZ`, code });

async function worldBank() {
	const out = [];
	const series = [
		['external_debt', 'DT.DOD.DECT.CD', 'млрд $', 1e9, 2],
		['monetization', 'FM.LBL.BMNY.GD.ZS', '% ВВП', 1, 1]
	];
	for (const [id, code, unit, scale, dec] of series) {
		try {
			const { by, updated } = await wb(code, ['UZB']);
			const pts = (by.UZB ?? []).map((p) => ({ period: p.period, value: +(p.value / scale).toFixed(dec), status: 'final', published: updated }));
			if (!pts.length) throw new Error('нет значений');
			out.push(`${id} ${await saveSeries(id, { unit, frequency: 'annual', source: WBSRC(code) }, pts)} лет`);
		} catch (e) {
			out.push(`${id} ОШИБКА ${e.message}`);
			await markStale(id);
		}
	}
	// сравнение с соседями: инфляция, годовая
	try {
		const { by, updated } = await wb('FP.CPI.TOTL.ZG', COUNTRIES);
		const peers = {};
		for (const c of COUNTRIES)
			peers[c] = (by[c] ?? []).map((p) => ({ period: p.period, value: +p.value.toFixed(1), status: 'final', published: updated })).sort((a, b) => a.period.localeCompare(b.period));
		await writeJson(path.join(PEERS, 'cpi_annual.json'), { id: 'cpi_annual', unit: '%', frequency: 'annual', source: WBSRC('FP.CPI.TOTL.ZG'), retrieved_at: RETRIEVED, countries: peers });
		out.push(`соседи: ${Object.entries(peers).map(([c, p]) => `${c} ${p.at(-1)?.period ?? '—'}`).join(', ')}`);
	} catch (e) {
		out.push('соседи ОШИБКА ' + e.message);
	}
	return out.join('; ');
}

// ---------- календарь: заседания ЦБ по ставке ----------
async function calendar() {
	const html = await get('https://cbu.uz/ru/monetary-policy/refinancing-rate/schedule-of-meetings/', 'text');
	const text = html.replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ');
	const m = text.match(/В\s+(\d{4})\s+году заседания[\s\S]*?графику:([\s\S]*?)По итогам/);
	if (!m) throw new Error('не найден график');
	const year = m[1];
	const MONTHS = { января: '01', февраля: '02', марта: '03', апреля: '04', мая: '05', июня: '06', июля: '07', августа: '08', сентября: '09', октября: '10', ноября: '11', декабря: '12' };
	const dates = [...m[2].matchAll(/(\d{1,2})\s+([а-я]+)/g)].map(([, d, mon]) => `${year}-${MONTHS[mon]}-${d.padStart(2, '0')}`).filter((d) => !d.includes('undefined'));
	await writeJson(path.join(DATA, 'calendar.json'), {
		retrieved_at: RETRIEVED,
		source: 'https://cbu.uz/ru/monetary-policy/refinancing-rate/schedule-of-meetings/',
		events: dates.map((date) => ({ date, kind: 'policy_meeting', who: 'cbu' }))
	});
	return `${dates.length} заседаний в ${year}`;
}

// ---------- запуск ----------
const JOBS = { cbuRates, policyRate, cbuM2, cbuReserves, cbuBanks, openinfoOilGas, cbuGold, uzse, siatCpi, siatTrade, siatExportStructure, siatRetail, worldBank, calendar };
const STALE_ON_FAIL = { cbuRates: Object.values(RATES), policyRate: ['policy_rate'], cbuM2: ['m2'], cbuReserves: ['reserves'], cbuBanks: ['bank_assets', 'bank_loans', 'bank_deposits', 'bank_capital', 'bank_npl', 'bank_car', 'bank_roe'], cbuGold: ['gold'], uzse: ['uzse_index'], siatCpi: ['cpi_yoy'], siatTrade: ['exports', 'imports', 'trade_balance'], siatRetail: ['retail'] };
const only = process.argv.slice(2);
const report = { retrieved_at: RETRIEVED, sources: {} };
const prev = await readJson(path.join(DATA, 'build.json'), { sources: {} });
for (const [name, fn] of Object.entries(JOBS)) {
	if (only.length && !only.includes(name)) {
		report.sources[name] = prev.sources?.[name] ?? null;
		continue;
	}
	const t0 = Date.now();
	try {
		const msg = await fn();
		report.sources[name] = { ok: true, message: msg, at: RETRIEVED };
		console.log(`✓ ${name} (${((Date.now() - t0) / 1000).toFixed(1)} с): ${msg}`);
	} catch (e) {
		report.sources[name] = { ok: false, message: e.message, at: RETRIEVED, last_ok: prev.sources?.[name]?.ok ? prev.sources[name].at : prev.sources?.[name]?.last_ok ?? null };
		for (const id of STALE_ON_FAIL[name] ?? []) await markStale(id);
		console.error(`✗ ${name}: ${e.message}`);
	}
}
await writeJson(path.join(DATA, 'build.json'), report);
if (!existsSync(path.join(SERIES, 'usd_uzs.json'))) process.exitCode = 1;
