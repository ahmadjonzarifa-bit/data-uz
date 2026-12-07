<script lang="ts">
	import { t } from '#lib/i18n.svelte.ts';
	// Изменение: нейтральная «таблетка»; цвет — только у стрелки и по смыслу (улучшение/ухудшение)
	import type { Latest } from '#lib/data/analytics.ts';

	let { l, text }: { l: Latest; text?: string } = $props();
	const cls = $derived(l.tone === 'good' ? 'up' : l.tone === 'bad' ? 'down' : '');
</script>

<span class="chip">
	{#if l.delta === 0}
		{t('noChange')}
	{:else}
		<span class={cls} aria-hidden="true">{l.delta > 0 ? '▲' : '▼'}</span>
		{text ?? l.changeText.replace(/^[+−]/, '')}
	{/if}
</span>
