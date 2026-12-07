// Состояние интерфейса: тема, язык, поиск, формат цитаты. Сохраняется в localStorage.
export type CiteFormat = 'text' | 'gost' | 'apa';
export type Theme = 'light' | 'dark';
import { i18n, LANGS, type Lang } from './i18n.svelte.ts';

const KEY = 'data-uz:ui';

class UI {
	palette = $state(false);
	citeFormat = $state<CiteFormat>('text');
	theme = $state<Theme>('light');

	load() {
		this.theme = (document.documentElement.dataset.theme as Theme) ?? 'light';
		try {
			const s = JSON.parse(localStorage.getItem(KEY) ?? '{}');
			if (s.citeFormat) this.citeFormat = s.citeFormat;
			if (LANGS.some((l) => l.value === s.lang)) this.setLang(s.lang);
		} catch {
			/* пусто */
		}
	}

	save() {
		localStorage.setItem(KEY, JSON.stringify({ citeFormat: this.citeFormat, theme: this.theme, lang: i18n.lang }));
	}

	setLang(l: Lang) {
		i18n.lang = l;
		document.documentElement.lang = LANGS.find((x) => x.value === l)!.html;
	}

	toggleTheme() {
		this.theme = this.theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = this.theme;
	}
}

export const ui = new UI();
