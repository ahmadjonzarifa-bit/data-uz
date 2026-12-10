<script lang="ts">
	import { banksHref, homeHref, oilGasHref } from '#lib/link.ts';
	import { page } from '$app/state';
	// Шапка во всю ширину: логотип (единственный акцент — «.uz»), поиск, тема. Под ней — бегущая строка.
	import { ui } from '#lib/state.svelte.ts';
	import Icon from './Icon.svelte';
	import Ticker from './Ticker.svelte';
	import { i18n, LANGS, t } from '#lib/i18n.svelte.ts';
</script>

<header class="top">
	<div class="bar">
		<a class="brand" href={homeHref()} aria-label={t('top.home')}>data<span>.uz</span></a>
		<!-- разделы сайта; новые отрасли добавляются сюда по мере готовности -->
		<nav class="links">
			<a class="nav" class:on={page.route.id === '/'} href={homeHref()} data-track="nav_home">{t('nav.home')}</a>
			<a class="nav" class:on={page.route.id?.startsWith('/sectors/banks')} href={banksHref()} data-track="nav_banks"
				>{t('nav.banks')}</a
			>
			<a class="nav" class:on={page.route.id?.startsWith('/sectors/oil-gas')} href={oilGasHref()} data-track="nav_oilgas">{t('nav.oilgas')}</a>
		</nav>
		<span class="sp"></span>
		<button class="search" data-track="search_open" onclick={() => (ui.palette = true)}>
			<Icon name="search" size={15} />
			<span>{t('top.search')}</span>
		</button>
		<div class="langs" role="radiogroup" aria-label={t('lang')} data-track="lang">
			{#each LANGS as l}
				<button role="radio" data-value={l.value} aria-checked={i18n.lang === l.value} class:on={i18n.lang === l.value} onclick={() => ui.setLang(l.value)}>{l.label}</button>
			{/each}
		</div>
		<button class="round" data-track="theme_toggle" onclick={() => ui.toggleTheme()} aria-label={ui.theme === 'dark' ? t('theme.light') : t('theme.dark')} title={ui.theme === 'dark' ? t('theme.light') : t('theme.dark')}>
			<Icon name={ui.theme === 'dark' ? 'sun' : 'moon'} size={16} />
		</button>
	</div>
	<Ticker />
</header>

<style>
	.links {
		display: flex;
		gap: 2px;
		margin-left: 14px;
	}
	.nav {
		padding: 6px 10px;
		border-radius: var(--r-control);
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		color: var(--ink-2);
	}
	.nav:hover,
	.nav.on {
		background: var(--muted);
		color: var(--ink);
	}
	.top {
		position: sticky;
		top: 0;
		z-index: 30;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		-webkit-backdrop-filter: blur(12px) saturate(1.4);
		backdrop-filter: blur(12px) saturate(1.4);
		border-bottom: 1px solid var(--border);
	}
	.bar {
		max-width: var(--content-max);
		margin: 0 auto;
		height: 60px;
		display: flex;
		align-items: center;
		gap: var(--s4);
		padding: 0 var(--s5);
	}
	.brand {
		font-size: 22px;
		font-weight: 700;
		letter-spacing: -0.035em;
	}
	.brand span {
		color: var(--accent);
	}
	.sp {
		flex: 1;
	}
	.search {
		width: min(300px, 30vw);
		height: 36px;
		display: flex;
		align-items: center;
		gap: var(--s2);
		padding: 0 6px 0 12px;
		border-radius: var(--r-control);
		border: 1px solid var(--border);
		background: var(--card);
		color: var(--ink-3);
		font-size: 13px;
		transition:
			border-color var(--dur-fast),
			color var(--dur-fast);
	}
	.search:hover {
		border-color: var(--border-strong);
		color: var(--ink);
	}
	.search span {
		flex: 1;
		text-align: left;
	}
	.langs {
		display: inline-flex;
		padding: 2px;
		gap: 2px;
		border: 1px solid var(--border);
		border-radius: var(--r-control);
		background: var(--muted);
	}
	.langs button {
		padding: 4px 8px;
		border-radius: var(--r-inner);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.02em;
		color: var(--ink-3);
		transition: color var(--dur-fast), background-color var(--dur-fast);
	}
	.langs button:hover {
		color: var(--ink);
	}
	.langs button.on {
		color: var(--ink);
		background: var(--card);
		box-shadow: var(--shadow-sm);
	}
	.round {
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 1px solid var(--border);
		background: var(--card);
		color: var(--ink-2);
		transition:
			border-color var(--dur-fast),
			color var(--dur-fast);
	}
	.round:hover {
		border-color: var(--border-strong);
		color: var(--ink);
	}
	/* телефон: шапка уезжает при прокрутке — экран отдан данным */
	@media (max-width: 700px) {
		.top {
			position: relative;
		}
		/* разделы — отдельной строкой под логотипом: им нужно место, а отраслей будет больше */
		.bar {
			height: auto;
			flex-wrap: wrap;
			row-gap: 6px;
			padding-top: 10px;
			padding-bottom: 8px;
		}
		.links {
			order: 9;
			width: 100%;
			margin: 0 0 0 -10px;
			overflow-x: auto;
			scrollbar-width: none;
		}
	}
	@media (max-width: 860px) {
		.bar {
			padding: 0 var(--s4);
			gap: var(--s2);
		}
		.search span {
			display: none;
		}
		.search {
			width: 36px;
			padding: 0;
			justify-content: center;
		}
	}
</style>
