<script lang="ts">
	// A hand, as it's played and as it settles: one screen in the production client, its parts
	// changing with the phase. On the hand that counts double, its banner over the table, beating as
	// the hand comes. Then the player's table, one card ringed while the hand waits on them: "Your
	// table", and under it whom they play against while the hand is played, or the game's goal where
	// they sit alone, and the deck every card flies from; their rivals' hands in a well, each one's
	// first card and backs and whether they stood; "vs" on a line across the card; and their own hand.
	// One who watches reads that they do, with no table. Then every other table, a line each on one
	// card under "Other tables": who sits there, a check on who stood, and once every hand turned, who
	// won there; no cards. Cards fly in from the deck only for a hand this screen saw dealt, round the
	// player's table, whose cards alone show. As the hand settles, "Let's see the cards!" and every
	// hand still face down but its own, until every hand turns, at once (`turned`): then the verdict
	// at the player's table and at each other one, every card, how each hand ended, and everyone's
	// points on a card, sliding from where they stood before the hand. In streamer mode, until every
	// hand turned, the player's own hand shows as the table shows anyone's, the rest of it in the
	// secret card alone, and Hit and Stand stay while the table sees it played, so that neither a 21
	// nor a bust shows by their going. In the audience, the player's hand is the audience's seat's,
	// whose decisions they vote on, their vote kept until the decision is another; and once every
	// hand turned, under the player's table, for everyone, the audience's last decision of the hand,
	// once the room shows it.
	// The same pieces on every layout: a computer puts the other tables and the points in a narrow
	// column at the right of the player's table, and the well puts two rivals in a row where they fit.
	// The points are there from the first moment of the hand, everyone where they stood before it,
	// the same list sliding once every hand turned: a phone shows them only then, under the table,
	// and a computer's column holds them all along, so that the table and its column stand centered
	// together, the same size through the hand. On a computer too, where the hand sits in the middle
	// of the height, every line the hand's result brings keeps its place from the start, unseen, so
	// that nothing moves as the hand settles and turns: the player's hint and Hit and Stand, each
	// other table's verdict, and the audience's line while its seat plays.
	import {
		AudienceLine,
		namesList,
		Panel,
		Pop,
		watchingLineOf,
		type ChoiceTap,
		type PlaceFocus,
	} from '@partydita/game-kit';
	import { AUDIENCE_SEAT, type TwentyOneGame } from '@partydita/protocol';
	import { decisionKeyOf, handVoteKeyOf, votedOf, voteWordOf } from '../audience';
	import type { Cheer } from '../cheer';
	import { dealPlaceOf, type DealPlace } from '../deal';
	import { TWENTY_ONE } from '../lobby/options';
	import { decisionOf, mineOf, openOf, type Decision } from '../mine';
	import Deck from '../parts/Deck.svelte';
	import HandRow from '../parts/HandRow.svelte';
	import MyHand from '../parts/MyHand.svelte';
	import Points from '../parts/Points.svelte';
	import TableLine from '../parts/TableLine.svelte';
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
	import { rowsOf, tableLinesOf } from '../table';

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
	const lines = $derived(tableLinesOf(view, rows.others, settled, turned));
	// The player's cards, and whether their hand went over or made 21, are their own view's until
	// every hand turned, which only the secret card shows in streamer mode.
	const covered = $derived(screen.streamerMode && !turned);
	const mine = $derived.by(() => {
		if (screen.watching) return null;
		return covered ? streamedHandOf(view, play.you) : mineOf(game, screen.own, play.you);
	});
	const open = $derived(openOf(game, mine));
	const cheered = $derived(!covered && cheer?.hand === view.hand ? cheer.kind : null);
	// The player's table, whose cards alone the screen draws: none for one who watches.
	const seats = $derived(mine === null ? [] : [play.you, ...rows.rivals]);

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
	// The audience's seat plays this hand, so that the line of its vote may come once it turned.
	const seated = $derived(view.players.includes(AUDIENCE_SEAT));

	const caption = $derived.by(() => {
		if (settled !== null) return sayVerdict(play.t, play.nameOf, verdictOf(settled, seats, turned));
		return rows.rivals.length > 0
			? play.t('table.against', {
					names: namesList(
						rows.rivals.map((id) => play.nameOf(id)),
						play.t('and'),
					),
				})
			: play.t('table.goal');
	});

	/** A seat's place in the deal round the player's table, where this screen saw the hand dealt. */
	const place = (id: string): DealPlace | null => (dealing ? dealPlaceOf(view, id, seats) : null);

	const decide = (decision: Decision): void => {
		const action = decisionOf(view, decision, { open, deciding, voted });
		if (action === null) return;
		if (question !== null) tap = { choice: decision, question, heard: screen.own };
		play.send('decide', action);
	};
</script>

{#snippet rival(id: string)}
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
<div class="hand">
	<div class="main">
		{#if mine === null}
			<Panel><p class="watching">{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
		{:else}
			<Panel highlight={open}>
				<div class="table">
					<div class="across">
						<div class="top">
							<p class="words">
								<span class="title">{play.t('table.title')}</span>
								<span class="caption">{caption}</span>
							</p>
							<Deck bind:element={deck} />
						</div>
						{#if rows.rivals.length > 0}
							<div class="rivals">
								{#each rows.rivals as id (id)}
									{@render rival(id)}
								{/each}
							</div>
							<p class="vs"><span>{play.t('table.vs')}</span></p>
						{/if}
					</div>
					<div class="own">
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
					</div>
				</div>
			</Panel>
		{/if}
		<!-- While the audience's seat plays the hand, the line of its vote keeps its place, unseen
		     until the room shows it, which only a computer's styles keep. -->
		{#if seated || voteKey !== null}
			<div class={{ audience: true, unsaid: voteKey === null }}>
				<AudienceLine
					kit={play.kit}
					game={TWENTY_ONE}
					{voteKey}
					option={(index) => voteWordOf(play.t, index)}
					keep={seated}
				/>
			</div>
		{/if}
	</div>
	<!-- The other tables and the points: the points from the first moment of the hand, the same list
	     sliding once every hand turned, which a phone's styles show only then. -->
	<div class={{ side: true, quiet: lines.length === 0 && ended === null }}>
		{#if lines.length > 0}
			<div class="tables">
				<p class="others">{play.t('table.others')}</p>
				<ul class="lines">
					{#each lines as line (line.seats[0]?.id)}
						<TableLine {play} {line} />
					{/each}
				</ul>
			</div>
		{/if}
		<div class={{ standings: true, turned: ended !== null }}>
			<Points {play} {game} {turned} />
		</div>
	</div>
</div>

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

	/* The player's table, then the other tables and the points, one under another; on a computer,
	   these in a narrow column at its right, the points there from the first moment of the hand, so
	   that the table and the column stand as one block, centered, which never changes its size. */
	.hand {
		--side: 250px;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .hand {
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--side);
		column-gap: var(--ui-space-5);
		align-items: start;
	}

	:global(html[data-layout='computer']) .side {
		grid-column: 2;
	}

	.side {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	/* On a phone, the table sits at the top, where what comes under it moves only what's under it,
	   and a hand is short of room under the strip: the points show once every hand turned, as before
	   then they'd only take room from the table, and the places of the lines that come with them are
	   a computer's, where the hand sits in the middle of the height. */
	:global(html:not([data-layout='computer'])) .side.quiet,
	:global(html:not([data-layout='computer'])) .standings:not(.turned),
	:global(html:not([data-layout='computer'])) .audience.unsaid,
	:global(html:not([data-layout='computer'])) .audience :global(.kept) {
		display: none;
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

	/* The rivals, across the table from the player: a well of the sheet's tone in the table's card,
	   two to a row where two fit. Close under the top and over "vs", as the design draws them, so
	   that a phone holds five at the game, and the points, with no scroll. */
	.rivals {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
		column-gap: var(--ui-space-4);
		margin-top: 10px;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-group);
		background: var(--ui-sheet);
	}

	/* "vs", on a line across the card between the rivals and the player. */
	.vs {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin-top: 6px;
		font: var(--ui-text-chip);
	}

	.vs::before,
	.vs::after {
		flex: 1;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
		content: '';
	}

	.vs > span {
		padding: 2px 10px;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
	}

	.own {
		margin-top: 2px;
	}

	.watching {
		font-weight: 700;
		text-align: center;
	}

	.audience {
		margin-top: 6px;
	}

	.others {
		margin-bottom: 6px;
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	/* Every other table, a line each, on one card. */
	.lines {
		margin: 0;
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	/* On a phone turned sideways, whose height is short, the player's hand beside the rivals', with
	   less room around them, so that Hit and Stand show under the cards. */
	:global(html[data-sideways]) .main > :global(.panel) {
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-sideways]) .table {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		column-gap: var(--ui-space-4);
		align-items: start;
	}

	:global(html[data-sideways]) .vs {
		display: none;
	}
</style>
