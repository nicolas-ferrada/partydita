<script lang="ts">
	// The offer under a finished Daily Trivia's result, inside an Activity in a server's channel, on a
	// card: the Daily Trivia's calendar in a disc beside "Want the Daily Trivia to arrive here every
	// day?", a round close at the line's end, which hides it for good on the device, and "Add it to
	// this channel", a lesser action than sharing, which waits while its link comes and opens
	// Discord's page that adds the app to the server; and the line under it, which screen readers
	// hear, that says why a press failed. Nothing where it isn't offered. It asks whether to offer it
	// as it first shows, and as it closes, the focus goes where its caller says, rather than nowhere.
	import GameButton from '@partydita/game-kit/GameButton';
	import { Icon, IconButton, type I18n } from '@partydita/ui';
	import { onMount } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { DailyChannel } from './dailyChannel';

	let {
		i18n,
		channel,
		onClosed,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Whether it's offered, and what its button and close do. */
		channel: DailyChannel;
		/** It closed, from under the focus. */
		onClosed: () => void;
	} = $props();

	const id = $props.id();
	const offer = $derived(fromStore(channel));
	onMount(() => channel.ask());
</script>

{#if offer.current.kind === 'offered'}
	{@const { opening, failure } = offer.current}
	<section class="offer" aria-labelledby="{id}-ask">
		<div class="head">
			<span class="mark"><Icon name="calendar" /></span>
			<p class="ask" id="{id}-ask">{i18n.t('daily.channelAsk')}</p>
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
			<GameButton look="secondary" waiting={opening} onclick={() => channel.open()}>
				{i18n.t('daily.channelAdd')}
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

	.ask {
		flex: 1;
		min-width: 0;
		font: var(--ui-text-subheading);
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
</style>
