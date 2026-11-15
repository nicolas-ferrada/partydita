<script lang="ts">
	// The head of a finished Daily Trivia's result, as the production client's: the grid of the day's
	// questions, right and wrong; "4/5 · 3,870 pts"; the streak, on a chip; and, right after the
	// play, what it gave. In the middle on a phone, and at the start on a computer. Every number is
	// the server's, as it came.
	import { Chip, type I18n } from '@partydita/ui';
	import type { DailyFinished } from './dailyFinished';
	import DailyGains from './DailyGains.svelte';
	import DailyGrid from './DailyGrid.svelte';
	import { scoreLine, streakLine } from './dailyTexts';

	let { i18n, finished }: { i18n: Pick<I18n, 't'>; finished: DailyFinished } = $props();

	const streak = $derived(streakLine(i18n, finished.streak));
</script>

<div class="head">
	<DailyGrid {i18n} mask={finished.mask} count={finished.review.length} size={52} />
	<p class="score">{scoreLine(i18n, finished.hits, finished.score)}</p>
	{#if streak}
		<Chip text={streak} />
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
		gap: var(--ui-space-3);
		text-align: center;
	}

	/* On a computer, at the start of its column, as the buttons under it. */
	:global([data-layout='computer']) .head {
		align-items: flex-start;
		text-align: start;
	}

	.score {
		margin: 0;
		font: var(--ui-text-title);
	}

	/* The card under it keeps the column's width, its words to the start. */
	.gains {
		align-self: stretch;
		margin-top: var(--ui-space-1);
		text-align: start;
	}
</style>
