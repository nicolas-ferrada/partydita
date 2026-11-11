<script lang="ts">
	// A question of the Daily Trivia, as the production client's: "Question 2 of 5 · Geography"; its
	// text, big, in a panel; while it's read, "Get ready…" under it, with no options and no timer;
	// once they open, the four options in the server's order for this player, each with the letter
	// and the color of its place on screen, and the time to answer, counted on the device, yellow in
	// its last seconds. A tap, a click, 1 to 4 or A to D, or the d-pad and A pick one, once: it shows
	// ringed and the rest dimmed, with "Answer sent", and no right or wrong until the end. The options
	// stay buttons once spent, so that the d-pad keeps its place. The focus is never taken: the
	// screen gives it back to the place it had as the next question's options open.
	import AnswerTile from '@partydita/game-kit/AnswerTile';
	import { answerKeys } from '@partydita/game-kit/answerKeys';
	import Panel from '@partydita/game-kit/Panel';
	import Timer from '@partydita/game-kit/Timer';
	import type { ServerClock } from '@partydita/core';
	import type { TileLook } from '@partydita/game-kit';
	import type { I18n } from '@partydita/ui';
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
	/** How each place stands: open, or once picked or timed out, the pick ringed and the rest dimmed. */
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
	<Panel>
		<p class="text">{asking.question.question.text}</p>
	</Panel>
	{#if !asking.open}
		<p class="ready">{i18n.t('daily.getReady')}</p>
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
		{#if asking.picked !== null}
			<p class="sent" role="status">{i18n.t('daily.sent')}</p>
		{/if}
	{/if}
</div>

<style>
	.question {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 24px;
		margin-bottom: 10px;
	}

	.where {
		color: var(--kit-muted);
		font-weight: 700;
	}

	.text {
		font-size: 22px;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
	}

	.ready {
		margin-top: 14px;
		color: var(--kit-muted);
		font-size: 16px;
		text-align: center;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 14px 0 0;
		padding: 0;
		list-style: none;
	}

	.sent {
		margin-top: 10px;
		color: var(--kit-muted);
		text-align: center;
	}
</style>
