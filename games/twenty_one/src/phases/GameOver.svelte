<script lang="ts">
	// The game's end, on game-kit's: confetti, the top three on the podium, or a trophy alone where the
	// game ended early, everyone at the table with their place and points as the server's totals
	// stand, and when the room goes back to the lobby, by the phase's deadline. The host may go back
	// now. Who won, how a tie was settled and the hands each won come with their own ticket.
	import { GameEnd, podiumShows, standingsIn } from '@partydita/game-kit';
	import { twentyOneFinish, type TwentyOnePhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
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

	const standings = $derived(standingsIn(view));
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	podium={podiumShows(view, standings)}
	headline={null}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	hosting={screen.hosting}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', twentyOneFinish())}
/>
