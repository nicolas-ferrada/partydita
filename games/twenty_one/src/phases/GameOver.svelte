<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, or a trophy alone where the game ended early; who won as the server names them,
	// or that too few players were left, and how a tie at the top was settled; everyone at the table
	// with their place, their points and how many hands they won or tied, equal totals by more hands
	// won; and when the room goes back to the lobby, by the phase's deadline. The host who plays may go
	// back now.
	import { GameEnd, namesList, podiumShows, standingsIn } from '@partydita/game-kit';
	import { twentyOneFinish, type TwentyOnePhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import { handsWonOf, rankingOf } from '../ranked';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: TwentyOnePhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(standingsIn(view, rankingOf(view)));
	const early = $derived(view.endReason === 'not_enough_players');
	const headline = $derived.by(() => {
		if (early) return play.kit('kit.notEnough');
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wonOne' : 'over.wonMany', { names });
	});
	const tiebreak = $derived.by(() => {
		if (early) return null;
		if (view.tiebreak === 'hands_won') return play.t('over.tiebreak');
		return view.tiebreak === 'shared' ? play.t('over.shared') : null;
	});
	const handsWon = (id: string): string => {
		const count = handsWonOf(view, id);
		return count === 1 ? play.t('over.handsWonOne') : play.t('over.handsWon', { count });
	};
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	podium={podiumShows(view, standings)}
	{headline}
	detail={tiebreak}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	detailOf={handsWon}
	hosting={screen.hosting}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', twentyOneFinish())}
/>
