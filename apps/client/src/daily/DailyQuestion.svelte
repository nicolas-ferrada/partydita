<script lang="ts">
	// A question of the Daily Trivia: "Question 2 of 5", and once its options open, the seconds left
	// beside it; its text, big, on a card, under its category; while it's read, "Get ready…", with no
	// options and no timer; once they open, the four options in the server's order for this player,
	// each in the gradient and with the letter of its place on screen, and the time to answer, counted
	// on the device, filled in its last seconds. On a phone, the options keep to the screen's foot,
	// where a thumb is; on a computer, everything sits together in the screen's middle. A tap, a
	// click, 1 to 4 or A to D, or the d-pad and A pick one, once: it shows ringed as picked and the
	// rest faded, with "Answer sent", and no right or wrong until the end. The options stay buttons
	// once spent, so that the d-pad keeps its place. The focus is never taken: the screen gives it
	// back to the place it had as the next question's options open.
	import AnswerTile from '@partydita/game-kit/AnswerTile';
	import { answerKeys } from '@partydita/game-kit/answerKeys';
	import Timer from '@partydita/game-kit/Timer';
	import type { ServerClock } from '@partydita/core';
	import type { TileLook } from '@partydita/game-kit';
	import { Chip, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';
	import type { DailyAsking } from './dailyPlay';
	import { questionLine } from './dailyScreenTexts';

	let {
		i18n,
		asking,
		clock,
		restore,
		onPick,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The question on screen, and how it stands. */
		asking: DailyAsking;
		/** The device's clock, which its time to answer is counted on. */
		clock: ServerClock;
		/** Gives the focus back to the place it had, as the options are drawn. */
		restore: Attachment<HTMLElement>;
		/** Picks the option at a place on screen, and says whether it took it. */
		onPick: (place: number) => boolean;
	} = $props();

	const options = $derived(asking.question.question.options);
	const category = $derived(asking.question.question.catName);
	/** How each place stands: open, or once picked or timed out, the pick ringed and the rest faded. */
	const lookOf = (place: number): TileLook =>
		!asking.closed ? 'open' : asking.picked === place ? 'mine' : 'dimmed';
</script>

<div
	class="question"
	{@attach answerKeys(
		() => (asking.open ? options.length : 0),
		(place) => onPick(place),
	)}
>
	<div class="top">
		<p class="where">{questionLine(i18n, asking.question)}</p>
		{#if asking.open}
			<Timer kit={i18n.t} deadline={asking.closesAt} {clock} />
		{/if}
	</div>
	<div class="card">
		{#if category !== ''}
			<Chip text={category} />
		{/if}
		<p class="text">{asking.question.question.text}</p>
	</div>
	<div class="push"></div>
	<!-- While it's read, the options' room is kept, so that nothing moves as they come. -->
	{#if !asking.open}
		<p class="ready" style:--count={options.length}>{i18n.t('daily.getReady')}</p>
	{:else}
		<ul class="options" {@attach restore}>
			{#each options as text, place (place)}
				<li>
					<AnswerTile
						kit={i18n.t}
						{place}
						{text}
						look={lookOf(place)}
						onpick={() => void onPick(place)}
					/>
				</li>
			{/each}
		</ul>
	{/if}
	<!-- There, a line tall, before it says anything, so that screen readers hear it as it comes and
	     nothing moves. -->
	<p class="sent" role="status">{asking.picked === null ? '' : i18n.t('daily.sent')}</p>
</div>

<style>
	p {
		margin: 0;
	}

	/* On a phone, the whole height, its push taking what's left, so that the options keep to the
	   foot; on a computer, as tall as it is, in the middle. */
	.question {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	.push {
		flex: 1 0 0;
	}

	:global([data-layout='computer']) .question {
		flex: none;
		margin: auto 0;
	}

	:global([data-layout='computer']) .push {
		display: none;
	}

	/* As tall as the timer, so that nothing moves as it shows. */
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-chip);
	}

	.where {
		font: var(--ui-text-subheading);
	}

	/* The question on a card, its category over it, both in its middle, with room to breathe: a
	   share of the screen's height, so that a short phone still shows the options under it. */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-4);
		min-height: 30vh;
		padding: var(--ui-space-6) var(--ui-space-5);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		text-align: center;
	}

	.text {
		font: var(--ui-text-title);
		overflow-wrap: anywhere;
	}

	.ready,
	.sent {
		color: var(--ui-muted);
		text-align: center;
	}

	/* In the middle of where the options come: as many as the question has, each an option's least
	   height with its ring's room above and below, and the spacing between them. */
	.ready {
		display: grid;
		place-items: center;
		min-height: calc(
			var(--count) * (var(--ui-size-option) + 2 * var(--ui-size-ring-offset)) + (var(--count) - 1) *
				var(--ui-space-1)
		);
		font: var(--ui-text-subheading);
	}

	/* The body's line, a line tall while empty. */
	.sent {
		min-height: 1.45em;
	}

	/* Each option keeps the room its ring takes, so that the gap between two is the spacing's. */
	.options {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
