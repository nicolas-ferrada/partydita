<script lang="ts">
	// The table's panel, on the sky as a game's screen is: what the room needs the player to know
	// first, its games before one starts, the way back to the plaza and, while the plaza draws, the
	// switch that hides it, with a note when the plaza hid itself for being too slow. Every game this
	// app has is launched from here, the host's pick among them and its lobby included, each headed
	// by its own step, and while one runs, the panel says the game will appear there. The table's
	// name names it for screen readers.
	import type { RoomConnection } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import GameLobby from './gameHost/GameLobby.svelte';
	import type { LobbyLauncher } from './gameHost/lobby';
	import type { ListedGame } from './gameHost/registry';

	let {
		games,
		open,
		i18n,
		connection,
		finding = false,
		launch,
		canHide,
		plazaHidden,
		tooSlow = false,
		onBack,
		onTogglePlaza,
		notice,
	}: {
		/** The games this app has, one at least, launched from the table. */
		games: readonly ListedGame[];
		/** Whether the player is at the table: the panel is kept drawn while it slides away. */
		open: boolean;
		i18n: I18n;
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/** Whether a way into a room is on its way, out of one, which the panel says while it is. */
		finding?: boolean;
		/** Launches a game's lobby for a stay. */
		launch: LobbyLauncher;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
		/** What the room needs the player to know first, as a game this version doesn't have. */
		notice?: Snippet | undefined;
	} = $props();

	const id = $props.id();
</script>

<section class="panel" aria-labelledby="{id}-name">
	<h2 id="{id}-name" class="hidden">{i18n.t('table.name')}</h2>
	{@render notice?.()}
	<GameLobby {i18n} {games} {open} {connection} {finding} {launch} />
	{#if canHide && plazaHidden && tooSlow}
		<p role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	<div class="actions">
		<Button variant="secondary" onclick={onBack}>{i18n.t('table.back')}</Button>
		{#if canHide}
			<Button variant="secondary" onclick={onTogglePlaza}>
				{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
			</Button>
		{/if}
	</div>
</section>

<style>
	/* As tall as the place it shows in, on the sky, which stays put while what it holds scrolls over
	   it, as a game's frame does, so that a lobby's foot, stuck to the foot of what scrolls, sits on
	   the sky's foot. From the top down, so that it follows the strip's edge as the strip moves. Its
	   paddings are a phone's, or a computer's where the page is laid out for one. */
	.panel {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-4);
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-4) var(--ui-space-4) var(--ui-space-5);
		background: var(--ui-sky);
		color: var(--ui-text);
		text-align: start;
	}

	:global(html[data-layout='computer']) .panel {
		padding: var(--ui-space-6) var(--ui-space-7);
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--ui-space-3);
	}
</style>
