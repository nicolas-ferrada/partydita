<script lang="ts">
	// A game's lobby for one stay in the room: the element the game draws it in, as wide as the place
	// it shows in and as tall as what the place leaves it, and while the game's module loads, a line
	// that says so, with the shape of a game's lobby where that lasts, where the lobby then fades in,
	// or, once it failed, why, with "Try again", or, where a newer build took the game's module away,
	// that a new version is ready, with the platform's relaunch. Where the place's own shape stands
	// for the lobby's while it loads, as the table's as it opens, it shows none of its own and doesn't
	// fade in: it comes in with the place, which it tells whether it's still on its way.
	import type { Platform, RoomConnection, WaitLook } from '@partydita/core';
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
		pickedBy = false,
		strip = false,
		brief = false,
		covered = false,
		onComing,
		relaunch,
	}: {
		i18n: I18n;
		game: ListedGame;
		/** The stay, which is this lobby's for as long as it shows. */
		connection: RoomConnection;
		launch: LobbyLauncher;
		/** How many are in the room, whom the lobby's shape lists as the lobby will. */
		members: number;
		/** The lobby says who picked its game, for everyone but the host where the host alone picks. */
		pickedBy?: boolean;
		/** The place shows the games' pictures over the lobby, the game's among them, as a strip. */
		strip?: boolean;
		/** The lobby is its game's short card alone, as a public room's (game-kit's LobbyLayout). */
		brief?: boolean;
		/** Whether the place's shape stands for the lobby's, which comes in with the place. */
		covered?: boolean;
		/** Whether the lobby is still on its way, its module loading, each time that may change. */
		onComing?: ((coming: boolean) => void) | undefined;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const leave = (): void => {
		if (relaunch.available) relaunch.run(i18n.t);
	};

	const launched = untrack(() => launch(game, connection, () => strip));
	const shown = fromStore(launched);
	const loading = $derived(shown.current === 'loading');
	$effect(() => onComing?.(loading));
	// Whether the lobby waits for the shape of a game's lobby to go, which stays a least time once it
	// showed, while the game's module came.
	let held = $state(untrack(() => launched.state === 'loading' && !covered));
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

<Wait waiting={loading && !covered} label={i18n.t('game.loading')} onLook={reveal}>
	{#snippet shape()}
		<GameShape
			lobby
			{members}
			recommended={game.entry.recommended === true}
			{pickedBy}
			{strip}
			{brief}
		/>
	{/snippet}
</Wait>
<!-- Once the place shows it, so that screen readers hear it as it comes. -->
{#if shown.current === 'failed' && !covered}
	<div class="failed" role="alert">
		<p>{i18n.t('game.loadFailed')}</p>
		<Button variant="secondary" onclick={launched.retry}>{i18n.t('failure.retry')}</Button>
	</div>
{:else if shown.current === 'outdated' && !covered}
	<div class="failed" role="alert">
		<p>{i18n.t('newVersion.title')}</p>
		{#if relaunch.available}
			<Button variant="secondary" onclick={leave}>{i18n.t(relaunch.label)}</Button>
		{/if}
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
