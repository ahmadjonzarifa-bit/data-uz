<script lang="ts">
	// Оболочка админки: вход по ссылке из письма (без пароля), меню разделов слева
	// (на телефоне — лентой сверху), тёмная тема. Доступ только у почт из таблицы admins.
	import '@fontsource-variable/inter';
	import '#lib/global.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { Session } from '@supabase/supabase-js';
	import { configured, supabase } from '#lib/supabase.ts';
	import { SECTIONS } from '#lib/nav.ts';

	let { children } = $props();

	let session = $state<Session | null>(null);
	let admin = $state<boolean | null>(null);
	let loading = $state(true);
	let email = $state('');
	let sent = $state(false);
	let error = $state('');
	let theme = $state<'light' | 'dark'>('light');

	async function checkAdmin() {
		const { data, error: e } = await supabase.rpc('is_admin');
		admin = !e && data === true;
	}

	onMount(() => {
		theme = (document.documentElement.dataset.theme as 'light' | 'dark') ?? 'light';
		if (!configured) {
			loading = false;
			return;
		}
		supabase.auth.getSession().then(async ({ data }) => {
			session = data.session;
			if (session) await checkAdmin();
			loading = false;
		});
		const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
			session = s;
			if (s) checkAdmin();
			else admin = null;
		});
		return () => sub.subscription.unsubscribe();
	});

	// вход по ссылке: Supabase присылает письмо, ссылка возвращает сюда уже вошедшим
	async function login(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		const { error: err } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin, shouldCreateUser: false } });
		if (err) {
			error = /rate limit/i.test(err.message) ? 'Слишком много писем подряд — попробуйте через несколько минут' : /signups not allowed|not found|otp_disabled/i.test(err.message) ? 'Эта почта не зарегистрирована в админке' : err.message;
			return;
		}
		sent = true;
	}

	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		localStorage.setItem('data-uz-admin:theme', JSON.stringify(theme));
	}

	const groups = [...new Set(SECTIONS.map((s) => s.group))];
	const href = (slug: string) => (slug ? resolve('/[section]', { section: slug }) : resolve('/'));
	const current = $derived(page.url.pathname.replace(/^\/|\/$/g, ''));
</script>

<svelte:head><title>Админка data.uz</title></svelte:head>

{#if loading}
	<div class="center meta">Загрузка…</div>
{:else if !configured}
	<div class="center">
		<div class="card box">
			<h1>Админка data.uz</h1>
			<p class="meta">База ещё не подключена: в настройках Vercel нет адреса и ключа Supabase.</p>
		</div>
	</div>
{:else if !session}
	<div class="center">
		<form class="card box" onsubmit={login}>
			<div class="brand">data<span>.uz</span> <em>админка</em></div>
				{#if sent}
				<p>Письмо со ссылкой для входа отправлено на <b>{email}</b>. Откройте его на этом устройстве.</p>
				<button type="button" onclick={() => (sent = false)}>Другая почта</button>
			{:else}
				<label>Почта<input type="email" bind:value={email} autocomplete="email" required /></label>
				{#if error}<p class="err">{error}</p>{/if}
				<button class="primary" type="submit">Получить ссылку для входа</button>
				<p class="meta">Пароль не нужен: придёт письмо со ссылкой.</p>
			{/if}
		</form>
	</div>
{:else if admin === false}
	<div class="center">
		<div class="card box">
			<h1>Нет доступа</h1>
			<p class="meta">Почта {session.user.email} не добавлена в список админов.</p>
			<button onclick={() => supabase.auth.signOut()}>Выйти</button>
		</div>
	</div>
{:else}
	<div class="shell">
		<aside>
			<div class="brand">data<span>.uz</span> <em>админка</em></div>
			<nav>
				{#each groups as g (g)}
					{#if g}<div class="group">{g}</div>{/if}
					{#each SECTIONS.filter((s) => s.group === g) as s (s.slug)}
						<a href={href(s.slug)} class:on={current === s.slug} class:soon={!s.ready} title={s.hint}>
							{s.title}
							{#if !s.ready}<span class="tag">{s.step ? `шаг ${s.step}` : 'позже'}</span>{/if}
						</a>
					{/each}
				{/each}
			</nav>
			<div class="foot">
				<span class="meta who">{session.user.email}</span>
				<button class="ghost" onclick={toggleTheme}>{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</button>
				<button class="ghost" onclick={() => supabase.auth.signOut()}>Выйти</button>
			</div>
		</aside>
		<main>{@render children()}</main>
	</div>
{/if}

<style>
	.center {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: var(--s4);
	}
	.box {
		width: min(380px, 100%);
		padding: 28px;
		display: grid;
		gap: 14px;
	}
	h1 {
		font-size: 20px;
	}
	.brand {
		font-weight: 700;
		font-size: 18px;
		letter-spacing: -0.02em;
	}
	.brand span {
		color: var(--accent);
	}
	.brand em {
		font-style: normal;
		font-weight: 500;
		font-size: 13px;
		color: var(--ink-3);
		margin-left: 4px;
	}
	label {
		display: grid;
		gap: 6px;
		font-size: 13px;
		color: var(--ink-2);
	}
	input {
		height: 40px;
		padding: 0 12px;
		border: 1px solid var(--border);
		border-radius: var(--r-control);
		background: var(--card);
		color: var(--ink);
		font: inherit;
		font-size: 15px;
	}
	input:focus {
		outline: 2px solid var(--accent-soft);
		border-color: var(--accent);
	}
	button {
		height: 40px;
		padding: 0 14px;
		border: 1px solid var(--border);
		border-radius: var(--r-control);
		background: var(--card);
		color: var(--ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	button.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 600;
	}
	.err {
		color: var(--down);
		font-size: 13px;
	}

	.shell {
		display: grid;
		grid-template-columns: 232px minmax(0, 1fr);
		min-height: 100vh;
	}
	aside {
		position: sticky;
		top: 0;
		height: 100vh;
		display: flex;
		flex-direction: column;
		gap: var(--s4);
		padding: 20px 14px;
		border-right: 1px solid var(--border);
		background: var(--card);
	}
	aside .brand {
		padding: 0 8px;
	}
	nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-y: auto;
	}
	.group {
		margin: 14px 8px 4px;
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	nav a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 7px 10px;
		border-radius: var(--r-inner);
		font-size: 14px;
		color: var(--ink);
	}
	nav a:hover {
		background: var(--muted);
	}
	nav a.on {
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
	}
	nav a.soon {
		color: var(--ink-3);
	}
	.tag {
		font-size: 10px;
		padding: 0 6px;
		border-radius: var(--r-pill);
		background: var(--muted);
		color: var(--ink-3);
		white-space: nowrap;
	}
	.foot {
		margin-top: auto;
		display: grid;
		gap: 6px;
	}
	.who {
		padding: 0 8px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.ghost {
		height: 34px;
		border: 0;
		background: transparent;
		color: var(--ink-2);
		text-align: left;
		padding: 0 10px;
	}
	.ghost:hover {
		background: var(--muted);
	}
	main {
		padding: 28px 32px 48px;
		min-width: 0;
	}

	/* телефон: меню — лентой сверху */
	@media (max-width: 860px) {
		.shell {
			grid-template-columns: 1fr;
		}
		aside {
			position: sticky;
			height: auto;
			z-index: 10;
			flex-direction: row;
			align-items: center;
			gap: 10px;
			padding: 10px 12px;
			border-right: 0;
			border-bottom: 1px solid var(--border);
			overflow-x: auto;
		}
		nav {
			flex-direction: row;
			overflow: visible;
		}
		.group,
		.tag,
		.who,
		.foot .ghost:first-of-type {
			display: none;
		}
		nav a {
			white-space: nowrap;
		}
		.foot {
			margin: 0;
			display: flex;
		}
		main {
			padding: 18px 14px 40px;
		}
	}
</style>
