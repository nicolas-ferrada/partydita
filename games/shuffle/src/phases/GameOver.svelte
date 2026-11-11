<script lang="ts">
	// The match's podium, as the production client's, on game-kit's game end: confetti, the top three
	// on the podium, rising one after another, or a trophy alone where the match ended early; who won
	// as the server names them, or that too few players were left, and how a tie at the top was
	// settled; everyone in the match, and the audience's seat once it scored, with their place, their
	// match points and how many rounds they won, equal totals by more rounds won; every round played,
	// by its game; and when the room goes back to the lobby, by the phase's deadline. The host in
	// the match may go back now.
	import {
		GameEnd,
		namesList,
		podiumShows,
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
	const early = $derived(view.endReason === 'not_enough_players');
	const headline = $derived.by(() => {
		if (early) return kit('kit.notEnough');
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => nameOf(id)),
			t('and'),
		);
		return t(view.winners.length === 1 ? 'over.wonOne' : 'over.wonMany', { names });
	});
	const tiebreak = $derived.by(() => {
		if (early) return null;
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
	podium={podiumShows(view, standings)}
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
		margin: 8px 0 0;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
		line-height: 1.33;
		text-align: center;
		overflow-wrap: anywhere;
	}
</style>
