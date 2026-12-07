<script lang="ts">
	// Только функциональные иконки, тонкие линейные (PLAN.md III.9)
	let { name, size = 18 }: { name: 'panel-left' | 'panel-right' | 'search' | 'close' | 'copy' | 'arrow' | 'sun' | 'moon'; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
	{#if name === 'panel-left'}
		<rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
		<path d="M7.5 3.5v13" />
	{:else if name === 'panel-right'}
		<rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
		<path d="M12.5 3.5v13" />
	{:else if name === 'search'}
		<circle cx="8.5" cy="8.5" r="5" />
		<path d="M12.2 12.2l4.3 4.3" />
	{:else if name === 'close'}
		<path d="M5 5l10 10M15 5L5 15" />
	{:else if name === 'copy'}
		<rect x="6.5" y="6.5" width="10" height="10" rx="1" />
		<path d="M13.5 6.5v-3h-10v10h3" />
	{:else if name === 'sun'}
		<circle cx="10" cy="10" r="3.5" />
		<path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
	{:else if name === 'moon'}
		<path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5Z" />
	{:else if name === 'arrow'}
		<path d="M4 10h12M11 5l5 5-5 5" />
	{/if}
</svg>
