<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: the
	// room's pick's lobby, and over it, for the host, a strip of every game's picture, the modes
	// first, the pick larger and ringed, which scrolls sideways where they don't all fit, and whose
	// press picks a game through the room, which holds the pick for everyone. Where the room holds
	// none, as a new room, the host's app picks the game the table recommends at once, once, as a
	// press on it would, the lobby's shape showing meanwhile under the strip; a refusal says why, and
	// the strip still picks. Everyone else reads, on a card with the host's face, that the host picks.
	// A locked game says so and can't be picked. A game the room never picks, as the night's awards,
	// starts at the host's press, with no lobby, and one the room keeps locked until the night has
	// played enough counts the games it waits for, then tells the host how many the night played.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	// Its own module, so that the entry takes none of game-kit's components with it.
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { MemberFace, Notice, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import {
		choiceShows,
		locks,
		pickByItself,
		pickGame,
		tileOrder,
		tileSays,
		type TileSays,
	} from './choice';
	import GameShape from './GameShape.svelte';
	import GameStrip from './GameStrip.svelte';
	import GameStripTile from './GameStripTile.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';
	import TableStage from './TableStage.svelte';

	let {
		i18n,
		games,
		room,
		live,
		connection,
		launch,
	}: {
		i18n: I18n;
		/** The games launched from here, locked ones included. */
		games: readonly ListedGame[];
		/** The room as it is, or as it last was while it opens again. */
		room: RoomSnapshot;
		/** Whether the room is open, rather than opening again: until it is, the strip waits. */
		live: boolean;
		/** The stay, which is this choice's for as long as it shows. */
		connection: RoomConnection;
		launch: LobbyLauncher;
	} = $props();

	const hosting = $derived(room.view.hostId === room.you);
	const host = $derived(room.view.players.find((player) => player.id === room.view.hostId));
	const shows = $derived(choiceShows(games, room.view.selectedGame));
	const order = $derived(tileOrder(games));
	// The host's pick, which the room decides on, and why it didn't, until the next one.
	const requests = untrack(() => createLobbyRequests<'game'>((action) => connection.act(action)));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const waiting = $derived(asked.current.waiting.length > 0);

	const holds = (game: ListedGame): boolean => room.view.selectedGame?.id === game.id;

	const say = (says: TileSays): string => {
		switch (says.kind) {
			case 'soon':
				return i18n.t('table.soon');
			case 'night':
				return says.left === 1
					? i18n.t('table.nightSoonOne')
					: i18n.t('table.nightSoon', { count: says.left });
			case 'played':
				return says.count === 1
					? i18n.t('table.nightPlayedOne')
					: i18n.t('table.nightPlayed', { count: says.count });
			case 'opener':
				return i18n.t('table.nightHost', { name: says.name });
		}
	};

	// The room's pick, pressed again, asks nothing: the room already holds it.
	const pick = (game: ListedGame): void => {
		requests.pick(
			'game',
			() => holds(game),
			() => pickGame(game),
		);
	};

	// The recommended game, picked by the host's app where the room holds none, once for this stay:
	// a refusal isn't asked again, and the strip still picks.
	let picked = false;
	$effect(() => {
		const game = pickByItself(games, room.view, { hosting, live });
		if (picked || game === undefined) return;
		picked = true;
		untrack(() => pick(game));
	});
</script>

<TableStage>
	{#snippet head()}
		{#if hosting}
			<!-- Every game's picture alone, the modes first, named for screen readers. -->
			<GameStrip
				items={order}
				picked={(game) => shows.kind === 'lobby' && game === shows.game}
				label={i18n.t('table.change')}
				busy={waiting}
			>
				{#snippet tile(game, isPick)}
					{@const says = tileSays(game, room.view.session, { hosting, host: host?.name })}
					<GameStripTile
						{i18n}
						{game}
						picked={isPick}
						locked={says !== null && locks(says) ? say(says) : undefined}
						disabled={!live}
						onpick={() => pick(game)}
					/>
				{/snippet}
			</GameStrip>
			{#if note}
				<!-- As a lobby says it, in the notice's look. -->
				<Notice
					role="alert"
					icon="help"
					title={i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}
					action={note.kind === 'unanswered'
						? { label: i18n.t('failure.retry'), onPress: requests.retry }
						: undefined}
				/>
			{/if}
		{:else if shows.kind === 'choice' && host !== undefined}
			<div class="waiting">
				<MemberFace
					member={{ ...host, host: true, away: !room.online.includes(host.id) }}
					size={40}
					label={i18n.t('avatar.label', { name: host.name })}
				/>
				<p>{i18n.t('table.waitPick', { name: host.name })}</p>
			</div>
		{/if}
	{/snippet}
	{#if shows.kind === 'lobby'}
		<!-- Another pick is another lobby. -->
		{#key shows.game.id}
			<LobbyStage
				{i18n}
				game={shows.game}
				{connection}
				{launch}
				members={room.view.players.length}
			/>
		{/key}
	{:else if hosting}
		<!-- The lobby's shape while the host's pick is on its way, which the table's showed already
		     while the room came. -->
		<Wait {waiting} shown label={i18n.t('game.loading')}>
			{#snippet shape()}
				<GameShape lobby members={room.view.players.length} />
			{/snippet}
		</Wait>
	{/if}
</TableStage>

<style>
	p {
		margin: 0;
	}

	/* That the host picks, on a card, by the host's face. */
	.waiting {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		font: var(--ui-text-subheading);
	}
</style>
