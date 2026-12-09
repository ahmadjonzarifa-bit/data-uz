// Приёмник событий с сайта data.uz.
// Что делает: проверяет, что запрос с нашего сайта; отсеивает роботов; определяет устройство,
// страну и город; вместо IP считает суточный обезличенный ключ посетителя; записывает в Supabase.
// IP-адрес нигде не сохраняется — он используется только в момент запроса для ключа и города.
import { createHash } from 'node:crypto';
// значения из Vercel → Environment Variables (на сервере читаются во время запроса)
const env = process.env;
const pub = process.env;
import type { RequestHandler } from './$types';

const ORIGINS = ['https://data-uz.vercel.app', 'https://ahmadjonzarifa-bit.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const TYPES = new Set(['pageview', 'leave', 'click', 'search', 'error', 'perf', 'custom']);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|telegrambot|whatsapp|curl|wget|python|node-fetch|axios|go-http|httpclient|monitor|uptime/i;

const cors = (origin: string | null) => ({
	'Access-Control-Allow-Origin': origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
	Vary: 'Origin'
});

export const OPTIONS: RequestHandler = ({ request }) => new Response(null, { status: 204, headers: cors(request.headers.get('origin')) });

const str = (v: unknown, max = 200) => (typeof v === 'string' && v.length ? v.slice(0, max) : null);
const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null);

function parseUA(ua: string) {
	const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ? 'tablet' : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'mobile' : 'desktop';
	const os = /Windows/i.test(ua) ? 'Windows' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' : /Linux/i.test(ua) ? 'Linux' : 'Другая';
	const browser = /YaBrowser/i.test(ua) ? 'Яндекс Браузер' : /Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Telegram/i.test(ua) ? 'Telegram' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Другой';
	return { device, os, browser };
}

/** суточный ключ: один и тот же человек сегодня — одна запись; завтра — другая, связать дни нельзя */
function visitorKey(ip: string, ua: string, host: string) {
	const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // сутки по Ташкенту
	return createHash('sha256').update(`${env.VISITOR_SALT ?? ''}|${day}|${ip}|${ua}|${host}`).digest('hex').slice(0, 16);
}

function refHost(referrer: string | null, host: string) {
	if (!referrer) return null;
	try {
		const h = new URL(referrer).hostname.replace(/^www\./, '');
		return h === host.replace(/^www\./, '') ? null : h; // переходы внутри сайта — не источник
	} catch {
		return null;
	}
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const origin = request.headers.get('origin');
	const headers = cors(origin);
	if (!origin || !ORIGINS.includes(origin)) return new Response(null, { status: 403, headers });

	const ua = request.headers.get('user-agent') ?? '';
	if (!ua || BOT.test(ua)) return new Response(null, { status: 204, headers });

	const url = pub.PUBLIC_SUPABASE_URL;
	const key = pub.PUBLIC_SUPABASE_KEY;
	if (!url || !key) return new Response('not configured', { status: 503, headers });

	let body: { events?: unknown[] } & Record<string, unknown>;
	try {
		const text = await request.text();
		if (text.length > 64_000) return new Response(null, { status: 413, headers });
		body = JSON.parse(text);
	} catch {
		return new Response(null, { status: 400, headers });
	}
	const list = (Array.isArray(body.events) ? body.events : [body]).slice(0, 25) as Record<string, unknown>[];

	const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || getClientAddress();
	const dec = (h: string) => {
		const v = request.headers.get(h);
		try {
			return v ? decodeURIComponent(v) : null;
		} catch {
			return v;
		}
	};
	const geo = { country: dec('x-vercel-ip-country'), region: dec('x-vercel-ip-country-region'), city: dec('x-vercel-ip-city') };
	const { device, os, browser } = parseUA(ua);

	const rows = list
		.filter((e) => typeof e === 'object' && e && TYPES.has(e.type as string) && typeof e.path === 'string' && typeof e.session === 'string')
		.map((e) => {
			const host = str(e.host, 100) ?? '';
			const referrer = str(e.referrer, 500);
			const props = e.props && typeof e.props === 'object' ? e.props : {};
			return {
				type: e.type,
				name: str(e.name),
				path: str(e.path, 500),
				title: str(e.title, 300),
				props: JSON.stringify(props).length < 6000 ? props : {},
				visitor: visitorKey(ip, ua, host),
				session: str(e.session, 64),
				referrer,
				ref_host: refHost(referrer, host),
				utm_source: str(e.utm_source, 100),
				utm_medium: str(e.utm_medium, 100),
				utm_campaign: str(e.utm_campaign, 100),
				utm_content: str(e.utm_content, 100),
				utm_term: str(e.utm_term, 100),
				device,
				os,
				browser,
				screen_w: int(e.screen_w),
				screen_h: int(e.screen_h),
				viewport_w: int(e.viewport_w),
				lang: str(e.lang, 20),
				site_lang: str(e.site_lang, 5),
				theme: str(e.theme, 10),
				...geo,
				host
			};
		});
	if (!rows.length) return new Response(null, { status: 204, headers });

	const res = await fetch(`${url}/rest/v1/events`, {
		method: 'POST',
		headers: {
			apikey: key,
			...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}), // старый формат ключа — JWT
			'Content-Type': 'application/json',
			Prefer: 'return=minimal'
		},
		body: JSON.stringify(rows)
	});
	if (!res.ok) {
		console.error('supabase insert failed', res.status, (await res.text()).slice(0, 300));
		return new Response(null, { status: 502, headers });
	}
	return new Response(null, { status: 204, headers });
};
