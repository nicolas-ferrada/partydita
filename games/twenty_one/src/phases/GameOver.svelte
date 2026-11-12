<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, equal totals by more
	// hands won, who won as the server names them and how a tie at the top was settled, whether it
	// ended for too few players, how many hands each one won or tied, and the host's way back to the
	// lobby.
	import { GameEnd, namesList, standingsIn } from '@partydita/game-kit';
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
	const headline = $derived.by(() => {
		if (view.winners.length === 0) return null;
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wonOne' : 'over.wonMany', { names });
	});
	const tiebreak = $derived.by(() => {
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
	early={view.endReason === 'not_enough_players'}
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
