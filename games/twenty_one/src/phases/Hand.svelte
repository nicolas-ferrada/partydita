<script lang="ts">
	// A hand, as it's played and as it settles: one screen in the production client, its parts
	// changing with the phase. On the hand that counts double, its banner over the table, beating as
	// the hand comes. The table's top: whom the player plays against while the hand is played, or the
	// game's goal, and the deck every card flies from. Then the player's own hand, or that they watch
	// this one, then their rivals' on a card, then every other table's on another, one after another,
	// each one's first card and backs, and whether they stood. Cards fly in from the deck only for a
	// hand this screen saw dealt. As the hand settles, "Let's see the cards!" and every hand still face
	// down but its own, until every hand turns, at once (`turned`): then the verdict at the player's
	// table, every card, how each hand ended and everyone's points on a card, sliding from where they
	// stood before the hand. In streamer mode, until every hand turned, the player's own hand shows as
	// the table shows anyone's, the rest of it in the secret card alone, and Hit and Stand stay while
	// the table sees it played, so that neither a 21 nor a bust shows by their going. In the
	// audience, the player's hand is the audience's seat's, whose decisions they vote on, their vote
	// kept until the decision is another; and once every hand turned, under the player's hand, for
	// everyone, the audience's last decision of the hand, once the room shows it.
	// On a computer, the same pieces in the width, as the founder's design boards draw them: the
	// player's hand at the center with bigger cards, and under it, every other hand a card of its own
	// in a grid, with their points, the rivals beside the other tables.
	import {
		AudienceLine,
		namesList,
		Panel,
		pointsOf,
		Pop,
		type ChoiceTap,
		type PlaceFocus,
	} from '@partydita/game-kit';
	import type { TwentyOneGame } from '@partydita/protocol';
	import { decisionKeyOf, handVoteKeyOf, votedOf, voteWordOf } from '../audience';
	import type { Cheer } from '../cheer';
	import { dealPlaceOf, type DealPlace } from '../deal';
	import { TWENTY_ONE } from '../lobby/options';
	import { decisionOf, mineOf, openOf, type Decision } from '../mine';
	import Deck from '../parts/Deck.svelte';
	import HandRow from '../parts/HandRow.svelte';
	import MyHand from '../parts/MyHand.svelte';
	import Points from '../parts/Points.svelte';
	import type { Play } from '../play';
	import {
		faceOf,
		rowStatusOf,
		sayVerdict,
		seatResultOf,
		streamedHandOf,
		verdictOf,
	} from '../result';
	import type { Screen } from '../screen';
	import { otherRowsOf, rowsOf } from '../table';

	let {
		play,
		game,
		screen,
		dealing,
		cheer,
		deciding,
		failed = false,
		focus,
		turned,
		scores,
	}: {
		play: Play;
		game: Exclude<TwentyOneGame, { readonly phase: 'game_over' }>;
		screen: Screen;
		/** This screen saw the hand dealt: its cards fly in from the deck. */
		dealing: boolean;
		/** What of the player's own hand the screen cheers, in whichever hand. */
		cheer: Cheer | null;
		/** A hit or a stand is on its way. */
		deciding: boolean;
		/** The last hit or stand was refused or got no answer. */
		failed?: boolean;
		/** Hit's and Stand's places, which the next hand's take the focus back in. */
		focus: PlaceFocus;
		/** Every hand of the result turned face up, on the server's clock. */
		turned: boolean;
		/** Everyone's points as the screen shows them: before the hand, until every hand turned. */
		scores: Readonly<Record<string, number>>;
	} = $props();

	// The deck's own element, once it shows, which every card flies from.
	let deck = $state<HTMLElement>();
	const fromDeck = (): HTMLElement | undefined => deck;

	const view = $derived(game.view);
	const played = $derived(game.phase === 'play' ? game.view : null);
	const settled = $derived(game.phase === 'result' ? game.view : null);
	// How the hand ended, once every hand turned: nothing of it shows before.
	const ended = $derived(turned ? settled : null);
	const rows = $derived(rowsOf(view, play.you));
	const others = $derived(otherRowsOf(rows.others));
	// The player's cards, and whether their hand went over or made 21, are their own view's until
	// every hand turned, which only the secret card shows in streamer mode.
	const covered = $derived(screen.streamerMode && !turned);
	const mine = $derived.by(() => {
		if (screen.watching) return null;
		return covered ? streamedHandOf(view, play.you) : mineOf(game, screen.own, play.you);
	});
	const open = $derived(openOf(game, mine));
	const cheered = $derived(!covered && cheer?.hand === view.hand ? cheer.kind : null);

	// In the audience, the member's last vote, on the decision it was for: the room answers it with no
	// view, so it's kept here until the decision is another.
	let tap = $state.raw<ChoiceTap<Decision> | null>(null);
	const question = $derived(
		screen.inAudience && open && mine !== null ? decisionKeyOf(view.hand, mine) : null,
	);
	const voted = $derived(
		question === null ? null : votedOf(tap, { question, heard: screen.own, failed }),
	);

	// The audience's last decision of the hand, once every hand turned and the room shows it.
	const voteKey = $derived(
		ended === null ? null : handVoteKeyOf(screen.crowd?.last ?? null, view.hand),
	);

	const caption = $derived.by(() => {
		if (settled !== null) {
			const seats = mine === null ? [] : [play.you, ...rows.rivals];
			return sayVerdict(play.t, play.nameOf, verdictOf(settled, seats, turned));
		}
		return rows.rivals.length > 0
			? play.t('table.against', {
					names: namesList(
						rows.rivals.map((id) => play.nameOf(id)),
						play.t('and'),
					),
				})
			: play.t('table.goal');
	});

	/** A seat's place in the deal, where this screen saw the hand dealt. */
	const place = (id: string): DealPlace | null => (dealing ? dealPlaceOf(view, id) : null);

	const decide = (decision: Decision): void => {
		const action = decisionOf(view, decision, { open, deciding, voted });
		if (action === null) return;
		if (question !== null) tap = { choice: decision, question, heard: screen.own };
		play.send('decide', action);
	};
</script>

{#snippet row(id: string)}
	{@const hand = view.hands[id]}
	{#if hand}
		{@const face = faceOf(hand, turned)}
		{@const status = rowStatusOf(
			play.t,
			play.kit,
			face,
			ended === null ? null : seatResultOf(ended, id),
			played !== null,
		)}
		<HandRow
			{play}
			{id}
			cards={face.cards}
			hidden={face.hidden}
			status={status.text}
			tone={status.tone}
			points={pointsOf(play.kit, scores[id] ?? 0)}
			settled={settled !== null}
			place={place(id)}
			deck={fromDeck}
		/>
	{/if}
{/snippet}

{#if view.double}
	<div class="double">
		<Pop trigger={view.hand} to={1.12} duration={600}>
			<Panel highlight yellow>
				<p class="banner">{play.t('double')}</p>
			</Panel>
		</Pop>
	</div>
{/if}
<Panel>
	<div class="top">
		<p class="words">
			<span class="title">{play.t('table.title')}</span>
			<span class="caption">{caption}</span>
		</p>
		<Deck bind:element={deck} />
	</div>
</Panel>
<div class="mine">
	{#if mine === null}
		<Panel><p class="watching">{play.t('watching')}</p></Panel>
	{:else}
		<MyHand
			{play}
			hand={view.hand}
			{mine}
			{open}
			cheer={cheered}
			waiting={deciding || !screen.live}
			restore={focus.restore}
			ondecide={decide}
			place={place(play.you)}
			deck={fromDeck}
			settled={settled !== null}
			result={ended === null ? null : seatResultOf(ended, play.you)}
			audience={screen.inAudience}
			{voted}
		/>
	{/if}
</div>
{#if voteKey !== null}
	<div class="audience">
		<AudienceLine
			kit={play.kit}
			game={TWENTY_ONE}
			{voteKey}
			option={(index) => voteWordOf(play.t, index)}
		/>
	</div>
{/if}
<div class={{ rows: true, both: rows.rivals.length > 0 && others.length > 0 }}>
	{#if rows.rivals.length > 0}
		<div class="group rivals">
			{#each rows.rivals as id (id)}
				{@render row(id)}
			{/each}
		</div>
	{/if}
	{#if others.length > 0}
		<p class="others">{play.t('table.others')}</p>
		<div class="group tables">
			{#each others as other (other.id)}
				{#if other.divided}
					<hr class="divider" />
				{/if}
				{@render row(other.id)}
			{/each}
		</div>
	{/if}
</div>
{#if ended}
	<Points {play} view={ended} />
{/if}

<style>
	p {
		margin: 0;
	}

	.double {
		margin-bottom: 10px;
	}

	/* The production client's banner keeps 8 px over and under its words, less than a panel's 14. */
	.banner {
		margin: -6px 0;
		font-size: 18px;
		font-weight: 900;
		text-align: center;
	}

	/* The table's top: its title and caption, and the deck at the row's end. */
	.top {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.title {
		font-size: 18px;
		font-weight: 900;
	}

	.caption {
		font-weight: 700;
	}

	.mine {
		margin-top: var(--ui-space-3);
	}

	.watching {
		font-weight: 700;
		text-align: center;
	}

	.audience {
		margin-top: 6px;
	}

	.rows {
		margin-top: var(--ui-space-3);
	}

	/* The rows of a table, or of the other tables, on a group's card. */
	.group {
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.others {
		margin: var(--ui-space-4) 0 var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	.others:first-child {
		margin-top: 0;
	}

	/* A line between two tables, across the whole card, as a group's rows are divided. */
	.divider {
		height: 0;
		margin: var(--ui-space-1) calc(-1 * var(--ui-space-3));
		border: 0;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* On a computer, the hands under the player's are a row of cards, as the founder's design boards
	   draw them: each group a grid of them, as many to a row as fit, each table after another from a
	   row of its own, under the line between them. */
	:global(html[data-layout='computer']) .group {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 11.5rem), 1fr));
		gap: var(--ui-space-3);
		padding: 0;
		border-radius: 0;
		background: none;
	}

	:global(html[data-layout='computer']) .divider {
		grid-column: 1 / -1;
		margin: 0;
	}

	/* With rivals and other tables both, the rivals at the left, set apart from the other tables
	   beside them under their words, their first cards in one row. */
	:global(html[data-layout='computer']) .both {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		column-gap: var(--ui-space-6);
		align-items: start;
	}

	:global(html[data-layout='computer']) .both > .rivals {
		grid-area: 2 / 1;
	}

	:global(html[data-layout='computer']) .both > .others {
		grid-area: 1 / 2;
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .both > .tables {
		grid-area: 2 / 2;
	}
</style>
