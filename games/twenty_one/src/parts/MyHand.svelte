<script lang="ts">
	// The player's own hand as it's played and as it settles, as the production client draws it, on
	// their screen alone, at the foot of their table's card, which is ringed while it waits on them:
	// "Your hand" and its total, both of a soft one while it's played and the one it settled with
	// once it settled, which shakes as it goes over 21, and none until their own view of it comes;
	// their cards, in from the deck with the deal where this screen saw it dealt; while it's played,
	// that the others see only the first; and, while it's open, Hit and Stand side by side, which wait
	// while either is on its way, or, once it's done, how it stands, waiting for the others, in their
	// place, kept unseen while the hand is played, so that nothing moves as the player decides; over
	// it, a 21 on the deal cheered with its words and confetti, or one a hit made with its own, only as
	// news. Once the hand settled, how it stands alone, until every hand turned, then how it ended,
	// with the points it scored, in place of the cheer's words: on a computer, where the table sits in
	// the middle of the height, over the hint's and Hit and Stand's place, still kept, so that the
	// table keeps its height as the hand settles and turns.
	// In the audience, it's the audience's seat's, "The audience's hand", whose Hit and Stand vote,
	// under what the member votes: that the most voted is played, and once they voted, what.
	// On a computer, its cards are bigger, and Hit and Stand taller, both still the same size.
	import { Confetti, GameButton, Pop, Shake } from '@partydita/game-kit';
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

<!-- Hit and Stand, under what the player votes in the audience; `live` while the hand waits on the
     player, else their place alone, with no press and no place for the focus to come back to. -->
{#snippet decisions(live: boolean)}
	<div class="decisions">
		{#if audience}
			<p class="vote">
				{voted === null
					? play.t('audience.decide')
					: play.t('audience.voted', { choice: play.t(`hand.${voted}`) })}
			</p>
		{/if}
		<div class="actions" {@attach live && restore}>
			<GameButton
				paired
				{...live ? { place: 'hit' } : {}}
				{waiting}
				onclick={() => live && ondecide('hit')}
			>
				{play.t('hand.hit')}
			</GameButton>
			<GameButton
				paired
				{...live ? { place: 'stand' } : {}}
				{waiting}
				onclick={() => live && ondecide('stand')}
			>
				{play.t('hand.stand')}
			</GameButton>
		</div>
	</div>
{/snippet}

<div class="mine">
	<div class="head">
		<p class="title">{play.t(audience ? 'audience.hand' : 'hand.title')}</p>
		<Shake trigger={over ? hand : null}>
			<p class="total">{total}</p>
		</Shake>
	</div>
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
	{#if open}
		<div class="then">{@render decisions(true)}</div>
	{:else}
		<!-- How it stands, cheered where it's news, or how it ended, over Hit and Stand's place, kept
		     unseen while the hand is played, so that nothing moves as the player decides; once it
		     settled, over the hint's too, which only a computer's styles keep. -->
		<div class="then">
			{#if result}
				<div class="result">
					<HandResult {play} {result} {hand} />
				</div>
			{:else}
				<div class="said">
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
					<p class="state">{settled ? state : play.t('hand.waiting', { state })}</p>
				</div>
			{/if}
			<div class={{ kept: true, settled }} aria-hidden="true" inert>
				{#if settled}
					<p class="hint">{play.t('hand.hint')}</p>
				{/if}
				{@render decisions(false)}
			</div>
		</div>
	{/if}
	{#if cheer === 'natural'}
		<Confetti count={90} />
	{/if}
</div>

<style>
	/* The confetti's place: the hand. */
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
		font: var(--ui-text-subheading);
	}

	/* A line tall even with no total yet, so that nothing moves as the player's own view comes. The
	   number that counts, big, as the design draws it. */
	.total {
		min-height: 1.15em;
		font-size: 34px;
		font-weight: 700;
		line-height: 1.15;
	}

	/* What closes the hand, and what says how it stands, in one place: each the other's place while
	   the hand is played, so that it keeps the larger, Hit and Stand's. */
	.then {
		display: grid;
	}

	.then > * {
		grid-area: 1 / 1;
		min-width: 0;
	}

	.kept {
		visibility: hidden;
	}

	/* On a phone, the table sits at the top, where it's short of room under the strip: once the hand
	   settled, it gives up the hint's and Hit and Stand's place. */
	:global(html:not([data-layout='computer'])) .kept.settled {
		display: none;
	}

	/* Over how the hand stands, where Hit and Stand were: as far under the hint as they were, and its
	   line and the state's within their place. */
	.cheer {
		margin-top: 10px;
		text-align: center;
	}

	.cheer + .state {
		margin-top: 0;
	}

	.natural,
	.twenty-one {
		color: var(--ui-primary);
		font-weight: 700;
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
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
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

	.state {
		margin-top: 10px;
		font-weight: 700;
		text-align: center;
	}

	/* On a computer, where the player's table has the width: its cards bigger, and Hit and Stand
	   taller, as an answer, in a subheading's words. */
	:global(html[data-layout='computer']) .cards {
		--card-grow: 1.5;
		margin-top: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .actions {
		--ui-size-control: var(--ui-size-option);
		--ui-text-button: var(--ui-text-subheading);
	}
</style>
