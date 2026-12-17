<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, who won as the
	// server names them, or that nobody scored, whether it ended for too few persons, and the host's
	// way back to the lobby.
	import { GameEnd, namesList, standingsIn } from '@partydita/game-kit';
	import { doodleFinish, type DoodleChainPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: DoodleChainPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(standingsIn(view));
	const headline = $derived.by(() => {
		if (view.winners.length === 0) return play.t('over.nobody');
		const names = namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		);
		return play.t(view.winners.length === 1 ? 'over.wins' : 'over.win', { names });
	});
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	early={view.endReason === 'not_enough_players'}
	{headline}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	points={play.points}
	leading={screen.leading}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', doodleFinish())}
/>
