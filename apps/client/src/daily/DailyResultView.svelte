<script lang="ts">
	// A finished Daily Trivia's whole result, as the production client's: its head, the grid, the
	// hits and points, the streak and, right after the play, what it gave; the buttons that share it
	// as a text, and copy it; when the next day's comes, counted on the device's clock to the day's
	// end the server gave, as it shows, without ticking; inside an Activity in a server's channel, the
	// offer to have the Daily Trivia arrive there every day, under all that; the player's stats,
	// today's bar marked; and the day's questions with their answers. From the top of the screen,
	// which scrolls it. On a computer, in two columns, in the screen's middle where it's shorter, as
	// the rest of the screen's views are: the head, the buttons and the offer at the start, the stats
	// beside them, and the questions under both, as many side by side as the width takes.
	import type { I18n } from '@partydita/ui';
	import type { DailyChannel } from './dailyChannel';
	import DailyChannelOffer from './DailyChannelOffer.svelte';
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
		channel,
	}: {
		i18n: Pick<I18n, 't' | 'locale' | 'offered'>;
		finished: DailyFinished;
		/** The time on the device, in milliseconds since the epoch. */
		now: () => number;
		/** Where the day's page is, which the shared text links to, and the platform's ways to share it. */
		share: DailyShareWays;
		/** The offer to have the Daily Trivia arrive in the Activity's channel every day. */
		channel: DailyChannel;
	} = $props();

	const next = $derived(nextLine(i18n, finished.day, finished.endsAt, now()));
	// In the language on screen as it's pressed.
	const text = $derived(dailyShareText(i18n, finished, share.origin));
	// Where the focus goes as the offer goes from under it, rather than to nowhere.
	let result = $state<HTMLElement>();
</script>

<div class="result" tabindex="-1" bind:this={result}>
	<div class="main">
		<DailyResultHead {i18n} {finished} />
		<div class="share">
			<DailyShare {i18n} {text} textShare={share.textShare} clipboard={share.clipboard} />
			<p class="next">{next}</p>
		</div>
		<DailyChannelOffer {i18n} {channel} onClosed={() => result?.focus()} />
	</div>
	<div class="side">
		<DailyStats {i18n} stats={finished.stats} streak={finished.streak} today={finished.hits} />
	</div>
	<div class="all">
		<DailyReview {i18n} review={finished.review} />
	</div>
</div>

<style>
	/* On a phone, one column, as one with the rest: what goes side by side on a computer. */
	.result {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	/* It takes the focus only as the offer goes from under the focus, so that Tab goes on from it. */
	.result:focus {
		outline: none;
	}

	.main,
	.side,
	.all {
		display: contents;
	}

	/* On a computer, in the screen's middle where it's shorter: the head and the buttons at the start
	   and the stats beside them, each in its own middle, and the questions under both. */
	:global([data-layout='computer']) .result {
		display: grid;
		margin: auto 0;
		grid-template-columns: minmax(0, 1fr) var(--ui-size-aside);
		align-items: center;
		gap: var(--ui-space-6) var(--ui-space-7);
	}

	:global([data-layout='computer']) .main {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	:global([data-layout='computer']) .side {
		display: block;
	}

	:global([data-layout='computer']) .all {
		display: block;
		grid-column: 1 / -1;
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

	:global([data-layout='computer']) .next {
		text-align: start;
	}
</style>
