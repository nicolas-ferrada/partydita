<script lang="ts">
	// A word's result's foot, in sight however many are ranked over it: everyone who plays says
	// they're ready for the next word, never the audience, which the room doesn't wait
	// for; the server moves on once all those here are, or when the phase ends.
	import { FootBar, GameButton, readyOf } from '@partydita/game-kit';
	import { hiddenWordSetReady, type HiddenWordPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: HiddenWordPhaseViews['word_result'];
		screen: Screen;
		play: Play;
		/** Ready is on its way. */
		sending: boolean;
	} = $props();

	// The game's bots say they're ready too, once every person has.
	const count = $derived(readyOf(view, play.seatOf, { bots: true }));
	const ready = $derived(view.ready.includes(screen.you));
</script>

<FootBar>
	<GameButton
		disabled={ready || !screen.live || sending}
		onclick={() => play.send('ready', hiddenWordSetReady(view.round))}
	>
		{play.t('result.ready', count)}
	</GameButton>
</FootBar>
