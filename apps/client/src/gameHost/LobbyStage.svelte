<script lang="ts">
	// A game's lobby for one stay in the room: the element the game draws it in, as wide as the place
	// it shows in and as tall as what the place leaves it, and while the game's module loads, a line
	// that says so, with the shape of a game's lobby where that lasts, where the lobby then fades in,
	// or, once it failed, why, with "Try again".
	import type { RoomConnection, WaitLook } from '@partydita/core';
	import { Button, fadeIn, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import GameShape from './GameShape.svelte';
	import type { LobbyLauncher } from './lobby';
	import type { ListedGame } from './registry';

	let {
		i18n,
		game,
		connection,
		launch,
		members,
	}: {
		i18n: I18n;
		game: ListedGame;
		/** The stay, which is this lobby's for as long as it shows. */
		connection: RoomConnection;
		launch: LobbyLauncher;
		/** How many are in the room, whom the lobby's shape lists as the lobby will. */
		members: number;
	} = $props();

	const launched = untrack(() => launch(game, connection));
	const shown = fromStore(launched);
	// Whether the lobby waits for the shape of a game's lobby to go, which stays a least time once it
	// showed, while the game's module came.
	let held = $state(untrack(() => launched.state === 'loading'));
	// The element the lobby is drawn in, while it's on the page.
	let place: HTMLElement | undefined;
	const keep = (element: HTMLElement) => {
		place = element;
		return () => {
			place = undefined;
		};
	};
	// As the shape goes, the game's lobby fades in where it stood.
	const reveal = (look: WaitLook): void => {
		const was = held;
		held = look !== 'over';
		if (was && !held && place) fadeIn(place);
	};
</script>

<Wait waiting={shown.current === 'loading'} label={i18n.t('game.loading')} onLook={reveal}>
	{#snippet shape()}
		<GameShape lobby {members} />
	{/snippet}
</Wait>
{#if shown.current === 'failed'}
	<div class="failed" role="alert">
		<p>{i18n.t('game.loadFailed')}</p>
		<Button variant="secondary" onclick={launched.retry}>{i18n.t('failure.retry')}</Button>
	</div>
{/if}
<div
	class="lobby"
	hidden={shown.current !== 'shown' || held}
	{@attach keep}
	{@attach launched.attach}
></div>

<style>
	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.failed {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	/* The game's lobby takes the place's width, and sets its own, and the rest of the place's height
	   too, whatever the game draws it in, so that its foot, which takes what the lobby leaves over it
	   (game-kit's StartBar), sits at the screen's foot however short the lobby is. */
	.lobby {
		display: grid;
		flex: 1 0 auto;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: 1fr;
		justify-items: center;
		width: 100%;
	}

	.lobby[hidden] {
		display: none;
	}
</style>
