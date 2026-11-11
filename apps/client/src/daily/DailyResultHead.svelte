<script lang="ts">
	// The head of a finished Daily Trivia's result, as the production client's: the grid of the day's
	// questions, right and wrong; "4/5 · 3,870 pts"; the streak; and what the play gave. Every number
	// is the server's, as it came.
	import type { DailyResult } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import DailyGains from './DailyGains.svelte';
	import DailyGrid from './DailyGrid.svelte';
	import { scoreLine, streakLine } from './dailyTexts';

	let { i18n, result }: { i18n: Pick<I18n, 't'>; result: DailyResult } = $props();

	const streak = $derived(streakLine(i18n, result.streak));
</script>

<div class="head">
	<DailyGrid {i18n} mask={result.mask} count={result.results.length} />
	<p class="score">{scoreLine(i18n, result.hits, result.score)}</p>
	{#if streak}
		<p class="streak">{streak}</p>
	{/if}
	<div class="gains">
		<DailyGains {i18n} progress={result.progress} />
	</div>
</div>

<style>
	.head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		text-align: center;
	}

	p {
		margin: 0;
	}

	.score {
		margin-top: 4px;
		font-size: 26px;
		font-weight: 900;
	}

	.streak {
		font-size: 17px;
		font-weight: 700;
	}

	/* The card under it keeps the column's width, its words to the start. */
	.gains {
		align-self: stretch;
		margin-top: 8px;
		text-align: start;
	}
</style>
