<script lang="ts">
	// The game's end, as the production client's: confetti, the top three on the podium, rising one
	// after another, who won as the server names them, everyone with their place and points, and when
	// the room goes back to the lobby, by the phase's deadline. The host who plays may go back now. A
	// game that ended for too few players says so, with a trophy for a podium.
	import { GameEnd, namesList, podiumShows, standingsIn } from '@partydita/game-kit';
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
	podium={podiumShows(view, standings)}
	headline={view.endReason === 'not_enough_players'
		? play.kit('kit.notEnough')
		: play.t(view.winners.length === 1 ? 'over.won' : 'over.wonMany', { names: winners })}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={play.labelOf}
	hosting={screen.hosting}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', impostorFinish(view.round))}
	{note}
/>
