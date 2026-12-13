<script lang="ts">
	// The match's end, on game-kit's (one game over for every game): everyone in the match, and the
	// audience's seat once it scored, equal totals by more rounds won, who won as the server names
	// them and how a tie at the top was settled, whether it ended for too few players, how many rounds
	// each one won, every round played, by its game, each a chip, and the way back to the lobby for
	// whoever leads the room's flow: its host, or in a public room anyone in the match.
	import {
		GameEnd,
		namesList,
		standingsIn,
		type GameSeat,
		type GameTranslate,
		type KitTranslate,
		type PointsFormat,
		type ServerClock,
	} from '@partydita/game-kit';
	import type { ShufflePhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { rankingOf, roundsWonOf } from '../ranked';
	import type { en } from '../texts/en';

	let {
		t,
		kit,
		clock,
		view,
		deadline,
		seatOf,
		nameOf,
		labelOf,
		gameNameOf,
		points,
		leading,
		watching,
		disabled,
		onback,
		note,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		clock: ServerClock;
		view: ShufflePhaseViews['game_over'];
		/** When the room goes back to the lobby, on the server's clock, or null. */
		deadline: number | null;
		seatOf: (id: string) => GameSeat | undefined;
		/** Who `id` is, by name. */
		nameOf: (id: string) => string;
		/** Who `id` is, as the ranking names them, as with "(you)". */
		labelOf: (id: string) => string;
		/** A game, by the name the app gives it. */
		gameNameOf: (id: string) => string;
		points: PointsFormat;
		/** The player leads the room's flow: "Back to the lobby" is theirs, where they're in the match. */
		leading: boolean;
		/** The player isn't in the match: "Back to the lobby" isn't theirs. */
		watching: boolean;
		/** "Back to the lobby" can't be pressed now. */
		disabled: boolean;
		onback: () => void;
		/** What the match's asks say, at the foot. */
		note: Snippet;
	} = $props();

	const standings = $derived(standingsIn(view, rankingOf(view)));
	const headline = $derived.by(() => {
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => nameOf(id)),
			t('and'),
		);
		return t(view.winners.length === 1 ? 'over.wonOne' : 'over.wonMany', { names });
	});
	const tiebreak = $derived.by(() => {
		if (view.tiebreak === 'stage_wins') return t('over.tiebreak');
		return view.tiebreak === 'shared' ? t('over.shared') : null;
	});
	const roundsWon = (id: string): string => {
		const count = roundsWonOf(view, id);
		if (count === 0) return t('over.roundsWonNone');
		return count === 1 ? t('over.roundsWonOne') : t('over.roundsWon', { count });
	};
	const played = $derived(view.history.map(({ game }) => gameNameOf(game)));
</script>

<GameEnd
	{kit}
	{clock}
	{deadline}
	{standings}
	early={view.endReason === 'not_enough_players'}
	{headline}
	detail={tiebreak}
	{seatOf}
	{nameOf}
	{labelOf}
	detailOf={roundsWon}
	{points}
	{leading}
	{watching}
	{disabled}
	{onback}
	{note}
>
	{#if played.length > 0}
		<ul class="played">
			{#each played as game, index (index)}
				<li class="round">{game}</li>
			{/each}
		</ul>
	{/if}
</GameEnd>

<style>
	/* Each round played, by its game, as a chip, in their order, wrapping in the middle. */
	.played {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--ui-space-2);
		margin: var(--ui-space-3) 0 0;
		padding: 0;
		list-style: none;
	}

	.round {
		display: inline-flex;
		align-items: center;
		box-sizing: border-box;
		min-height: var(--ui-size-chip);
		max-width: 100%;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		overflow-wrap: anywhere;
	}
</style>
