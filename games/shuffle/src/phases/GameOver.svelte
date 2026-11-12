<script lang="ts">
	// The match's end, on game-kit's (one game over for every game): everyone in the match, and the
	// audience's seat once it scored, equal totals by more rounds won, who won as the server names
	// them and how a tie at the top was settled, whether it ended for too few players, how many rounds
	// each one won, every round played, by its game, and the host's way back to the lobby.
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
		hosting,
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
		/** The player hosts the room: "Back to the lobby" is theirs, where they're in the match. */
		hosting: boolean;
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
	const played = $derived(view.history.map(({ game }) => gameNameOf(game)).join(' · '));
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
	{hosting}
	{watching}
	{disabled}
	{onback}
	{note}
>
	{#if played !== ''}
		<p class="played">{played}</p>
	{/if}
</GameEnd>

<style>
	.played {
		margin: var(--ui-space-2) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
		overflow-wrap: anywhere;
	}
</style>
