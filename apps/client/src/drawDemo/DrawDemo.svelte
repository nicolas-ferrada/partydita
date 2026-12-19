<script lang="ts">
	// The test build's demo of the drawing pad (`address.ts`), on the whole page in a game's screen as
	// a table with no plaza draws it, the way back and the sound's button over it, so that the pad is
	// tried in the room a game's screen leaves it: the way back leaves for the app. It has no room, so
	// nothing drawn leaves the device.
	import type { Platform } from '@partydita/core';
	import type { I18n } from '@partydita/ui';
	import { mount, unmount } from 'svelte';
	import GameScreen from '../gameHost/GameScreen.svelte';
	import type { HostState } from '../gameHost/host';
	import { gameTranslator } from '../gameHost/texts';
	import { DEFAULT_VOLUME } from '../sound/volume';
	import type { VolumeSetting } from '../sound/volumeSetting.svelte';
	import { TABLE } from '../tables';
	import DemoDrawing from './DemoDrawing.svelte';
	import { DRAW_DEMO_TEXTS } from './texts';

	let {
		i18n,
		volume,
		relaunch,
	}: {
		i18n: I18n;
		volume: VolumeSetting;
		relaunch: Platform['relaunch'];
	} = $props();

	const PLAYING: HostState = { kind: 'playing', table: TABLE };

	// Mounts the demo in the screen's stage, as the host mounts a game.
	const host = {
		attach(stage: HTMLElement): () => void {
			const target = stage.ownerDocument.createElement('div');
			target.className = 'game';
			stage.append(target);
			const game = mount(DemoDrawing, {
				target,
				props: {
					kit: (key, ...args) => i18n.t(key, ...args),
					t: gameTranslator(DRAW_DEMO_TEXTS, () => i18n.locale),
				},
			});
			return () => {
				void unmount(game);
				target.remove();
			};
		},
		retry() {},
	};
</script>

<div class="demo">
	<GameScreen
		{i18n}
		{host}
		state={PLAYING}
		shown
		canHide={false}
		plazaHidden={false}
		muted={volume.current === 'off'}
		soundOpen={false}
		onBack={() => window.location.assign(window.location.pathname)}
		onTogglePlaza={() => {}}
		onSound={() => volume.set(volume.current === 'off' ? DEFAULT_VOLUME : 'off')}
		{relaunch}
	/>
</div>

<style>
	/* The whole screen, within its safe area, as a game's place with no plaza beside it. */
	.demo {
		position: fixed;
		inset: 0;
		padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
			env(safe-area-inset-left);
	}
</style>
