// Реальные данные: читаются из site/data/, которые собирает collectors/collect.mjs.
// Файлы встраиваются в сборку, поэтому сайт остаётся статическим и работает без сервера.
import type { Country } from './catalog.ts';
import build from '../../../data/build.json';
import calendar from '../../../data/calendar.json';
import cpiPeers from '../../../data/peers/cpi_annual.json';
import rateDecisions from '../../../data/policy_rate_decisions.json';

export const MOCK = false;

export type Status = 'final' | 'preliminary' | 'revised';
export interface Point {
	period: string;
	value: number | null;
	status: Status;
	published: string | null; // null — источник не сообщает дату публикации
	vintages?: { value: number; published: string | null }[];
}
interface SeriesFile {
	id: string;
	unit: string;
	frequency: string;
	status: 'ok' | 'stale';
	retrieved_at: string;
	note?: string;
	source: { name: string; url: string; dataset?: number | string; code?: string };
	points: Point[];
}

const FILES = import.meta.glob<SeriesFile>('../../../data/series/*.json', { eager: true, import: 'default' });
const BY_FILE: Record<string, SeriesFile> = Object.fromEntries(Object.values(FILES).map((f) => [f.id, f]));

/** Когда данные последний раз собирались */
export const DATA_AS_OF: string = build.retrieved_at;
export const TODAY: string = DATA_AS_OF.slice(0, 10);

export const hasSeries = (id: string) => !!BY_FILE[id]?.points?.length;

export function series(id: string): Point[] | null {
	return BY_FILE[id]?.points ?? null;
}

export function seriesMeta(id: string) {
	const f = BY_FILE[id];
	return f ? { status: f.status, note: f.note, source: f.source, retrieved: f.retrieved_at } : null;
}

/** Годовая инфляция по странам (Всемирный банк) — для сравнения с соседями */
export const PEERS_CPI = cpiPeers as unknown as { source: { name: string; url: string }; countries: Record<Country, Point[]> };

/** Ближайшие заседания ЦБ по ставке (официальный график) */
export const CALENDAR: { date: string; kind: string; who: string }[] = calendar.events.filter((e) => e.date >= TODAY);
export const CALENDAR_SOURCE: string = calendar.source;

/** Решения ЦБ по основной ставке: с какой даты действует значение */
export const RATE_DECISIONS: { from: string; value: number; source: string }[] = rateDecisions.decisions;

/** Структуры (доли): резервы ЦБ по видам активов, экспорт по разделам МСТК */
export interface Structure {
	id: string;
	unit: string;
	period: string;
	months?: number;
	total?: number;
	source: { name: string; url: string; dataset?: number | string; file?: string };
	retrieved_at: string;
	items: { key?: string; code?: string; name_ru?: string; value: number; prev?: number | null }[];
}
const STRUCT_FILES = import.meta.glob<Structure>('../../../data/structures/*.json', { eager: true, import: 'default' });
const STRUCTS: Record<string, Structure> = Object.fromEntries(Object.values(STRUCT_FILES).map((f) => [f.id, f]));
export const structure = (id: string): Structure | null => STRUCTS[id] ?? null;
