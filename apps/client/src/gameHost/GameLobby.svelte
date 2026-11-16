<script lang="ts">
	// What shows where games are launched from before one starts, a table in the plaza today, and
	// any other place that launches games later. Until the room has the player, the table's shape, a
	// lobby's, with the host's strip over it where the player creates the room, as every way there
	// out of a room does, and what comes then fades in where the shape stood. While one of its games
	// runs, it says the game would appear there, and while another runs, nothing. Otherwise, a lone
	// game's own lobby, which loads with the game, or for a lone game that's locked, that it is, and
	// its lobby never loads; and among several, the host's pick and its lobby. The place knows
	// nothing of the games, and the games nothing of the place.
	import type { RoomConnection, RoomSnapshot, WaitLook } from '@partydita/core';
	import { fadeIn, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import GameChoice from './GameChoice.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';
	import TableShape from './TableShape.svelte';

	let {
		i18n,
		games,
		connection,
		launch,
	}: {
		i18n: I18n;
		/** The games launched from here, one at least. */
		games: readonly ListedGame[];
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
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

	// Whether the room is on its way, and whether what comes waits for its shape to go, which stays
	// a least time once it showed.
	const coming = $derived(connection === undefined || room === undefined);
	let held = $state(untrack(() => coming));
	// What came after its shape fades in as it's put in the page.
	let fading = false;
	const fade = (element: HTMLElement): void => {
		if (!fading) return;
		fading = false;
		fadeIn(element);
	};
	const reveal = (look: WaitLook): void => {
		if (held && look === 'over') fading = true;
		held = look !== 'over';
	};
</script>

{#if only && !only.entry.available}
	<p>{i18n.t('game.locked')}</p>
{:else}
	<Wait waiting={coming} label={i18n.t('table.roomComing')} onLook={reveal}>
		{#snippet shape()}
			<TableShape {games} hosting={connection === undefined} />
		{/snippet}
	</Wait>
	{#if !held && connection !== undefined && room !== undefined}
		<div class="came" {@attach fade}>
			{@render shown(connection, room)}
		</div>
	{/if}
{/if}

{#snippet shown(connection: RoomConnection, room: RoomSnapshot)}
	{#if room.view.game !== null}
		{@const running = room.view.game.id}
		{#if games.some(({ id }) => id === running)}
			<p>{i18n.t('table.placeholder')}</p>
		{/if}
	{:else}
		<!-- A new stay, or another place, starts over, with nothing on its way. -->
		{#key connection}
			{#key place}
				{#if only}
					<LobbyStage {i18n} game={only} {connection} {launch} members={room.view.players.length} />
				{:else}
					<GameChoice {i18n} {games} {room} {live} {connection} {launch} />
				{/if}
			{/key}
		{/key}
	{/if}
{/snippet}

<style>
	/* What came, in the place's column as the shape was, which fades in as a whole. */
	.came {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}
</style>
