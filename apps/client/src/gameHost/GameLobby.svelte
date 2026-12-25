<script lang="ts">
	// What shows where games are launched from before one starts, a table in the plaza today, and
	// any other place that launches games later. From its first frame, one shape, the table's (as
	// tableWait.ts lays it out), for everything on its way: the room, a pick and the pick's lobby
	// alike, the strip of games over a lobby's where the player creates the room, as every way there
	// out of a room does, or may pick its game; and what comes, there but hidden under it meanwhile,
	// fades in once, where the shape stood. While one of its games runs, it says the game would appear
	// there, and while another runs, nothing. Otherwise, a lone game's own lobby, which loads with the
	// game, or for a lone game that's locked, that it is, and its lobby never loads; and among
	// several, the room's pick and its lobby. Its code is a chunk of its own, which the place fetches,
	// showing the table's shape meanwhile: where it did, the same shape carries on. The place knows
	// nothing of the games, and the games nothing of the place.
	import type { Platform, RoomConnection, RoomSnapshot, WaitLook } from '@partydita/core';
	import { fadeIn, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { NightChannel } from '../daily/channelNight';
	import GameChoice from './GameChoice.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import { waitsForHost } from './mayLead';
	import type { ListedGame } from './registry';
	import TableShape from './TableShape.svelte';
	import { tableShape, tableWaits } from './tableWait';

	let {
		i18n,
		games,
		connection,
		kept,
		launch,
		creating,
		shaped = false,
		nightChannel,
		relaunch,
		onReady,
	}: {
		i18n: I18n;
		/** The games launched from here, one at least. */
		games: readonly ListedGame[];
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/**
		 * The room as the stay last had it, where it stopped and keeps it under the pause, or opens it
		 * again from there.
		 */
		kept?: RoomSnapshot | undefined;
		/** Launches a game's lobby for a stay. */
		launch: LobbyLauncher;
		/**
		 * Whether the room on its way is one the player creates, which the player will host. Out of a
		 * room, where every way to the table creates one, unless said otherwise.
		 */
		creating?: boolean | undefined;
		/** Whether the table's shape showed already while this code came: it shows at once. */
		shaped?: boolean;
		/** The offer of the Daily Trivia for the Activity's channel, and today's, between games. */
		nightChannel: NightChannel;
		/** The platform's way to leave this version for the newer one, where a game's module is gone. */
		relaunch: Platform['relaunch'];
		/** Told whether what it shows is there, its wait over, each time that changes. */
		onReady?: ((ready: boolean) => void) | undefined;
	} = $props();

	const stay = $derived(connection && fromStore(connection));
	// The room as it is, or as it last was while it opens again or the stay stopped.
	const room = $derived(stay && 'room' in stay.current ? stay.current.room : kept);
	const live = $derived(stay?.current.phase === 'in');
	const only = $derived(games.length === 1 ? games[0] : undefined);
	// Which games launch from here, which another place's differ by.
	const place = $derived(games.map((game) => game.id).join(' '));
	const table = $derived(tableShape(games, room, creating ?? connection === undefined));

	// Whether what shows under the table's shape is still on its way, as it says: the host's pick or
	// the pick's lobby; undefined until it says.
	let under = $state<boolean>();
	// Whether what came waits hidden under the table's shape, which stays a least time once it
	// showed: from the table's first frame until all it shows is there, and again while another room
	// comes. Once it shows, what's on its way under it, as another pick's lobby, has a shape of its own.
	let held = $state(untrack(() => tableWaits(games, room, under)));
	const waiting = $derived(tableWaits(games, room, held ? under : false));
	// What came, which fades in as the shape goes, or as it first shows where the table's shape stood
	// while this code came.
	let came: HTMLElement | undefined;
	let fading = untrack(() => shaped && !held);
	const keep = (element: HTMLElement) => {
		came = element;
		if (fading) {
			fading = false;
			fadeIn(element);
		}
		return () => {
			if (came === element) came = undefined;
		};
	};
	const reveal = (look: WaitLook): void => {
		if (look === 'over' && held) {
			if (came) fadeIn(came);
			else fading = true;
		}
		// The wait begins again, as another room comes: what shows under it hasn't said anything yet.
		if (look !== 'over' && !held) under = undefined;
		held = look !== 'over';
	};
	const report = (coming: boolean): void => {
		under = coming;
	};
	$effect(() => onReady?.(!held));
</script>

{#if only && !only.entry.available}
	<p>{i18n.t('game.locked')}</p>
{:else}
	<Wait
		{waiting}
		shown={shaped}
		label={i18n.t(room === undefined ? 'table.roomComing' : 'game.loading')}
		onLook={reveal}
	>
		{#snippet shape()}
			<TableShape {games} shape={table} />
		{/snippet}
	</Wait>
	{#if connection !== undefined && room !== undefined}
		<div class="came" hidden={held} {@attach keep}>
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
					<LobbyStage
						{i18n}
						game={only}
						{connection}
						{launch}
						members={room.view.players.length}
						pickedBy={waitsForHost(room)}
						brief={room.view.public === true}
						covered={held}
						onComing={report}
						{relaunch}
					/>
				{:else}
					<GameChoice
						{i18n}
						{games}
						{room}
						{live}
						{connection}
						{launch}
						covered={held}
						onComing={report}
						{nightChannel}
						{relaunch}
					/>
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

	/* Under the table's shape, while it stands for what came. */
	.came[hidden] {
		display: none;
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}
</style>
