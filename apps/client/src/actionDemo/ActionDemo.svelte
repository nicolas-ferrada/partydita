<script lang="ts">
	// The test build's demo of an action game's foundations (`address.ts`), on the whole page in a
	// game's screen as a table with no plaza draws it, the way back and the sound's button over it, so
	// that the stage is seen beside the controls a game's screen has: the way back leaves for the app,
	// and the sound's button turns the sound off and on again. It has no room, so the device's own clock
	// stands in for the server's.
	import type { Platform } from '@partydita/core';
	import type { GameSound, ServerClock } from '@partydita/game-kit';
	import type { I18n } from '@partydita/ui';
	import { mount, unmount } from 'svelte';
	import GameScreen from '../gameHost/GameScreen.svelte';
	import type { HostState } from '../gameHost/host';
	import { DEFAULT_VOLUME } from '../sound/volume';
	import type { VolumeSetting } from '../sound/volumeSetting.svelte';
	import { TABLE } from '../tables';
	import DemoGame from './DemoGame.svelte';
	import { DEMO_TEXTS } from './texts';

	let {
		i18n,
		sound,
		volume,
		relaunch,
	}: {
		i18n: I18n;
		/** The page's sound. */
		sound: GameSound;
		volume: VolumeSetting;
		relaunch: Platform['relaunch'];
	} = $props();

	const PLAYING: HostState = { kind: 'playing', table: TABLE };
	const clock: ServerClock = { now: () => performance.timeOrigin + performance.now() };

	// Mounts the game in the screen's stage, as the host mounts one.
	const host = {
		attach(stage: HTMLElement): () => void {
			const target = stage.ownerDocument.createElement('div');
			target.className = 'game';
			stage.append(target);
			const game = mount(DemoGame, {
				target,
				props: { sound, clock, label: DEMO_TEXTS[i18n.locale].stage },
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
