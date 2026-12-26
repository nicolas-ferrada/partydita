<script lang="ts">
	// The reveal's foot, for the host alone: "Next", which hurries the album on, in sight however long
	// the album is over it.
	import { FootBar, GameButton, serverNow } from '@partydita/game-kit';
	import { doodleNext, type DoodleChainPhaseViews } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import type { Play } from '../play';
	import { onScreenAt } from '../reveal';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		hurrying,
	}: {
		view: DoodleChainPhaseViews['reveal'];
		screen: Screen;
		play: Play;
		/** "Next" is on its way. */
		hurrying: boolean;
	} = $props();

	const clock = serverNow(untrack(() => play.clock));

	const next = (): void => {
		if (!screen.live || hurrying) return;
		const { album } = view.reveal;
		const on = onScreenAt(
			view.albums[album] ?? [],
			view.reveal,
			view.pace,
			clock.now,
			view.zapping,
		);
		play.sound.play('tap');
		void play.send('next', doodleNext(album, on.step));
	};
</script>

<FootBar>
	<GameButton look="secondary" disabled={!screen.live || hurrying} onclick={next}>
		{play.t('reveal.next')}
	</GameButton>
</FootBar>
