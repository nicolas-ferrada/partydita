<script lang="ts">
	// The table's panel: its name, what the room needs the player to know first, its games before one
	// starts, the way back to the plaza and, while the plaza draws, the switch that hides it, with a
	// note when the plaza hid itself for being too slow. Every game this app has is launched from
	// here, the host's pick among them and its lobby included, and while one runs, the panel says the
	// game will appear there.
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
	<h2 id="{id}-name">{i18n.t('table.name')}</h2>
	{@render notice?.()}
	<GameLobby {i18n} {games} {open} {connection} {launch} />
	{#if canHide && plazaHidden && tooSlow}
		<p role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	<div class="actions">
		<Button onclick={onBack}>{i18n.t('table.back')}</Button>
		{#if canHide}
			<Button quiet onclick={onTogglePlaza}>
				{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
			</Button>
		{/if}
	</div>
</section>

<style>
	/* From the top down, so that it follows the strip's edge as the strip moves. */
	.panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		padding: 24px 16px;
		text-align: center;
	}

	h2 {
		margin: 0;
		font-size: 1.75rem;
	}

	p {
		margin: 0;
		opacity: 0.8;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}
</style>
