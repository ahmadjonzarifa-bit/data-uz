<script lang="ts">
	// «Что мы собираем»: простым языком, на трёх языках. Должна совпадать с тем, что делает src/lib/track.ts.
	import { homeHref } from '#lib/link.ts';
	import { i18n, t } from '#lib/i18n.svelte.ts';

	const TEXT = {
		ru: {
			title: 'Что мы собираем',
			lead: 'data.uz собирает обезличенную статистику посещений, чтобы понимать, какие данные нужны людям и что на сайте неудобно. Мы не знаем, кто вы.',
			yes: 'Что собираем',
			yesList: [
				'какие страницы открывали и сколько на них пробыли, насколько прокрутили страницу;',
				'на что нажимали: кнопки, переключатели, скачивание Excel, CSV и картинок, копирование цитаты;',
				'что искали в поиске показателей;',
				'откуда пришли: поисковик, Telegram, другой сайт, метка ссылки (utm);',
				'тип устройства, система, браузер, размер экрана, язык;',
				'страну и город — по адресу подключения в момент визита;',
				'технические ошибки и скорость загрузки страниц.'
			],
			no: 'Чего не делаем',
			noList: [
				'не используем cookie и не храним постоянный идентификатор вашего браузера;',
				'не сохраняем IP-адрес: он нужен лишь на мгновение, чтобы определить город и посчитать уникальных посетителей за сутки;',
				'не связываем ваши визиты в разные дни между собой;',
				'не записываем то, что вы вводите, кроме поискового запроса по показателям;',
				'не продаём и не передаём данные третьим лицам.'
			],
			where: 'Где хранится',
			whereText: 'Статистика хранится в базе Supabase, доступ к ней есть только у авторов проекта. Если в будущем появится вход через аккаунт, мы отдельно спросим согласие и опишем, что сохраняется в профиле.',
			back: 'На главную'
		},
		en: {
			title: 'What we collect',
			lead: 'data.uz collects anonymous visit statistics to understand which data people need and what is inconvenient on the site. We do not know who you are.',
			yes: 'What we collect',
			yesList: [
				'which pages you opened, how long you stayed and how far you scrolled;',
				'what you clicked: buttons, switches, Excel/CSV/image downloads, copying a citation;',
				'what you searched for among indicators;',
				'where you came from: a search engine, Telegram, another site, a link tag (utm);',
				'device type, OS, browser, screen size, language;',
				'country and city — from the connection address at the moment of the visit;',
				'technical errors and page load speed.'
			],
			no: 'What we do not do',
			noList: [
				'we use no cookies and store no persistent browser identifier;',
				'we do not store your IP address: it is used only for a moment to determine the city and count unique visitors per day;',
				'we do not link your visits on different days;',
				'we do not record what you type, except indicator search queries;',
				'we do not sell or share data with third parties.'
			],
			where: 'Where it is stored',
			whereText: 'Statistics are stored in a Supabase database accessible only to the project authors. If account sign-in appears in the future, we will ask for consent separately and describe what the profile stores.',
			back: 'Home'
		},
		uz: {
			title: 'Biz nimani yigʻamiz',
			lead: 'data.uz odamlarga qanday maʼlumotlar kerakligini va saytda nima noqulayligini tushunish uchun tashriflar haqidagi anonim statistikani yigʻadi. Biz sizning kimligingizni bilmaymiz.',
			yes: 'Nimani yigʻamiz',
			yesList: [
				'qaysi sahifalarni ochganingiz, ularda qancha vaqt boʻlganingiz va qanchalik pastga aylantirganingiz;',
				'nimani bosganingiz: tugmalar, almashtirgichlar, Excel, CSV va rasmlarni yuklab olish, iqtibosni nusxalash;',
				'koʻrsatkichlar qidiruvida nimani izlaganingiz;',
				'qayerdan kelganingiz: qidiruv tizimi, Telegram, boshqa sayt, havola belgisi (utm);',
				'qurilma turi, tizim, brauzer, ekran oʻlchami, til;',
				'mamlakat va shahar — tashrif paytidagi ulanish manzili boʻyicha;',
				'texnik xatolar va sahifalarning yuklanish tezligi.'
			],
			no: 'Nima qilmaymiz',
			noList: [
				'cookie ishlatmaymiz va brauzeringizning doimiy identifikatorini saqlamaymiz;',
				'IP-manzilni saqlamaymiz: u faqat bir lahzaga shaharni aniqlash va kunlik noyob tashrifchilarni sanash uchun kerak;',
				'turli kunlardagi tashriflaringizni bir-biriga bogʻlamaymiz;',
				'kiritgan matningizni yozib olmaymiz, koʻrsatkichlar boʻyicha qidiruv soʻrovidan tashqari;',
				'maʼlumotlarni sotmaymiz va uchinchi shaxslarga bermaymiz.'
			],
			where: 'Qayerda saqlanadi',
			whereText: 'Statistika Supabase bazasida saqlanadi, unga faqat loyiha mualliflari kira oladi. Kelajakda akkaunt orqali kirish paydo boʻlsa, alohida rozilik soʻraymiz va profilda nima saqlanishini tushuntiramiz.',
			back: 'Bosh sahifa'
		}
	};
	const c = $derived(TEXT[i18n.lang]);
</script>

<svelte:head><title>{c.title} — data.uz</title></svelte:head>

<a class="back" href={homeHref()}><span aria-hidden="true">←</span> {c.back}</a>

<article class="card doc">
	<h1>{c.title}</h1>
	<p class="lead">{c.lead}</p>
	<h2>{c.yes}</h2>
	<ul>{#each c.yesList as li (li)}<li>{li}</li>{/each}</ul>
	<h2>{c.no}</h2>
	<ul>{#each c.noList as li (li)}<li>{li}</li>{/each}</ul>
	<h2>{c.where}</h2>
	<p>{c.whereText}</p>
	<p class="meta">{t('privacy.updated')}</p>
</article>

<style>
	.back {
		display: inline-flex;
		gap: 6px;
		margin-bottom: var(--s3);
		font-size: 14px;
		color: var(--ink-2);
		padding: 4px 12px;
		border-radius: var(--r-control);
	}
	.back:hover {
		background: var(--muted);
		color: var(--ink);
	}
	.doc {
		max-width: 760px;
		padding: 28px 32px 32px;
		font-size: 15px;
		line-height: 24px;
	}
	h1 {
		font-size: 28px;
		line-height: 34px;
		letter-spacing: -0.02em;
	}
	.lead {
		margin-top: 12px;
		font-size: 17px;
		line-height: 26px;
		color: var(--ink-2);
	}
	h2 {
		margin-top: 24px;
		font-size: 16px;
	}
	ul {
		margin: 8px 0 0;
		padding-left: 20px;
		display: grid;
		gap: 4px;
	}
	p {
		margin-top: 8px;
	}
	@media (max-width: 700px) {
		.doc {
			padding: 20px 18px 24px;
		}
		h1 {
			font-size: 24px;
			line-height: 30px;
		}
	}
</style>
