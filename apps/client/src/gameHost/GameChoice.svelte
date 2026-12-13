<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: the
	// room's pick's lobby, and over it, for the host, a strip of every game's picture and name, the
	// modes first, the pick larger and ringed, which scrolls sideways where they don't all fit, with
	// arrows at its ends there, and whose press picks a game through the room, which holds the pick
	// for everyone. A public room always plays the normal Zapping, and nobody picks there: for anyone
	// seated in it, the same strip is a catalog, whose press on a game offers to play it in their
	// private room, under the strip, and taking it carries the game there, where their app picks it
	// as their press would, once they're in, where they host it (catalog.ts, carry.ts).
	// Where the room holds none, as a new room, the host's app picks the game the table recommends at
	// once, once, as a press on it would; a refusal says why, and the strip still picks. Where the
	// host alone picks, everyone else reads, on a card with the host's face, that the host picks.
	// A locked game says so and can't be picked. A game the room never picks, as the night's awards,
	// starts at the press of whoever may pick, with no lobby, and one the room keeps locked until the
	// night has played enough counts the games it waits for, then how many the night played. Where
	// the table's shape stands for the choice, as the table opens, it shows no shape of its own, and
	// tells the table whether it's still on its way: a pick, or the pick's lobby. Under what heads it,
	// for everyone, the night's standing, once anyone scored, and the night's final as it comes.
	import type { Platform, RoomConnection, RoomSnapshot } from '@partydita/core';
	// Its own module, so that the entry takes none of game-kit's components with it.
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { MemberFace, Notice, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import {
		choiceComing,
		choiceShows,
		locks,
		pickByItself,
		pickGame,
		tileOrder,
		tileSays,
		type TileSays,
	} from './choice';
	import NightLine from '../NightLine.svelte';
	import { nightStandingOf } from '../nightStanding';
	import type { RoomFailure } from '../rooms';
	import { carriedTo, goPrivate, type PrivateWay } from './carry';
	import CatalogOffer from './CatalogOffer.svelte';
	import { stripUse } from './catalog';
	import GameShape from './GameShape.svelte';
	import GameStrip from './GameStrip.svelte';
	import GameStripTile from './GameStripTile.svelte';
	import type { LobbyLauncher } from './lobby';
	import { waitsForHost } from './mayLead';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';
	import StripArrows from './StripArrows.svelte';
	import TableStage from './TableStage.svelte';

	let {
		i18n,
		games,
		room,
		live,
		connection,
		launch,
		covered = false,
		onComing,
		relaunch,
		privateWay,
		carried,
		onCarry,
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
		/** Whether the table's shape stands for the choice, which comes in with the table. */
		covered?: boolean;
		/** Whether the choice is still on its way, each time that may change: a pick or its lobby. */
		onComing?: ((coming: boolean) => void) | undefined;
		/** The platform's way to leave this version for the newer one, where a game's module is gone. */
		relaunch: Platform['relaunch'];
		/** The app's ways to the player's private room, which a public room's catalog offers. */
		privateWay?: PrivateWay | undefined;
		/** The game the player carries from a public room's catalog to their private room, by its id. */
		carried?: string | undefined;
		/** Carries a game to the player's private room, by its id, or none any longer. */
		onCarry?: ((game: string | undefined) => void) | undefined;
	} = $props();

	const hosting = $derived(room.view.hostId === room.you);
	// What the strip is for the player: the host's to pick from, a public room's catalog, or none.
	const use = $derived(stripUse(room));
	const catalog = $derived(use === 'catalog');
	// Where the host alone picks, everyone else reads that the host picks, by name.
	const hostPicks = $derived(waitsForHost(room));
	const host = $derived(room.view.players.find((player) => player.id === room.view.hostId));
	const shows = $derived(choiceShows(games, room.view.selectedGame));
	const order = $derived(tileOrder(games));
	const standing = $derived(nightStandingOf(room));
	// The player's pick, which the room decides on, and why it didn't, until the next one.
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

	// The game the player carried here from a public room's catalog, picked by their app where they
	// host this room, or else the recommended game, picked by the host's app where the room holds
	// none: once for this stay, as a refusal isn't asked again, and the strip still picks. The carried
	// game goes once the player is in the next room, picked there or not.
	let picked = $state(false);
	$effect(() => {
		// Read once: letting it go below changes it at once.
		const wanted = carried;
		const fate = wanted === undefined ? undefined : carriedTo(room.view, { hosting, live });
		if (fate === 'pick' || fate === 'drop') untrack(() => onCarry?.(undefined));
		const game =
			(fate === 'pick' ? games.find(({ id }) => id === wanted) : undefined) ??
			pickByItself(games, room.view, { hosting, live });
		if (untrack(() => picked) || game === undefined) return;
		picked = true;
		untrack(() => pick(game));
	});

	// The catalog's offer, under the strip, for the game pressed, by its id; whether the way to the
	// player's private room is on its way; and why it went nowhere, until the next press.
	const id = $props.id();
	const offerId = `${id}-offer`;
	let offered = $state<string>();
	const offeredGame = $derived(games.find(({ id }) => id === offered));
	let going = $state(false);
	let failure = $state<RoomFailure>();

	// A press on the game whose offer shows closes it, and on another, offers that one.
	const offer = (game: ListedGame): void => {
		failure = undefined;
		offered = offered === game.id ? undefined : game.id;
	};

	const closeOffer = (): void => {
		offered = undefined;
		failure = undefined;
	};

	// The game goes with the player, who doesn't take it where their room didn't come.
	const take = async (): Promise<void> => {
		if (offered === undefined || going || privateWay === undefined) return;
		going = true;
		failure = undefined;
		onCarry?.(offered);
		failure = await goPrivate(privateWay);
		going = false;
		if (failure !== undefined) onCarry?.(undefined);
	};
	// Whether the pick's lobby is on its way, as it says.
	let lobbyComing = $state(true);
	const coming = $derived(
		choiceComing(games, room.view, hosting, {
			asked: picked,
			sending: waiting,
			lobby: lobbyComing,
		}),
	);
	$effect(() => onComing?.(coming));
</script>

<TableStage>
	{#snippet head()}
		{#if use !== null}
			<!-- Every game's picture and name, the modes first, with arrows where it scrolls. -->
			<GameStrip
				items={order}
				picked={(game) => shows.kind === 'lobby' && game === shows.game}
				label={i18n.t(catalog ? 'table.games' : 'table.change')}
				busy={waiting}
			>
				{#snippet tile(game, isPick)}
					{@const says = tileSays(game, room.view.session)}
					<!-- In a catalog, a game the room never picks, as the night's awards, still opens at a
					     press, as it does for whoever leads the room's flow. -->
					{@const offers = catalog && game.entry.opens === undefined}
					<GameStripTile
						{i18n}
						{game}
						picked={isPick}
						locked={says !== null && locks(says) ? say(says) : undefined}
						disabled={!live}
						expanded={offers ? offered === game.id : undefined}
						controls={offers ? offerId : undefined}
						onpick={() => (offers ? offer(game) : pick(game))}
					/>
				{/snippet}
				{#snippet ends(strip)}
					<StripArrows {strip} />
				{/snippet}
			</GameStrip>
			{#if offeredGame && !covered}
				<!-- Another game's offer takes the focus again. -->
				{#key offeredGame.id}
					<CatalogOffer
						{i18n}
						id={offerId}
						game={offeredGame}
						busy={going}
						failure={failure && i18n.t(failure)}
						onTake={() => void take()}
						onClose={closeOffer}
					/>
				{/key}
			{/if}
			{#if note && !covered}
				<!-- As a lobby says it, in the notice's look, once the table shows it, so that screen
				     readers hear it as it comes. -->
				<Notice
					role="alert"
					icon="help"
					title={i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}
					action={note.kind === 'unanswered'
						? { label: i18n.t('failure.retry'), onPress: requests.retry }
						: undefined}
				/>
			{/if}
		{:else if shows.kind === 'choice' && host !== undefined && hostPicks}
			<div class="waiting">
				<MemberFace
					member={{ ...host, host: true, away: !room.online.includes(host.id) }}
					size={40}
					label={i18n.t('avatar.label', { name: host.name })}
				/>
				<p>{i18n.t('table.waitPick', { name: host.name })}</p>
			</div>
		{/if}
		{#if standing && !covered}
			<NightLine {i18n} {standing} />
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
				pickedBy={hostPicks}
				strip={use !== null}
				{covered}
				onComing={(lobby) => (lobbyComing = lobby)}
				{relaunch}
			/>
		{/key}
	{:else if use !== null && !covered}
		<!-- The lobby's shape while the player's next pick is on its way, as after one the room refused:
		     the table's stood for the first. -->
		<Wait {waiting} shown label={i18n.t('game.loading')}>
			{#snippet shape()}
				<GameShape lobby members={room.view.players.length} strip />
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
