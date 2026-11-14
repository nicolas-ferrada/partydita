<script lang="ts">
	// What shows where games are launched from before one starts, a table in the plaza today, and
	// any other place that launches games later. Out of a room, it says to get into one first, and
	// while a way into one is on its way and the room first opens, that the room is on its way, as
	// Play has the player wait there for it. While one of its games runs, it says the
	// game would appear there, and while another runs, nothing. Otherwise, a lone game's own lobby,
	// which loads with the game, or for a lone game
	// that's locked, that it is, and its lobby never loads; and among several, the host's pick and
	// its lobby. The place knows nothing of the games, and the games nothing of the place.
	import type { RoomConnection } from '@partydita/core';
	import type { I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import GameChoice from './GameChoice.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';

	let {
		i18n,
		games,
		open,
		connection,
		finding = false,
		launch,
	}: {
		i18n: I18n;
		/** The games launched from here, one at least. */
		games: readonly ListedGame[];
		/** Whether the player is at the table, rather than away with the panel still drawn. */
		open: boolean;
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/** Whether a way into a room is on its way, out of one. */
		finding?: boolean;
		/** Launches a game's lobby for a stay. */
		launch: LobbyLauncher;
	} = $props();

	const stay = $derived(connection && fromStore(connection));
	// The room as it is, or as it last was while it opens again.
	const room = $derived(stay && 'room' in stay.current ? stay.current.room : undefined);
	const live = $derived(stay?.current.phase === 'in');
	const only = $derived(games.length === 1 ? games[0] : undefined);
	// Which games launch from here, which another place's differ by.
	const place = $derived(games.map((game) => game.id).join(' '));
</script>

{#if only && !only.entry.available}
	<p>{i18n.t('game.locked')}</p>
{:else if connection === undefined && !finding}
	<p>{i18n.t('table.noRoom')}</p>
{:else if connection === undefined || room === undefined}
	<p role="status">{i18n.t('table.roomComing')}</p>
{:else if room.view.game !== null}
	{@const running = room.view.game.id}
	{#if games.some(({ id }) => id === running)}
		<p>{i18n.t('table.placeholder')}</p>
	{/if}
{:else}
	<!-- A new stay, or another place, starts over, with nothing on its way. -->
	{#key connection}
		{#key place}
			{#if only}
				<LobbyStage {i18n} game={only} {connection} {launch} />
			{:else}
				<GameChoice {i18n} {games} {room} {live} {open} {connection} {launch} />
			{/if}
		{/key}
	{/key}
{/if}

<style>
	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}
</style>
