<script lang="ts" generics="T extends string">
	// Вкладки как у Stanbase: серая подложка, выбранная — белая «плитка» с рамкой; плавно перетекает
	import { tick } from 'svelte';

	let { options, value = $bindable(), label, small = false, track }: { options: { value: T; label: string }[]; value: T; label: string; small?: boolean; track?: string } =
		$props();

	let wrap: HTMLDivElement;
	let pos = $state({ left: 0, width: 0, ready: false });

	async function measure() {
		await tick();
		const btn = wrap?.querySelector<HTMLButtonElement>('button[aria-checked="true"]');
		if (btn) pos = { left: btn.offsetLeft, width: btn.offsetWidth, ready: true };
	}

	$effect(() => {
		void value;
		void options.length;
		measure();
	});
	$effect(() => {
		const ro = new ResizeObserver(() => measure());
		ro.observe(wrap);
		return () => ro.disconnect();
	});
</script>

<div class="switch" class:small bind:this={wrap} role="radiogroup" aria-label={label} data-track={track}>
	<span class="drop" class:ready={pos.ready} style:left="{pos.left}px" style:width="{pos.width}px" aria-hidden="true"></span>
	{#each options as o}
		<button role="radio" data-value={String(o.value)} aria-checked={value === o.value} class:on={value === o.value} onclick={() => (value = o.value)}>
			{o.label}
		</button>
	{/each}
</div>

<style>
	.switch {
		position: relative;
		display: inline-flex;
		gap: 2px;
		padding: 3px;
		border-radius: var(--r-control);
		background: var(--muted);
		border: 1px solid var(--border);
	}
	.drop {
		position: absolute;
		top: 3px;
		bottom: 3px;
		border-radius: var(--r-inner);
		background: var(--card);
		border: 1px solid var(--border);
		box-shadow: var(--shadow-sm);
		opacity: 0;
	}
	.drop.ready {
		opacity: 1;
		transition:
			left 320ms var(--ease-spring),
			width 320ms var(--ease-spring);
	}
	button {
		position: relative;
		z-index: 1;
		padding: 4px 12px;
		border-radius: var(--r-inner);
		font-size: 13px;
		line-height: 18px;
		font-weight: 500;
		color: var(--ink-3);
		white-space: nowrap;
		transition: color var(--dur-fast);
	}
	button:hover,
	button.on {
		color: var(--ink);
	}
	.small {
		padding: 2px;
	}
	.small .drop {
		top: 2px;
		bottom: 2px;
		border-radius: 6px;
	}
	.small button {
		padding: 2px 9px;
		font-size: 12px;
		border-radius: 6px;
	}
	@media (max-width: 700px) {
		button {
			padding: 7px 12px;
		}
	}
</style>
