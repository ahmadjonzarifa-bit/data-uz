<script lang="ts">
	import { indHref, homeHref } from '#lib/link.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import { goto } from '$app/navigation';
	import { ui } from '#lib/state.svelte.ts';
	import { INDICATORS, THEMES } from '#lib/data/catalog.ts';
	import { trackSearch } from '#lib/track.ts';

	let q = $state('');
	let active = $state(0);
	let input: HTMLInputElement | undefined = $state();

	const items = $derived.by(() => {
		const s = q.trim().toLowerCase();
		const all = [{ href: homeHref(), title: t('pal.today'), sub: t('pal.todaySub') }].concat(
			INDICATORS.map((i) => ({ href: indHref(i.id), title: i.name, sub: THEMES.find((t) => t.id === i.theme)!.name + ' · ' + i.short }))
		);
		if (!s) return all;
		// сначала совпадения в названии, потом — в теме и описании
		const inTitle = all.filter((i) => i.title.toLowerCase().includes(s));
		const inSub = all.filter((i) => !inTitle.includes(i) && i.sub.toLowerCase().includes(s));
		return inTitle.concat(inSub);
	});

	$effect(() => {
		if (ui.palette) {
			q = '';
			active = 0;
			queueMicrotask(() => input?.focus());
		}
	});

	// что ищут (и что не находят) — для раздела «Поиск» в админке
	$effect(() => {
		if (ui.palette) trackSearch(q, items.length - (q.trim() ? 0 : 1));
	});

	function go(href: string) {
		ui.palette = false;
		goto(href);
	}

	function key(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			active = Math.min(active + 1, items.length - 1);
			e.preventDefault();
		} else if (e.key === 'ArrowUp') {
			active = Math.max(active - 1, 0);
			e.preventDefault();
		} else if (e.key === 'Enter' && items[active]) {
			go(items[active].href);
		}
	}
</script>

{#if ui.palette}
	<div class="scrim" onclick={() => (ui.palette = false)} role="presentation"></div>
	<div class="palette card" role="dialog" aria-label={t('pal.label')} aria-modal="true">
		<input bind:this={input} bind:value={q} onkeydown={key} oninput={() => (active = 0)} placeholder={t('pal.placeholder')} aria-label={t('pal.label')} />
		<ul>
			{#each items as it, i (it.href)}
				<li>
					<button class:on={i === active} onmouseenter={() => (active = i)} onclick={() => go(it.href)}>
						<span>{it.title}</span>
						<span class="meta">{it.sub}</span>
					</button>
				</li>
			{:else}
				<li class="empty meta">{t('pal.empty')}</li>
			{/each}
		</ul>
		<div class="hint meta">{t('pal.hint')}</div>
	</div>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: rgb(31 30 28 / 0.08);
		animation: fade var(--dur-base) var(--ease-out);
	}
	.palette {
		position: fixed;
		z-index: 41;
		top: 12vh;
		left: 50%;
		width: min(560px, calc(100vw - 32px));
		transform: translateX(-50%);
		border-radius: var(--r-card);
		box-shadow: var(--shadow-hover);
		overflow: hidden;
		
		animation: pop var(--dur-base) var(--ease-out);
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: translate(-50%, -6px) scale(0.99);
		}
	}
	input {
		width: 100%;
		padding: 14px 16px;
		font: inherit;
		font-size: 19px;
		border: 0;
		border-bottom: 1px solid var(--border);
		background: transparent;
		color: var(--ink);
		outline: none;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 4px 0;
		max-height: 50vh;
		overflow-y: auto;
	}
	li button {
		width: 100%;
		display: flex;
		justify-content: space-between;
		gap: var(--s4);
		padding: 6px 16px;
		text-align: left;
		font-size: 16px;
	}
	li button.on {
		background: var(--muted);
	}
	.empty {
		padding: 10px 16px;
	}
	.hint {
		padding: 6px 16px;
		border-top: 1px solid var(--border);
		font-size: 12px;
	}
</style>
