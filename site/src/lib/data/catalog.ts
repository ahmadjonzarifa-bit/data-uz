// Каталог показателей и источников. На этапе 2 переедет в config/catalog.yaml.
// Тексты — на русском; переводы на английский и узбекский подключаются через localize() внизу файла.
import { localize } from '../i18n.svelte.ts';
import { COUNTRY_TR, EVENT_TR, IND_TR, RU_CODES, SOURCE_TR, THEME_TR } from './catalog.i18n.ts';
import { hasSeries } from './store.ts';

export type Freq = 'daily' | 'monthly' | 'quarterly' | 'annual';
export type Direction = 'higher_better' | 'lower_better' | 'neutral';
export type ChangeUnit = 'pct' | 'pp' | 'abs';
export type ThemeId = 'money' | 'fx' | 'external' | 'government' | 'markets' | 'banks';
export type Country = 'UZB' | 'KAZ' | 'RUS' | 'TJK' | 'KGZ' | 'TKM';

export interface Source {
	id: string;
	name: string;
	short: string;
	url: string;
}

export interface Indicator {
	id: string;
	name: string;
	short: string; // заголовок плитки: «Инфляция, % г/г»
	code?: string; // короткий код для бегущей строки
	theme: ThemeId;
	unit: string;
	freq: Freq;
	freqLabel: string;
	direction: Direction;
	changeUnit: ChangeUnit;
	decimals: number;
	source: Source;
	definition: string;
	howToRead: string;
	context?: string;
	related: string[];
	derived?: string; // формула, если показатель расчётный
	peers?: boolean;
	yoy?: boolean; // доступно преобразование г/г
	sector?: string; // раздел «Отрасли и компании»: показатель живёт на странице отрасли, не на главной
	secondary?: boolean; // не выводится на главной (бегущая строка, плитки): только в таблице, поиске и на своей странице
}

export const SOURCES: Record<string, Source> = {
	cbu: {
		id: 'cbu',
		name: 'Центральный банк Республики Узбекистан',
		short: 'ЦБ РУз',
		url: 'https://cbu.uz/ru/'
	},
	stat: {
		id: 'stat',
		name: 'Агентство статистики при Президенте Республики Узбекистан',
		short: 'Статагентство',
		url: 'https://siat.stat.uz/'
	},
	mf: {
		id: 'mf',
		name: 'Министерство экономики и финансов Республики Узбекистан',
		short: 'Минэкономфин',
		url: 'https://mf.uz/'
	},
	wb: {
		id: 'wb',
		name: 'Всемирный банк, World Development Indicators',
		short: 'Всемирный банк',
		url: 'https://data.worldbank.org/country/uzbekistan'
	},
	uzse: {
		id: 'uzse',
		name: 'Республиканская фондовая биржа «Тошкент»',
		short: 'UZSE',
		url: 'https://uzse.uz/'
	}
};

export const THEMES: { id: ThemeId; name: string }[] = [
	{ id: 'money', name: 'Деньги и цены' },
	{ id: 'fx', name: 'Валюта и резервы' },
	{ id: 'external', name: 'Внешний сектор' },
	{ id: 'government', name: 'Государство' },
	{ id: 'markets', name: 'Рынки и потребление' },
	{ id: 'banks', name: 'Банки' }
];

export const COUNTRIES: Record<Country, { name: string; color: string }> = {
	UZB: { name: 'Узбекистан', color: 'var(--c-uzb)' },
	KAZ: { name: 'Казахстан', color: 'var(--c-kaz)' },
	RUS: { name: 'Россия', color: 'var(--c-rus)' },
	TJK: { name: 'Таджикистан', color: 'var(--c-tjk)' },
	KGZ: { name: 'Кыргызстан', color: 'var(--c-kgz)' },
	TKM: { name: 'Туркменистан', color: 'var(--c-tkm)' }
};

// Цвета стран в hex — для ECharts, который не читает CSS-переменные
export const COUNTRY_HEX: Record<Country, string> = {
	UZB: '#00918D',
	KAZ: '#B5780F',
	RUS: '#3B5BA5',
	TJK: '#C4553D',
	KGZ: '#8E4AA3',
	TKM: '#6A8A1F'
};

const ALL: Indicator[] = [
	{
		id: 'cpi_yoy',
		name: 'Инфляция',
		short: 'Инфляция, % г/г',
		theme: 'money',
		unit: '%',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'lower_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.stat,
		definition:
			'Рост индекса потребительских цен за 12 месяцев: насколько подорожала типичная корзина товаров и услуг по сравнению с тем же месяцем прошлого года.',
		howToRead:
			'Снижение инфляции расширяет пространство для смягчения денежно-кредитной политики. Значение сравнивают с целью ЦБ и с реальной ставкой.',
		context: 'Целевой ориентир ЦБ РУз по инфляции — 5%.',
		related: ['policy_rate', 'usd_uzs', 'retail'],
		peers: true
	},
	{
		id: 'policy_rate',
		name: 'Основная ставка ЦБ',
		short: 'Основная ставка, %',
		theme: 'money',
		unit: '%',
		freq: 'monthly',
		freqLabel: 'по решению ЦБ, ~8 раз в год',
		direction: 'neutral',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.cbu,
		definition:
			'Ставка, по которой ЦБ предоставляет и изымает ликвидность у банков. Главный инструмент денежно-кредитной политики.',
		howToRead:
			'Смотрят на реальную ставку — основная ставка минус инфляция. Положительная реальная ставка означает жёсткую политику.',
		related: ['cpi_yoy', 'usd_uzs', 'monetization'],
		peers: true
	},
	{
		id: 'm2',
		name: 'Денежная масса M2',
		short: 'M2, трлн сум',
		theme: 'money',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Широкая денежная масса: наличные вне банков, переводные, сберегательные и срочные депозиты в национальной и иностранной валюте (методика МВФ). Остаток на конец месяца.',
		howToRead: 'Темп роста M2 сравнивают с ростом номинального ВВП: опережающий рост — фактор инфляции.',
		related: ['monetization', 'cpi_yoy', 'policy_rate'],
		yoy: true
	},
	{
		id: 'monetization',
		name: 'Монетизация экономики',
		short: 'Монетизация, % ВВП',
		theme: 'money',
		unit: '% ВВП',
		freq: 'annual',
		freqLabel: 'ежегодно',
		direction: 'higher_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.wb,
		definition: 'Широкая денежная масса в процентах к ВВП (методика Всемирного банка): насколько экономика обеспечена деньгами.',
		howToRead: 'Низкая монетизация ограничивает кредит и инвестиции. В литературе по экономической безопасности ориентир — около 50%.',
		related: ['policy_rate', 'cpi_yoy']
	},
	{
		id: 'usd_uzs',
		name: 'Курс доллара США',
		short: 'Курс USD/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'lower_better',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к доллару США, устанавливаемый ЦБ РУз.',
		howToRead: 'Плавное ослабление в пределах инфляционного дифференциала — норма; резкие движения — сигнал давления на платёжный баланс.',
		related: ['rub_uzs', 'reserves', 'cpi_yoy']
	},
	{
		id: 'rub_uzs',
		name: 'Курс российского рубля',
		short: 'Курс RUB/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к российскому рублю.',
		howToRead: 'Важен для денежных переводов и торговли с Россией — главным партнёром Узбекистана.',
		related: ['usd_uzs', 'exports']
	},
	{
		id: 'eur_uzs',
		name: 'Курс евро',
		short: 'Курс EUR/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к евро, устанавливаемый ЦБ РУз.',
		howToRead: 'Евро — валюта расчётов с Евросоюзом; EUR/UZS во многом повторяет движение EUR/USD на мировом рынке.',
		related: ['usd_uzs', 'gbp_uzs', 'chf_uzs'],
		secondary: true
	},
	{
		id: 'gbp_uzs',
		name: 'Курс фунта стерлингов',
		short: 'Курс GBP/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к фунту стерлингов, устанавливаемый ЦБ РУз.',
		howToRead: 'Определяется в основном курсом GBP/USD на мировом рынке.',
		related: ['eur_uzs', 'usd_uzs'],
		secondary: true
	},
	{
		id: 'jpy_uzs',
		name: 'Курс японской иены',
		short: 'Курс JPY/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к японской иене (сумов за 1 иену), устанавливаемый ЦБ РУз.',
		howToRead: 'Отражает курс USD/JPY на мировом рынке.',
		related: ['cny_uzs', 'usd_uzs'],
		secondary: true
	},
	{
		id: 'chf_uzs',
		name: 'Курс швейцарского франка',
		short: 'Курс CHF/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к швейцарскому франку, устанавливаемый ЦБ РУз.',
		howToRead: 'Франк — традиционная «защитная» валюта: в периоды мировой нестабильности обычно дорожает.',
		related: ['eur_uzs', 'gold'],
		secondary: true
	},
	{
		id: 'cny_uzs',
		name: 'Курс китайского юаня',
		short: 'Курс CNY/UZS, сум',
		theme: 'fx',
		unit: 'сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.cbu,
		definition: 'Официальный курс сума к китайскому юаню, устанавливаемый ЦБ РУз.',
		howToRead: 'Важен для торговли с Китаем — одним из крупнейших торговых партнёров Узбекистана.',
		related: ['usd_uzs', 'imports'],
		secondary: true
	},
	{
		id: 'reserves',
		name: 'Международные резервы',
		short: 'Резервы, млрд $',
		theme: 'fx',
		unit: 'млрд $',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'higher_better',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Официальные резервные активы по шаблону МВФ: монетарное золото, иностранная валюта, СДР и резервная позиция в МВФ. Их контролирует ЦБ и может использовать для поддержки курса и платёжного баланса.',
		howToRead: 'Достаточность оценивают в месяцах импорта: порог — не менее 3 месяцев. Значительная доля резервов Узбекистана — золото.',
		related: ['imports', 'usd_uzs', 'external_debt'],
		yoy: true
	},
	{
		id: 'gold',
		name: 'Цена золота (мерные слитки)',
		short: 'Золото, тыс. сум/г',
		theme: 'fx',
		unit: 'тыс. сум',
		freq: 'daily',
		freqLabel: 'ежедневно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Цена продажи мерного золотого слитка ЦБ РУз в пересчёте на грамм (по слитку 10 г).',
		howToRead: 'Отражает мировую цену золота и курс сума; влияет на стоимость резервов.',
		related: ['reserves', 'usd_uzs']
	},
	{
		id: 'exports',
		name: 'Экспорт товаров',
		short: 'Экспорт, млрд $',
		theme: 'external',
		unit: 'млрд $',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'higher_better',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.stat,
		definition: 'Стоимость товаров, вывезенных за месяц, в ценах FOB. Месячное значение — разность нарастающих итогов, которые публикует Статагентство.',
		howToRead: 'Значительную часть экспорта составляет золото, поэтому ряд волатилен. Сравнивают г/г, а не м/м.',
		related: ['imports', 'trade_balance', 'usd_uzs'],
		yoy: true
	},
	{
		id: 'imports',
		name: 'Импорт товаров',
		short: 'Импорт, млрд $',
		theme: 'external',
		unit: 'млрд $',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.stat,
		definition: 'Стоимость товаров, ввезённых за месяц, в ценах CIF. Месячное значение — разность нарастающих итогов, которые публикует Статагентство.',
		howToRead: 'Рост импорта инвестиционных товаров — признак инвестиционной активности; потребительских — спроса.',
		related: ['exports', 'trade_balance', 'reserves'],
		yoy: true
	},
	{
		id: 'trade_balance',
		name: 'Сальдо торговли товарами',
		short: 'Сальдо торговли, млрд $',
		theme: 'external',
		unit: 'млрд $',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'higher_better',
		changeUnit: 'abs',
		decimals: 2,
		source: SOURCES.stat,
		definition: 'Разница между экспортом и импортом товаров за месяц.',
		howToRead: 'Устойчивый дефицит финансируется переводами, инвестициями и долгом — смотрят вместе с резервами и внешним долгом.',
		related: ['exports', 'imports', 'external_debt'],
		derived: 'экспорт − импорт'
	},
	{
		id: 'external_debt',
		name: 'Внешний долг',
		short: 'Внешний долг, млрд $',
		theme: 'external',
		unit: 'млрд $',
		freq: 'annual',
		freqLabel: 'ежегодно, на конец года',
		direction: 'lower_better',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.wb,
		definition: 'Совокупный внешний долг государства и частного сектора на конец квартала.',
		howToRead: 'Оценивают отношением к ВВП и к экспорту. Ориентир безопасности — 40–60% ВВП.',
		related: ['reserves', 'trade_balance', 'usd_uzs'],
		yoy: true
	},
	{
		id: 'budget_balance',
		name: 'Сальдо государственного бюджета',
		short: 'Сальдо бюджета, % ВВП',
		theme: 'government',
		unit: '% ВВП',
		freq: 'quarterly',
		freqLabel: 'ежеквартально',
		direction: 'higher_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.mf,
		definition: 'Доходы минус расходы консолидированного бюджета с начала года, в процентах к ВВП.',
		howToRead: 'Отрицательное значение — дефицит. Важна не только величина, но и источник финансирования.',
		related: ['external_debt']
	},
	{
		id: 'retail',
		name: 'Розничный товарооборот',
		short: 'Розница, трлн сум',
		theme: 'markets',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно',
		direction: 'higher_better',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.stat,
		definition: 'Оборот розничной торговли за месяц в текущих ценах.',
		howToRead: 'Номинальный рост сравнивают с инфляцией: реальная динамика показывает потребительский спрос.',
		related: ['cpi_yoy', 'm2'],
		yoy: true
	},
	{
		id: 'bank_assets',
		name: 'Активы банковского сектора',
		short: 'Активы банков, трлн сум',
		theme: 'banks',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Совокупные активы всех коммерческих банков Узбекистана.',
		howToRead: 'Рост активов быстрее номинального ВВП означает углубление банковской системы; важна структура — кредиты и ликвидные активы.',
		related: ['bank_loans', 'bank_capital', 'm2'],
		sector: 'banks',
		yoy: true
	},
	{
		id: 'bank_loans',
		name: 'Кредитный портфель банков',
		short: 'Кредиты банков, трлн сум',
		theme: 'banks',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Остаток кредитов, выданных коммерческими банками.',
		howToRead: 'Темп роста кредитов сравнивают с инфляцией и ростом депозитов: быстрый рост без депозитов повышает зависимость от внешнего и государственного фондирования.',
		related: ['bank_deposits', 'bank_npl', 'policy_rate'],
		sector: 'banks',
		yoy: true
	},
	{
		id: 'bank_deposits',
		name: 'Депозиты в банках',
		short: 'Депозиты, трлн сум',
		theme: 'banks',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'neutral',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Остаток депозитов клиентов в коммерческих банках.',
		howToRead: 'Главный источник фондирования банков; если кредитов больше, чем депозитов, кредиты финансируются и из других источников.',
		related: ['bank_loans', 'm2', 'policy_rate'],
		sector: 'banks',
		yoy: true
	},
	{
		id: 'bank_capital',
		name: 'Капитал банков',
		short: 'Капитал банков, трлн сум',
		theme: 'banks',
		unit: 'трлн сум',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'higher_better',
		changeUnit: 'pct',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Собственный капитал коммерческих банков по балансу.',
		howToRead: 'Запас прочности на случай убытков; сравнивают с активами и рисками — см. достаточность капитала.',
		related: ['bank_car', 'bank_roe', 'bank_assets'],
		sector: 'banks',
		yoy: true
	},
	{
		id: 'bank_npl',
		name: 'Проблемные кредиты (NPL)',
		short: 'Доля NPL, %',
		theme: 'banks',
		unit: '%',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'lower_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Доля проблемных кредитов (NPL) в кредитном портфеле коммерческих банков.',
		howToRead: 'Рост доли NPL — сигнал ухудшения качества кредитов; смотрят вместе с темпом роста кредитов: быстрый рост портфеля временно «разбавляет» долю.',
		related: ['bank_loans', 'bank_car', 'policy_rate'],
		sector: 'banks'
	},
	{
		id: 'bank_car',
		name: 'Достаточность капитала банков',
		short: 'Достаточность капитала, %',
		theme: 'banks',
		unit: '%',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'higher_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Коэффициент достаточности регулятивного капитала банковского сектора: капитал к активам, взвешенным по риску.',
		howToRead: 'Показывает запас капитала на рискованные активы; снижение означает, что активы растут быстрее капитала.',
		related: ['bank_capital', 'bank_npl', 'bank_roe'],
		sector: 'banks'
	},
	{
		id: 'bank_roe',
		name: 'Рентабельность капитала банков (ROE)',
		short: 'ROE банков, %',
		theme: 'banks',
		unit: '%',
		freq: 'monthly',
		freqLabel: 'ежемесячно, на конец месяца',
		direction: 'higher_better',
		changeUnit: 'pp',
		decimals: 1,
		source: SOURCES.cbu,
		definition: 'Отношение чистой прибыли к совокупному капиталу банковского сектора по балансу, по данным ЦБ.',
		howToRead: 'Сравнивают с инфляцией и основной ставкой; высокий ROE при растущих проблемных кредитах может означать недооценку рисков.',
		related: ['bank_capital', 'bank_npl', 'policy_rate'],
		sector: 'banks'
	},
	{
		id: 'uzse_index',
		name: 'Индекс биржи «Тошкент» (UPI)',
		short: 'Индекс UPI, пункты',
		theme: 'markets',
		unit: 'п.',
		freq: 'daily',
		freqLabel: 'по торговым дням',
		direction: 'higher_better',
		changeUnit: 'pct',
		decimals: 2,
		source: SOURCES.uzse,
		definition: 'Ценовой индекс акций, торгуемых на Республиканской фондовой бирже «Тошкент». Рассчитывается с 13 июля 2022 года, база — 1000 пунктов.',
		howToRead: 'Рынок узкий, поэтому индекс чувствителен к сделкам с отдельными бумагами.',
		related: ['usd_uzs']
	}
];

// На сайте только показатели, по которым собраны реальные данные; остальные появятся, когда подключим источник
export const INDICATORS: Indicator[] = ALL.filter((i) => hasSeries(i.id));
export const BY_ID: Record<string, Indicator> = Object.fromEntries(INDICATORS.map((i) => [i.id, i]));

export const EVENTS = [
	{
		date: '2017-09-05',
		label: 'либерализация валютного рынка',
		text: 'ЦБ РУз перешёл к рыночному курсообразованию; официальный курс сума изменился почти вдвое.'
	},
	{
		date: '2020-03-15',
		label: 'COVID-19',
		text: 'Первый подтверждённый случай в Узбекистане, введение карантинных ограничений.'
	}
];

// ---------- переводы ----------
for (const s of Object.values(SOURCES)) localize(s, SOURCE_TR[s.id]);
for (const th of THEMES) localize(th, THEME_TR[th.id]);
for (const [c, v] of Object.entries(COUNTRIES)) localize(v, COUNTRY_TR[c]);
EVENTS.forEach((e, i) => localize(e, EVENT_TR[i]));
for (const ind of ALL) {
	ind.code = RU_CODES[ind.id];
	localize(ind, IND_TR[ind.id] as never);
}
