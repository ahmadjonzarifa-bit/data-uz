// Разделы админки (PLAN.md, V.6). ready — раздел уже сделан; step — на каком шаге плана появится.
export interface Section {
	slug: string;
	title: string;
	group: string;
	ready: boolean;
	step?: number;
	hint: string;
}

export const SECTIONS: Section[] = [
	{ slug: '', title: 'Сейчас', group: '', ready: true, hint: 'Кто на сайте прямо сейчас и лента событий' },
	{ slug: 'overview', title: 'Сводка', group: 'Отчёты', ready: false, step: 2, hint: 'Посетители, визиты, просмотры, время, отказы' },
	{ slug: 'sources', title: 'Источники', group: 'Аудитория', ready: false, step: 2, hint: 'Откуда приходят: поиск, Telegram, сайты, UTM' },
	{ slug: 'geo', title: 'География', group: 'Аудитория', ready: false, step: 2, hint: 'Страны и города' },
	{ slug: 'devices', title: 'Устройства', group: 'Аудитория', ready: false, step: 2, hint: 'Телефон, планшет, компьютер; системы и браузеры' },
	{ slug: 'content', title: 'Контент', group: 'Поведение', ready: false, step: 3, hint: 'Какие страницы и показатели смотрят' },
	{ slug: 'actions', title: 'Действия', group: 'Поведение', ready: false, step: 3, hint: 'Что нажимают и что нет; тепловые карты' },
	{ slug: 'funnels', title: 'Воронки', group: 'Поведение', ready: false, step: 4, hint: 'Где теряем посетителей' },
	{ slug: 'search', title: 'Поиск', group: 'Поведение', ready: false, step: 3, hint: 'Что ищут, включая запросы без результата' },
	{ slug: 'quality', title: 'Качество', group: 'Техника', ready: false, step: 3, hint: 'Ошибки, скорость загрузки, 404' },
	{ slug: 'feedback', title: 'Обратная связь', group: 'Кастдев', ready: false, step: 4, hint: 'Ответы опроса и контакты для интервью' },
	{ slug: 'users', title: 'Пользователи', group: 'Позже', ready: false, hint: 'Профили после входа через Google' },
	{ slug: 'telegram', title: 'Telegram', group: 'Позже', ready: false, hint: 'Канал и бот' }
];
