<script lang="ts">
	// Разделы, которые ещё в работе: что в них будет и на каком шаге плана появятся
	import { page } from '$app/state';
	import { SECTIONS } from '#lib/nav.ts';

	const s = $derived(SECTIONS.find((x) => x.slug === page.params.section));
</script>

{#if s}
	<h1>{s.title}</h1>
	<div class="card soon">
		<p>{s.hint}.</p>
		<p class="meta">{s.step ? `Раздел появится на шаге ${s.step} плана (PLAN.md, часть V). Данные для него уже собираются.` : 'Раздел запланирован на потом.'}</p>
	</div>
{:else}
	<h1>Раздел не найден</h1>
{/if}

<style>
	h1 {
		font-size: 26px;
		letter-spacing: -0.02em;
		margin-bottom: 20px;
	}
	.soon {
		padding: 20px;
		display: grid;
		gap: 8px;
		max-width: 560px;
	}
</style>
