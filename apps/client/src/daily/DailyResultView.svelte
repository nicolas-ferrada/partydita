<script lang="ts">
	// A finished Daily Trivia's whole result, as the production client's: its head, the grid, the
	// hits and points, the streak and, right after the play, what it gave; the buttons that share it
	// as a text, and copy it; when the next day's comes, counted on the device's clock to the day's
	// end the server gave, as it shows, without ticking; the player's stats, today's bar marked; and
	// the day's questions with their answers. From the top of the screen, which scrolls it.
	import type { I18n } from '@partydita/ui';
	import type { DailyFinished } from './dailyFinished';
	import DailyResultHead from './DailyResultHead.svelte';
	import DailyReview from './DailyReview.svelte';
	import DailyShare from './DailyShare.svelte';
	import { dailyShareText } from './dailyShareText';
	import type { DailyShareWays } from './dailySharing';
	import DailyStats from './DailyStats.svelte';
	import { nextLine } from './dailyScreenTexts';

	let {
		i18n,
		finished,
		now,
		share,
	}: {
		i18n: Pick<I18n, 't' | 'locale'>;
		finished: DailyFinished;
		/** The time on the device, in milliseconds since the epoch. */
		now: () => number;
		/** Where the day's page is, which the shared text links to, and the platform's ways to share it. */
		share: DailyShareWays;
	} = $props();

	const next = $derived(nextLine(i18n, finished.day, finished.endsAt, now()));
	// In the language on screen as it's pressed.
	const text = $derived(dailyShareText(i18n, finished, share.origin));
</script>

<div class="result">
	<DailyResultHead {i18n} {finished} />
	<div class="share">
		<DailyShare {i18n} {text} textShare={share.textShare} clipboard={share.clipboard} />
		<p class="next">{next}</p>
	</div>
	<DailyStats {i18n} stats={finished.stats} streak={finished.streak} today={finished.hits} />
	<DailyReview {i18n} review={finished.review} />
</div>

<style>
	.result {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	/* When the next one comes, close under the buttons. */
	.share {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.next {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
