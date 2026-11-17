<script lang="ts">
	// A question of the Daily Trivia: "Question 2 of 5", and once its options open, the seconds left
	// beside it; its text, big, on a card, under its category; while it's read, no timer, and its
	// options' place, kept as they'll lie but unseen and out of reach, "Get ready…" in its middle, so
	// that the question never moves as they open; once they open, the four options in the server's
	// order for this player, each in the gradient and with the letter of its place on screen, and the
	// time to answer, counted on the device, filled in its last seconds. On a phone, the options keep
	// to the screen's foot, where a thumb is. On a computer, everything sits together in the screen's
	// middle, in two columns: the question and its options two by two; and beside them, on a card,
	// where it stands, its time, a mark for each of the day's questions and that they're the same for
	// everyone, and under it the streak, which a phone leaves out. A tap, a click, 1 to 4 or A to D,
	// or the d-pad and A pick one, once: it shows ringed as picked and the rest faded, with "Answer
	// sent", and no right or wrong until the end. The options stay buttons once spent, so that the
	// d-pad keeps its place. The focus is never taken: the screen gives it back to the place it had as
	// the next question's options open.
	import AnswerTile from '@partydita/game-kit/AnswerTile';
	import { answerKeys } from '@partydita/game-kit/answerKeys';
	import Timer from '@partydita/game-kit/Timer';
	import type { ServerClock } from '@partydita/core';
	import type { TileLook } from '@partydita/game-kit';
	import { Chip, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';
	import type { DailyAsking } from './dailyPlay';
	import { questionLine } from './dailyScreenTexts';
	import { marksOf } from './dailySide';

	let {
		i18n,
		asking,
		clock,
		streak = null,
		restore,
		onPick,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The question on screen, and how it stands. */
		asking: DailyAsking;
		/** The device's clock, which its time to answer is counted on. */
		clock: ServerClock;
		/** The streak the player stands on, as its line says it, or null without one. */
		streak?: string | null;
		/** Gives the focus back to the place it had, as the options are drawn. */
		restore: Attachment<HTMLElement>;
		/** Picks the option at a place on screen, and says whether it took it. */
		onPick: (place: number) => boolean;
	} = $props();

	// On a computer, the options go two by two.
	const BESIDE = 2;

	const options = $derived(asking.question.question.options);
	const category = $derived(asking.question.question.catName);
	const marks = $derived(marksOf(asking.question.index, asking.question.total));
	/** How each place stands: open, or once picked or timed out, the pick ringed and the rest faded. */
	const lookOf = (place: number): TileLook =>
		!asking.closed ? 'open' : asking.picked === place ? 'mine' : 'dimmed';
</script>

{#snippet tiles()}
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
{/snippet}

<div
	class="question"
	style:--beside={BESIDE}
	{@attach answerKeys(
		() => (asking.open ? options.length : 0),
		(place) => onPick(place),
	)}
>
	<!-- On a computer, the column beside the question; first, as a phone says its place first. -->
	<div class="side">
		<div class="step">
			<div class="top">
				<p class="where">{questionLine(i18n, asking.question)}</p>
				{#if asking.open}
					<Timer kit={i18n.t} deadline={asking.closesAt} {clock} />
				{/if}
			</div>
			<!-- Its line says it: the marks are for the eyes. -->
			<div class="marks" aria-hidden="true">
				{#each marks as mark, index (index)}
					<span class={mark}></span>
				{/each}
			</div>
			<p class="same">{i18n.t('daily.intro', { count: asking.question.total })}</p>
		</div>
		{#if streak}
			<div class="streak">
				<Chip text={streak} />
			</div>
		{/if}
	</div>
	<div class="main">
		<div class="card">
			{#if category !== ''}
				<Chip text={category} />
			{/if}
			<p class="text">{asking.question.question.text}</p>
		</div>
		<div class="push"></div>
		<!-- While it's read, the options lie where they'll open, unseen and out of reach, so that their
		     place is theirs to the pixel, long words and Spanish included, and nothing moves as they
		     come. They're drawn again as they open, for the focus to come back to its place. -->
		<div class="place">
			{#if asking.open}
				<ul class="options" {@attach restore}>
					{@render tiles()}
				</ul>
			{:else}
				<ul class="options unseen" inert>
					{@render tiles()}
				</ul>
				<p class="ready">{i18n.t('daily.getReady')}</p>
			{/if}
		</div>
		<!-- There, a line tall, before it says anything, so that screen readers hear it as it comes and
		     nothing moves. -->
		<p class="sent" role="status">{asking.picked === null ? '' : i18n.t('daily.sent')}</p>
	</div>
</div>

<style>
	p {
		margin: 0;
	}

	/* On a phone, the whole height, its push taking what's left, so that the options keep to the
	   foot, in one column, where the column beside the question gives only its place and time. */
	.question {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	.side,
	.step,
	.main {
		display: contents;
	}

	.marks,
	.same,
	.streak {
		display: none;
	}

	.push {
		flex: 1 0 0;
	}

	/* On a computer, as tall as it is, in the screen's middle: the question and its options at the
	   start, and the column beside them at the end, each in its own middle. */
	:global([data-layout='computer']) .question {
		display: grid;
		flex: none;
		grid-template-columns: minmax(0, 1fr) var(--ui-size-aside);
		align-items: center;
		gap: var(--ui-space-7);
		margin: auto 0;
	}

	:global([data-layout='computer']) .main {
		display: flex;
		flex-direction: column;
		grid-row: 1;
		grid-column: 1;
		gap: var(--ui-space-4);
	}

	:global([data-layout='computer']) .side {
		display: flex;
		flex-direction: column;
		grid-row: 1;
		grid-column: 2;
		gap: var(--ui-space-3);
	}

	/* Where it stands, on a card: its place and time, the day's marks, and that they're everyone's. */
	:global([data-layout='computer']) .step {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global([data-layout='computer']) .push {
		display: none;
	}

	/* A bar for each of the day's questions, side by side: the closed ones in the Daily Trivia's
	   accent, the one on screen in a progress's fill, and the rest a well. */
	:global([data-layout='computer']) .marks {
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: var(--ui-space-2);
	}

	.marks span {
		height: var(--ui-space-3);
		border-radius: calc(var(--ui-space-3) / 2);
		background: var(--ui-sunken);
	}

	.marks .closed {
		background: var(--ui-tip);
	}

	.marks .now {
		background: var(--ui-primary);
	}

	:global([data-layout='computer']) .same {
		display: block;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	:global([data-layout='computer']) .streak {
		display: flex;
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
		min-height: calc(30vh / var(--ui-scale));
		padding: var(--ui-space-6) var(--ui-space-5);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		text-align: center;
	}

	/* On a computer, as tall as its words, at their start, as the options under it read. */
	:global([data-layout='computer']) .card {
		align-items: flex-start;
		gap: var(--ui-space-3);
		min-height: 0;
		padding: var(--ui-space-5) var(--ui-space-6);
		text-align: start;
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

	/* What's there once the options open, and "Get ready…" in its middle while it's kept. */
	.place {
		position: relative;
	}

	/* Unseen, which no tap, key, focus or screen reader reaches either, where the browser has no
	   inert too. */
	.unseen {
		visibility: hidden;
	}

	.ready {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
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

	/* On a computer, two by two, with their rings' room between them side by side too. */
	:global([data-layout='computer']) .options {
		display: grid;
		grid-template-columns: repeat(var(--beside), minmax(0, 1fr));
		gap: var(--ui-space-1) var(--ui-space-3);
	}
</style>
