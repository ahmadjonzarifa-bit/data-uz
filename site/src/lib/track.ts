// Обезличенная аналитика data.uz (PLAN.md, часть V; страница «Что мы собираем» — /privacy).
// Без cookie и без постоянного идентификатора: визит живёт в sessionStorage вкладки (30 минут без действий —
// новый визит), суточный ключ посетителя считает сервер, IP не хранится. Ничего из введённого текста,
// кроме поисковых запросов по показателям, не отправляется.
import { i18n } from './i18n.svelte.ts';
import { ui } from './state.svelte.ts';

const ENDPOINT = 'https://data-uz-admin.vercel.app/api/collect';
const IDLE = 30 * 60e3;

let enabled = false;
let base = '';
let session = '';
let page = { path: '', title: '', since: 0, engaged: 0, visibleSince: 0, maxScroll: 0 };
let firstView = true;

function sessionId() {
	try {
		const raw = sessionStorage.getItem('duz:s');
		const s = raw ? (JSON.parse(raw) as { id: string; at: number }) : null;
		const id = s && Date.now() - s.at < IDLE ? s.id : crypto.randomUUID().replace(/-/g, '').slice(0, 20);
		sessionStorage.setItem('duz:s', JSON.stringify({ id, at: Date.now() }));
		return id;
	} catch {
		return session || Math.random().toString(36).slice(2, 14);
	}
}

const strip = (p: string) => (base && p.startsWith(base) ? p.slice(base.length) || '/' : p);

function common() {
	return {
		session: (session = sessionId()),
		path: page.path,
		title: page.title,
		host: location.host,
		screen_w: screen.width,
		screen_h: screen.height,
		viewport_w: innerWidth,
		lang: navigator.language,
		site_lang: i18n.lang,
		theme: ui.theme
	};
}

function send(e: Record<string, unknown>) {
	if (!enabled) return;
	const body = JSON.stringify(e);
	try {
		if (navigator.sendBeacon?.(ENDPOINT, body)) return;
	} catch {
		/* ниже — запасной путь */
	}
	fetch(ENDPOINT, { method: 'POST', body, keepalive: true, mode: 'cors', headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}

/** действие с именем: track('excel', { id: 'cpi_yoy' }) */
export function track(name: string, props: Record<string, unknown> = {}, type = 'custom') {
	send({ ...common(), type, name, props });
}

function scrollPct() {
	const h = document.documentElement.scrollHeight - innerHeight;
	return h > 0 ? Math.min(100, Math.round((scrollY / h) * 100)) : 100;
}

function flushLeave() {
	if (!page.path) return;
	if (page.visibleSince) page.engaged += Date.now() - page.visibleSince;
	page.visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;
	if (page.engaged < 300) return;
	send({ ...common(), type: 'leave', props: { engaged: page.engaged, scroll: page.maxScroll, total: Date.now() - page.since } });
	page.engaged = 0;
}

/** просмотр страницы — вызывается при каждом переходе (в том числе внутри сайта) */
export function pageview(pathname: string, search: string) {
	if (!enabled) return;
	const prev = page.path;
	flushLeave();
	page = { path: strip(pathname), title: document.title, since: Date.now(), engaged: 0, visibleSince: Date.now(), maxScroll: scrollPct() };
	const q = new URLSearchParams(search);
	const utm = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map((k) => [k, q.get(k) ?? undefined]));
	send({
		...common(),
		type: 'pageview',
		referrer: firstView ? document.referrer || undefined : location.origin + base + prev,
		...utm,
		props: { first: firstView }
	});
	firstView = false;
}

/** имя элемента для отчёта «Действия»: data-track, переключатели — «группа: значение», иначе подпись */
function nameOf(el: HTMLElement) {
	if (el.dataset.track) return el.dataset.track;
	if (el.getAttribute('role') === 'radio') {
		const g = el.closest<HTMLElement>('[role="radiogroup"]');
		return `${g?.dataset.track ?? g?.getAttribute('aria-label') ?? 'switch'}: ${el.dataset.value ?? el.textContent?.trim()}`;
	}
	const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
	return text.slice(0, 80) || el.tagName.toLowerCase();
}

function onClick(e: MouseEvent) {
	const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-track], a, button, [role="radio"], summary, input[type="checkbox"], .board.link, .cell');
	if (!el) return;
	const a = el.closest('a');
	const href = a?.getAttribute('href') ?? undefined;
	const doc = document.documentElement;
	send({
		...common(),
		type: 'click',
		name: nameOf(el),
		props: {
			tag: el.tagName.toLowerCase(),
			href: href && /^https?:/.test(href) && !href.includes(location.host) ? href.slice(0, 200) : href ? strip(href) : undefined,
			// для тепловой карты: x — доля ширины страницы, y — пиксели от верха; h — высота страницы
			x: Math.round((e.pageX / doc.scrollWidth) * 1000) / 1000,
			y: Math.round(e.pageY),
			h: doc.scrollHeight,
			vw: innerWidth
		}
	});
}

let searchTimer: ReturnType<typeof setTimeout> | undefined;
/** поисковый запрос по показателям — с задержкой, чтобы не слать каждую букву */
export function trackSearch(q: string, results: number) {
	clearTimeout(searchTimer);
	const s = q.trim();
	if (s.length < 2) return;
	searchTimer = setTimeout(() => track('search', { q: s.slice(0, 100), results }, 'search'), 1200);
}

export function initTracking(basePath: string) {
	if (enabled || typeof window === 'undefined') return;
	// не считаем разработку на этом компьютере и автоматические браузеры
	if (/^(localhost|127\.|\[::1\])/.test(location.hostname) || navigator.webdriver) return;
	enabled = true;
	base = basePath;

	addEventListener('click', onClick, { capture: true, passive: true });
	addEventListener('scroll', () => (page.maxScroll = Math.max(page.maxScroll, scrollPct())), { passive: true });
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') flushLeave();
		else page.visibleSince = Date.now();
	});
	addEventListener('pagehide', flushLeave);
	addEventListener('error', (e) => track('js_error', { message: String(e.message).slice(0, 300), source: e.filename?.slice(-120), line: e.lineno }, 'error'));
	addEventListener('unhandledrejection', (e) => track('promise_error', { message: String(e.reason?.message ?? e.reason).slice(0, 300) }, 'error'));
	const perf = () =>
		setTimeout(() => {
			const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
			if (nav) track('load', { load: Math.round(nav.loadEventEnd || nav.duration), ttfb: Math.round(nav.responseStart), dom: Math.round(nav.domContentLoadedEventEnd) }, 'perf');
		}, 0);
	if (document.readyState === 'complete') perf();
	else addEventListener('load', perf, { once: true });
}
