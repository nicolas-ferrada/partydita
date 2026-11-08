<script lang="ts">
	// What shows where a game is launched from before it starts, a table in the plaza today, and any
	// other place that launches a game later. A locked game says so, and its lobby never loads. Out
	// of a room, it says to get into one first, and while the room opens, that the player is getting
	// in. While a game runs, it says the game would appear there. Otherwise, the game's own lobby,
	// which loads with the game: the place knows nothing of the game, and the game nothing of the
	// place.
	import type { RoomConnection } from '@partydita/core';
	import type { I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';

	let {
		i18n,
		game,
		connection,
		launch,
	}: {
		i18n: I18n;
		/** The game launched from here. */
		game: ListedGame;
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/** Launches the game's lobby for a stay. */
		launch: LobbyLauncher;
	} = $props();

	const stay = $derived(connection && fromStore(connection));
	// The room as it is, or as it last was while it opens again.
	const room = $derived(stay && 'room' in stay.current ? stay.current.room : undefined);
</script>

{#if !game.entry.available}
	<p>{i18n.t('game.locked')}</p>
{:else if connection === undefined}
	<p>{i18n.t('table.noRoom')}</p>
{:else if room === undefined}
	<p>{i18n.t('room.connecting')}</p>
{:else if room.view.game !== null}
	<p>{i18n.t('table.placeholder')}</p>
{:else}
	<!-- A new stay starts the lobby over, with nothing on its way. -->
	{#key connection}
		<LobbyStage {i18n} {game} {connection} {launch} />
	{/key}
{/if}

<style>
	p {
		margin: 0;
		opacity: 0.8;
	}
</style>
