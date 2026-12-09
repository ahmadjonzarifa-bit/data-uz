// Форматирование для админки: числа по-русски, время по Ташкенту
const TZ = 'Asia/Tashkent';
export const num = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString('ru-RU'));
export const time = (iso: string) => new Date(iso).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const dur = (ms: number) => {
	const s = Math.round(ms / 1000);
	return s < 60 ? `${s} с` : `${Math.floor(s / 60)} мин ${s % 60} с`;
};
const COUNTRY = new Intl.DisplayNames(['ru'], { type: 'region' });
export const country = (code: string | null) => {
	if (!code) return '';
	try {
		return COUNTRY.of(code) ?? code;
	} catch {
		return code;
	}
};
export const DEVICE: Record<string, string> = { desktop: 'Компьютер', mobile: 'Телефон', tablet: 'Планшет' };
