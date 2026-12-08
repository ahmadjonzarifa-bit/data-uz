<script lang="ts">
	// Плоская карточка дашборда: белая, тонкая рамка, скругление 16 px.
	// При наведении — рамка темнеет, появляется мягкая тень и стрелка «открыть».
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';

	let {
		title,
		href,
		source,
		delay = 0,
		class: cls = '',
		actions,
		children
	}: {
		title?: string;
		href?: string;
		source?: string;
		delay?: number;
		class?: string;
		actions?: Snippet;
		children: Snippet;
	} = $props();

	function open(e: MouseEvent) {
		if (!href || (e.target as HTMLElement).closest('a,button,input,label')) return;
		goto(href);
	}
</script>

<!-- клавиатура: заголовок карточки — обычная ссылка -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<section class="board card rise {cls}" class:link={!!href} style:animation-delay="{delay}ms" onclick={open}>
	{#if title || actions}
		<header>
			{#if title}
				{#if href}<a class="title" {href}>{title}<span class="go" aria-hidden="true">→</span></a>
				{:else}<h2 class="title">{title}</h2>{/if}
			{/if}
			{#if actions}<div class="actions">{@render actions()}</div>{/if}
		</header>
	{/if}
	<div class="body">{@render children()}</div>
	{#if source}<footer class="mono">{source}</footer>{/if}
</section>

<style>
	.board {
		display: flex;
		flex-direction: column;
		padding: 18px 20px 14px;
		min-width: 0;
		overflow: hidden;
		transition:
			border-color var(--dur-base) var(--ease-out),
			box-shadow var(--dur-base) var(--ease-out),
			transform var(--dur-base) var(--ease-out);
	}
	.board.link {
		cursor: pointer;
	}
	.board.link:hover {
		border-color: var(--border-strong);
		box-shadow: var(--shadow-hover);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
		margin-bottom: var(--s3);
		min-height: 28px;
	}
	.title {
		font-size: 14px;
		line-height: 20px;
		font-weight: 600;
		letter-spacing: -0.01em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.go {
		display: inline-block;
		margin-left: 6px;
		color: var(--ink-3);
		opacity: 0;
		transform: translateX(-4px);
		transition:
			opacity var(--dur-base) var(--ease-out),
			transform var(--dur-base) var(--ease-out);
	}
	.board.link:hover .go {
		opacity: 1;
		transform: none;
		color: var(--accent);
	}
	.actions {
		flex: none;
	}
	.body {
		flex: 1;
		min-height: 0;
	}
	footer {
		margin-top: var(--s3);
		padding-top: var(--s2);
		border-top: 1px solid var(--border);
		color: var(--ink-3);
		text-transform: uppercase;
		letter-spacing: 0.02em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* планшет и телефон: заголовок целиком, легенда и переключатели — строкой ниже */
	@media (max-width: 1180px) {
		header {
			flex-wrap: wrap;
			row-gap: 8px;
		}
		.title {
			white-space: normal;
		}
	}
	@media (max-width: 700px) {
		.board {
			padding: 16px 16px 12px;
		}
	}
</style>
