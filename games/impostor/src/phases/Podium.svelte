<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): its standings, who won as the
	// server names them, whether it ended for too few players, and the host's way back to the lobby.
	import { GameEnd, namesList, standingsIn } from '@partydita/game-kit';
	import { impostorFinish, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import { RANKING } from '../ranked';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const standings = $derived(standingsIn(view, RANKING));
	const winners = $derived(
		namesList(
			view.winners.map((id) => play.nameOf(id)),
			play.t('and'),
		),
	);
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	early={view.endReason === 'not_enough_players'}
	headline={play.t(view.winners.length === 1 ? 'over.won' : 'over.wonMany', { names: winners })}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={play.labelOf}
	leading={screen.leading}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', impostorFinish(view.round))}
	{note}
/>
