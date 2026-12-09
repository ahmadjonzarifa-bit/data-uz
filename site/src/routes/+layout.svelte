<script lang="ts">
	import '@fontsource-variable/inter';
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { initTracking, pageview } from '#lib/track.ts';
	import { ui } from '#lib/state.svelte.ts';
	import { i18n, t } from '#lib/i18n.svelte.ts';
	import TopBar from '#lib/components/TopBar.svelte';
	import CommandPalette from '#lib/components/CommandPalette.svelte';
	import Glow from '#lib/components/Glow.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let ready = false;

	onMount(() => {
		ui.load();
		ready = true;
	});

	// обезличенная аналитика: просмотр страницы при каждом переходе (см. /privacy)
	afterNavigate(({ to }) => {
		initTracking(resolve('/').replace(/\/$/, ''));
		if (to) pageview(to.url.pathname, to.url.search);
	});

	$effect(() => {
		void [ui.citeFormat, ui.theme, i18n.lang];
		if (ready) ui.save();
	});

	function onKey(e: KeyboardEvent) {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			ui.palette = !ui.palette;
		} else if (e.key === 'Escape' && ui.palette) {
			ui.palette = false;
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{t('home.metaTitle')}</title>
</svelte:head>

<svelte:window onkeydown={onKey} />

<TopBar />

<div class="wrap">
	<Glow />
	<main>{@render children()}</main>
	<footer class="meta">
		<b>{t('footer.disclaimer')}</b>
		{t('footer.note')}
		<a class="privacy" href={resolve('/privacy')} data-track="privacy_link">{t('privacy.link')}</a>
	</footer>
</div>

<CommandPalette />

<style>
	.wrap {
		position: relative;
		padding: 0 var(--s5);
	}
	main {
		max-width: var(--content-max);
		margin: var(--s5) auto 0;
	}
	footer {
		max-width: var(--content-max);
		margin: var(--s7) auto 0;
		padding: var(--s4) 0 var(--s6);
		border-top: 1px solid var(--border);
		font-size: 13px;
		line-height: 18px;
	}
	.privacy {
		margin-left: 8px;
		color: var(--ink-2);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	footer b {
		color: var(--ink-2);
		margin-right: 6px;
	}
	@media (max-width: 760px) {
		.wrap {
			padding: 0 var(--s3);
		}
		main {
			margin-top: var(--s4);
		}
	}
</style>
