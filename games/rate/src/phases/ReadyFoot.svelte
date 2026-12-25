<script lang="ts">
	// The round's result's foot, in sight however many are ranked over it: everyone who plays says
	// they're ready for the next round, but someone in the audience, whose seat the result never
	// waits for; the server moves on once all those here are, or when the phase ends.
	import { FootBar, GameButton, readyOf } from '@partydita/game-kit';
	import { rateSetReady, type RatePhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: RatePhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Ready is on its way. */
		sending: boolean;
	} = $props();

	// The game's bots say they're ready too.
	const count = $derived(readyOf(view, play.seatOf, { bots: true }));
	const ready = $derived(view.ready.includes(screen.you));
</script>

<FootBar>
	<GameButton
		disabled={ready || !screen.live || sending}
		onclick={() => play.send('ready', rateSetReady(view.round))}
	>
		{play.t('result.ready', count)}
	</GameButton>
</FootBar>
