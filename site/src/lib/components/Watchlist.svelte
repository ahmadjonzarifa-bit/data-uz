<script lang="ts">
	import { indHref } from '#lib/link.ts';
	import { t } from '#lib/i18n.svelte.ts';
	// Таблица всех показателей — как список котировок. Строка под курсором подсвечивается лаймовой полосой.
	import { goto } from '$app/navigation';
	import { INDICATORS, THEMES, type ThemeId } from '#lib/data/catalog.ts';
	import { latest } from '#lib/data/analytics.ts';
	import { TODAY } from '#lib/data/store.ts';
	import { num, period } from '#lib/data/format.ts';
	import Sparkline from './Sparkline.svelte';
	import Delta from './Delta.svelte';

	let { theme = 'all' }: { theme?: ThemeId | 'all' } = $props();
	// показатели отраслей живут на своих страницах («Отрасли и компании»)
	const rows = INDICATORS.filter((i) => !i.sector).map((i) => latest(i.id));
	const shown = $derived(theme === 'all' ? rows : rows.filter((r) => r.ind.theme === theme));
</script>

<table>
	<thead>
		<tr>
			<th>{t('th.indicator')}</th>
			<th class="r">{t('th.value')}</th>
			<th class="r">{t('th.change')}</th>
			<th class="spark-h">{t('th.3y')}</th>
			<th class="r hide-s">{t('th.period')}</th>
		</tr>
	</thead>
	<tbody>
		{#each shown as r (r.ind.id)}
			<tr onclick={() => goto(indHref(r.ind.id))}>
				<td>
					<a href={indHref(r.ind.id)} class="name">
						{r.ind.short}
						{#if r.last.published === TODAY}<span class="today">{t('today')}</span>{/if}
					</a>
					<span class="theme meta">{THEMES.find((t) => t.id === r.ind.theme)?.name}</span>
				</td>
				<td class="r v">{num(r.last.value, r.ind.decimals)}</td>
				<td class="r"><Delta l={r} text={r.changeText} /></td>
				<td class="spark"><Sparkline values={r.spark} height={28} kind={r.ind.freq === 'daily' ? 'area' : 'bars'} decimals={r.ind.decimals} /></td>
				<td class="r meta hide-s">{period(r.last.period, r.ind.freq, 'short')}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
		line-height: 20px;
	}
	th {
		text-align: left;
		font-weight: 500;
		font-size: 12px;
		color: var(--ink-3);
		padding: 8px 8px 8px 0;
		background: var(--muted);
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
	}
	th:first-child {
		padding-left: 20px;
	}
	th:last-child {
		padding-right: 20px;
	}
	td:last-child {
		padding-right: 20px;
	}
	table {
		margin: 0 -20px;
		width: calc(100% + 40px);
	}
	td {
		padding: 7px 8px 7px 0;
		border-bottom: 1px solid var(--border);
		vertical-align: middle;
		transition: background-color var(--dur-fast);
	}
	td:first-child {
		position: relative;
		padding-left: 20px;
	}
	td:first-child::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 2px;
		background: var(--ink);
		transform: scaleY(0);
		transition: transform var(--dur-base) var(--ease-spring);
	}
	tr:last-child td {
		border-bottom: 0;
	}
	tbody tr {
		cursor: pointer;
	}
	tbody tr:hover td {
		background: var(--muted);
	}
	tbody tr:hover td:first-child::before {
		transform: scaleY(1);
	}
	.name {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 500;
	}
	.today {
		font-size: 11px;
		font-weight: 400;
		line-height: 15px;
		padding: 0 6px;
		border-radius: var(--r-pill);
		border: 1px solid color-mix(in srgb, var(--live) 40%, transparent);
		background: color-mix(in srgb, var(--live) 10%, transparent);
		color: var(--live);
	}
	.theme {
		display: block;
	}
	.r {
		text-align: right;
	}
	.v {
		font-weight: 700;
	}
	.spark-h,
	.spark {
		width: 22%;
		padding-left: 12px;
	}
	@media (max-width: 700px) {
		.hide-s,
		.theme,
		.spark-h,
		.spark {
			display: none;
		}
		table {
			font-size: 14px;
			margin: 0 -16px;
			width: calc(100% + 32px);
		}
		th:first-child,
		td:first-child {
			padding-left: 16px;
		}
		th:nth-child(3),
		td:nth-child(3) {
			padding-right: 16px;
		}
		td {
			padding-top: 9px;
			padding-bottom: 9px;
		}
		.name {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			overflow: hidden;
			max-width: calc(100vw - 256px);
			line-height: 18px;
		}
		td.r :global(.chip) {
			font-size: 12px;
			padding-left: 6px;
			padding-right: 6px;
		}
		td.v {
			white-space: nowrap;
		}
		.today {
			display: inline-block;
			width: 6px;
			height: 6px;
			padding: 0;
			margin-left: 4px;
			vertical-align: middle;
			border: 0;
			background: var(--live);
			font-size: 0;
		}
	}
</style>
