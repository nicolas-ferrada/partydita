<script lang="ts">
	// A finished Daily Trivia's whole result, as the production client's: its head, the grid, the
	// hits and points, the streak and, right after the play, what it gave; when the next day's comes,
	// counted on the device's clock to the day's end the server gave, as it shows, without ticking;
	// the player's stats, today's bar marked; and the day's questions with their answers.
	import type { I18n } from '@partydita/ui';
	import type { DailyFinished } from './dailyFinished';
	import DailyResultHead from './DailyResultHead.svelte';
	import DailyReview from './DailyReview.svelte';
	import DailyStats from './DailyStats.svelte';
	import { nextLine } from './dailyScreenTexts';

	let {
		i18n,
		finished,
		now,
	}: {
		i18n: Pick<I18n, 't'>;
		finished: DailyFinished;
		/** The time on the device, in milliseconds since the epoch. */
		now: () => number;
	} = $props();

	const next = $derived(nextLine(i18n, finished.day, finished.endsAt, now()));
</script>

<div class="result">
	<DailyResultHead {i18n} {finished} />
	<p class="next">{next}</p>
	<DailyStats {i18n} stats={finished.stats} streak={finished.streak} today={finished.hits} />
	<DailyReview {i18n} review={finished.review} />
</div>

<style>
	.result {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.next {
		margin: 0;
		color: var(--kit-muted);
		text-align: center;
	}
</style>
