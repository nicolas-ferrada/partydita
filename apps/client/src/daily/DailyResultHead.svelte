<script lang="ts">
	// The head of a finished Daily Trivia's result, as the production client's: the grid of the day's
	// questions, right and wrong; "4/5 · 3,870 pts"; the streak; and, right after the play, what it
	// gave. Every number is the server's, as it came.
	import type { I18n } from '@partydita/ui';
	import type { DailyFinished } from './dailyFinished';
	import DailyGains from './DailyGains.svelte';
	import DailyGrid from './DailyGrid.svelte';
	import { scoreLine, streakLine } from './dailyTexts';

	let { i18n, finished }: { i18n: Pick<I18n, 't'>; finished: DailyFinished } = $props();

	const streak = $derived(streakLine(i18n, finished.streak));
</script>

<div class="head">
	<DailyGrid {i18n} mask={finished.mask} count={finished.review.length} />
	<p class="score">{scoreLine(i18n, finished.hits, finished.score)}</p>
	{#if streak}
		<p class="streak">{streak}</p>
	{/if}
	{#if finished.progress}
		<div class="gains">
			<DailyGains {i18n} progress={finished.progress} />
		</div>
	{/if}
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
