<script lang="ts">
	// The offer under a finished Daily Trivia's result, inside an Activity in a server's channel, on a
	// card: the Daily Trivia's calendar in a disc beside "Want the Daily Trivia to arrive here every
	// day?", a round close at the line's end, which hides it for good on the device, and "Add it to
	// this channel", a lesser action than sharing, which waits while its link comes and opens
	// Discord's page that adds the app to the server; and the line under it, which screen readers
	// hear, that says why a press failed. Nothing where it isn't offered. It asks whether to offer it
	// as it first shows, and as it closes, the focus goes where its caller says, rather than nowhere.
	// To a group between games (`night`), the same offer in fewer words, in one row on a computer:
	// "Want the Daily Trivia in this channel?", under it what it is and who can add it, "Add it" and the
	// close; on a short screen, without what's under the question, so that the lobby stays in sight.
	import GameButton from '@partydita/game-kit/GameButton';
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { Icon, IconButton, type I18n } from '@partydita/ui';
	import { onMount } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { DailyChannel } from './dailyChannel';

	let {
		i18n,
		channel,
		night = false,
		onClosed,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Whether it's offered, and what its button and close do. */
		channel: DailyChannel;
		/** To a group between games, rather than under a finished play's result. */
		night?: boolean;
		/** It closed, from under the focus. */
		onClosed: () => void;
	} = $props();

	const id = $props.id();
	const offer = $derived(fromStore(channel));
	onMount(() => channel.ask());
</script>

{#if offer.current.kind === 'offered'}
	{@const { opening, failure } = offer.current}
	<section class={{ offer: true, night }} aria-labelledby="{id}-ask">
		<div class="head">
			<span class="mark"><Icon name="calendar" /></span>
			<div class="words">
				<p class="ask" id="{id}-ask">
					{i18n.t(night ? 'daily.channelNightAsk' : 'daily.channelAsk')}
				</p>
				{#if night}
					<p class="about">{i18n.t('daily.channelNightAbout', { count: DAILY_QUESTIONS })}</p>
				{/if}
			</div>
			<IconButton
				icon="close"
				label={i18n.t('daily.channelClose')}
				onclick={() => {
					channel.close();
					onClosed();
				}}
			/>
		</div>
		<div class="add">
			<GameButton look="secondary" small={night} waiting={opening} onclick={() => channel.open()}>
				{i18n.t(night ? 'daily.channelNightAdd' : 'daily.channelAdd')}
			</GameButton>
		</div>
		<!-- There while it says nothing too, so that screen readers hear what it comes to say. -->
		<p class={{ said: true, quiet: failure === null }} role="status">
			{failure === null ? '' : i18n.t(failure)}
		</p>
	</section>
{/if}

<style>
	/* A card on the sky, as the stats' one, one piece under the other. */
	.offer {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	/* The calendar and the question, and the close at the line's end. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	/* The Daily Trivia's calendar, in its own accent, in a disc of the raised tone. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-tip);
	}

	p {
		margin: 0;
	}

	.words {
		flex: 1;
		min-width: 0;
	}

	.ask {
		font: var(--ui-text-subheading);
	}

	.about {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.said {
		font-weight: 700;
		text-align: center;
	}

	/* With nothing to say, it stays for screen readers, out of the way, taking no room and no gap. */
	.quiet {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* On a computer, at the start of a wider column, as wide as its words, as the share's buttons. */
	:global([data-layout='computer']) .add {
		align-self: flex-start;
		min-width: 10em;
	}

	:global([data-layout='computer']) .said {
		text-align: start;
	}

	/* Between games, over a lobby, on a card as the night's standing over it: the calendar, the words
	   and the close, and "Add it" at the end of the line under them. */
	.night {
		gap: var(--ui-space-2);
		padding: var(--ui-space-3) var(--ui-space-2) var(--ui-space-3) var(--ui-space-4);
	}

	.night .add {
		align-self: flex-end;
		padding-inline-end: var(--ui-space-2);
	}

	/* On a computer, all in one line, the close at its end. On a short screen too, with the question
	   alone, so that the lobby stays in sight: what it is stays for screen readers. The page's root
	   says how short it lays out, as a media query can't where the interface draws bigger than the
	   screen's own size. */
	:global([data-layout='computer']) .night,
	:global(html[data-short~='700']) .night {
		flex-flow: row wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-2) var(--ui-space-3);
	}

	:global([data-layout='computer']) .night .head,
	:global(html[data-short~='700']) .night .head {
		display: contents;
	}

	:global([data-layout='computer']) .night .words,
	:global(html[data-short~='700']) .night .words {
		flex: 1 1 7rem;
	}

	:global([data-layout='computer']) .night .add,
	:global(html[data-short~='700']) .night .add {
		align-self: center;
		min-width: 0;
		padding: 0;
	}

	:global([data-layout='computer']) .night .head > :global(button),
	:global(html[data-short~='700']) .night .head > :global(button) {
		order: 1;
	}

	:global([data-layout='computer']) .night .said:not(.quiet),
	:global(html[data-short~='700']) .night .said:not(.quiet) {
		flex: 1 0 100%;
		order: 2;
	}

	:global(html[data-short~='700']) .night {
		gap: var(--ui-space-2);
		padding-block: var(--ui-space-2);
	}

	:global(html[data-short~='700']) .night .ask {
		font: var(--ui-text-small);
		font-weight: 700;
	}

	:global(html[data-short~='700']) .night .mark {
		display: none;
	}

	:global(html[data-short~='700']) .night .about {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
