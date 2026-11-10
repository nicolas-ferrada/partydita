<script lang="ts">
	// The player's own hand as it's played and as it settles, as the production client draws it, on
	// their screen alone: ringed in pink while it waits on them; "Your hand" and its total, both of a
	// soft one while it's played and the one it settled with once it settled, which shakes as it goes
	// over 21, and none until their own view of it comes; a 21 on the deal cheered with its words and
	// confetti, or one a hit made with its own, only as news; their cards, in from the deck with the
	// deal where this screen saw it dealt; while it's played, that the others see only the first; and,
	// while it's open, Hit and Stand side by side, which wait while either is on its way, or, once it's
	// done, how it stands, waiting for the others. Once the hand settled, how it stands alone, until
	// every hand turned, then how it ended, with the points it scored, in place of the cheer's words.
	// Covered, on a stream page until every hand turned, it's the table's first card and backs, with
	// no total and no ring, and "Hidden on stream" where Hit and Stand or how it stands would show.
	// In the audience, it's the audience's seat's, "The audience's hand", whose Hit and Stand vote,
	// under what the member votes: that the most voted is played, and once they voted, what.
	import { Confetti, GameButton, HiddenOnStream, Panel, Pop, Shake } from '@partydita/game-kit';
	import {
		TWENTY_ONE_BEST,
		twentyOneHandValue,
		type TwentyOneSeatResult,
	} from '@partydita/protocol';
	import type { Attachment } from 'svelte/attachments';
	import type { CheerKind } from '../cheer';
	import type { DealPlace } from '../deal';
	import { rowLabel, totalText } from '../labels';
	import { stateOf, type Decision, type ShownCards } from '../mine';
	import type { Play } from '../play';
	import { CARD_WIDTHS, overlaps } from '../row';
	import CardRow from './CardRow.svelte';
	import HandResult from './HandResult.svelte';

	let {
		play,
		hand,
		mine,
		open,
		covered = false,
		cheer,
		waiting,
		restore,
		ondecide,
		place,
		deck,
		settled = false,
		result = null,
		audience = false,
		voted = null,
	}: {
		play: Play;
		/** The hand's number, which each of its beats is keyed on. */
		hand: number;
		mine: ShownCards;
		/** It waits on the player. */
		open: boolean;
		/**
		 * Drawn on a stream page before every hand turned: what's left of it once the table's first
		 * card and backs show is the player's own.
		 */
		covered?: boolean;
		/** What of it the screen cheers, or null. */
		cheer: CheerKind | null;
		/** Hit and Stand wait: one is on its way, or the room opens again. */
		waiting: boolean;
		/** Gives the focus back to Hit or Stand, where one had it last hand. */
		restore: Attachment<HTMLElement>;
		ondecide: (decision: Decision) => void;
		/** The player's place in the deal, where this screen saw the hand dealt, or null. */
		place: DealPlace | null;
		/** The deck the cards fly from. */
		deck: () => Element | null | undefined;
		/** The hand settled: nobody plays it any more. */
		settled?: boolean;
		/** How it ended, as the server says, once every hand turned; else null. */
		result?: TwentyOneSeatResult | null;
		/** The player is in the audience: the hand is its seat's, and a press votes. */
		audience?: boolean;
		/** In the audience, what the member voted on the decision open, or null. */
		voted?: Decision | null;
	} = $props();

	// Until their own view of the hand comes, their cards show as the table's, with no total.
	const known = $derived(mine.hidden === 0);
	const total = $derived(known ? totalText(play.t, mine.cards, settled) : '');
	const over = $derived(known && twentyOneHandValue(mine.cards).total > TWENTY_ONE_BEST);
	const state = $derived(play.t(`state.${stateOf(mine, !settled)}`));
	const count = $derived(mine.cards.length + mine.hidden);
	// The cheer's words give way to the player's line once it shows, as how the hand stands does; the
	// confetti, a burst thrown once, plays out.
	const cheered = $derived(result === null ? cheer : null);
</script>

<div class="mine">
	<Panel highlight={open}>
		<div class="head">
			<p class="title">{play.t(audience ? 'audience.hand' : 'hand.title')}</p>
			<Shake trigger={over ? hand : null}>
				<p class="total">{total}</p>
			</Shake>
		</div>
		{#if cheered === 'natural'}
			<div class="cheer">
				<Pop trigger={hand} to={1.4} duration={700}>
					<p class="natural">{play.t('state.natural')}</p>
				</Pop>
			</div>
		{:else if cheered === 'twentyOne'}
			<div class="cheer">
				<Pop trigger={hand} to={1.3}>
					<p class="twenty-one">{play.t('state.twentyOne')}</p>
				</Pop>
			</div>
		{/if}
		<div class="cards">
			<CardRow
				cards={mine.cards}
				hidden={mine.hidden}
				width={CARD_WIDTHS.own}
				overlap={overlaps(count, true)}
				label={rowLabel(play.t, mine.cards, mine.hidden, settled)}
				{place}
				{deck}
			/>
		</div>
		{#if !settled}
			<p class="hint">{play.t('hand.hint')}</p>
		{/if}
		{#if covered}
			<p class="covered"><HiddenOnStream kit={play.kit} compact /></p>
		{:else if open}
			{#if audience}
				<p class="vote">
					{voted === null
						? play.t('audience.decide')
						: play.t('audience.voted', { choice: play.t(`hand.${voted}`) })}
				</p>
			{/if}
			<div class="actions" {@attach restore}>
				<GameButton paired place="hit" {waiting} onclick={() => ondecide('hit')}>
					{play.t('hand.hit')}
				</GameButton>
				<GameButton paired outlined place="stand" {waiting} onclick={() => ondecide('stand')}>
					{play.t('hand.stand')}
				</GameButton>
			</div>
		{:else if result}
			<div class="result">
				<HandResult {play} {result} {hand} />
			</div>
		{:else if settled}
			<p class="state">{state}</p>
		{:else}
			<p class="state">{play.t('hand.waiting', { state })}</p>
		{/if}
	</Panel>
	{#if cheer === 'natural'}
		<Confetti count={90} />
	{/if}
</div>

<style>
	/* The confetti's place: the hand's panel. */
	.mine {
		position: relative;
	}

	p {
		margin: 0;
	}

	.head {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.title {
		flex: 1;
		min-width: 0;
		font-weight: 800;
	}

	/* A line tall even with no total yet, so that nothing moves as the player's own view comes. */
	.total {
		min-height: 1.2em;
		font-size: 26px;
		font-weight: 900;
		line-height: 1.2;
	}

	.cheer {
		margin-top: 4px;
		text-align: center;
	}

	.natural,
	.twenty-one {
		color: var(--kit-yellow);
		font-weight: 900;
		line-height: 1.2;
	}

	.natural {
		font-size: 30px;
	}

	.twenty-one {
		font-size: 24px;
	}

	.cards {
		display: flex;
		justify-content: center;
		margin-top: 8px;
	}

	.hint {
		margin-top: 4px;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
		text-align: center;
	}

	/* Two equal halves 8 px apart, no wider than the production client's column. */
	.actions {
		display: flex;
		gap: 8px;
		max-width: var(--kit-piece);
		margin: 10px auto 0;
	}

	/* The production client's: 10 px under the hint, 8 over Hit and Stand. */
	.vote {
		margin-top: 10px;
		font-weight: 700;
		text-align: center;
	}

	.vote + .actions {
		margin-top: 8px;
	}

	.result {
		margin-top: 10px;
	}

	.covered {
		margin-top: 10px;
		text-align: center;
	}

	.state {
		margin-top: 10px;
		font-weight: 700;
		text-align: center;
	}
</style>
