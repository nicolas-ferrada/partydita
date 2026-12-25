<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: the
	// room's pick's lobby, and over it, for the host, a strip of every game's picture and name, the
	// modes first, the pick larger and ringed, which scrolls sideways where they don't all fit, with
	// arrows at its ends there, and whose press picks a game through the room, which holds the pick
	// for everyone. A public room has no host and always plays the normal Zapping: nobody picks there,
	// so it has no strip, and its lobby is the Zapping's alone.
	// Where the room holds none, as a new room, the host's app picks the game the table recommends at
	// once, once, as a press on it would; a refusal says why, and the strip still picks. Where the
	// host alone picks, everyone else reads, on a card with the host's face, that the host picks.
	// A locked game says so and can't be picked. A game the room never picks, as the night's awards,
	// starts at the press of whoever may pick, with no lobby, and one the room keeps locked until the
	// night has played enough counts the games it waits for, then how many the night played. Where
	// the table's shape stands for the choice, as the table opens, it shows no shape of its own, and
	// tells the table whether it's still on its way: a pick, or the pick's lobby. Under what heads it,
	// for everyone, the night's standing, once anyone scored, and the night's final as it comes; and
	// under it, to a group that played a few games in a Discord server's channel, the offer to have the
	// Daily Trivia arrive there.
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
		tileOrder,
		tileSays,
		type TileSays,
	} from './choice';
	import { isGroupIn, offersChannelIn, type NightDaily } from '../daily/channelNight';
	import DailyChannelOffer from '../daily/DailyChannelOffer.svelte';
	import NightLine from '../NightLine.svelte';
	import { nightStandingOf } from '../nightStanding';
	import GameShape from './GameShape.svelte';
	import GameStrip from './GameStrip.svelte';
	import GameStripTile from './GameStripTile.svelte';
	import type { LobbyLauncher } from './lobby';
	import { waitsForHost } from './mayLead';
	import LobbyStage from './LobbyStage.svelte';
	import { pickGame } from './pickGame';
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
		daily,
		relaunch,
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
		/** Today's Daily Trivia and its offer for the Activity's channel, for a group between games. */
		daily: NightDaily;
		/** The platform's way to leave this version for the newer one, where a game's module is gone. */
		relaunch: Platform['relaunch'];
	} = $props();

	// The host alone picks the game, and a public room has none.
	const hosting = $derived(room.view.hostId === room.you);
	// Where the host alone picks, everyone else reads that the host picks, by name.
	const hostPicks = $derived(waitsForHost(room));
	const host = $derived(room.view.players.find((player) => player.id === room.view.hostId));
	const shows = $derived(choiceShows(games, room.view.selectedGame));
	const order = $derived(tileOrder(games));
	const standing = $derived(nightStandingOf(room));
	const today = $derived(fromStore(daily.status));
	const offersChannel = $derived(offersChannelIn(room, today.current));
	// Asked before its time, so that it comes with the lobby: once a page, however many times told.
	const grouped = $derived(isGroupIn(room));
	$effect(() => {
		if (grouped) daily.channel.ask();
	});
	let stage = $state<TableStage>();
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

	// The recommended game, picked by the host's app where the room holds none, once for this stay:
	// a refusal isn't asked again, and the strip still picks.
	let picked = $state(false);
	$effect(() => {
		const game = pickByItself(games, room.view, { hosting, live });
		if (untrack(() => picked) || game === undefined) return;
		picked = true;
		untrack(() => pick(game));
	});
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

<TableStage bind:this={stage}>
	{#snippet head()}
		{#if hosting}
			<!-- Every game's picture and name, the modes first, with arrows where it scrolls. -->
			<GameStrip
				items={order}
				picked={(game) => shows.kind === 'lobby' && game === shows.game}
				label={i18n.t('table.change')}
				busy={waiting}
			>
				{#snippet tile(game, isPick)}
					{@const says = tileSays(game, room.view.session)}
					<GameStripTile
						{i18n}
						{game}
						picked={isPick}
						locked={says !== null && locks(says) ? say(says) : undefined}
						disabled={!live}
						onpick={() => pick(game)}
					/>
				{/snippet}
				{#snippet ends(strip)}
					<StripArrows {strip} />
				{/snippet}
			</GameStrip>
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
		{#if offersChannel && !covered}
			<DailyChannelOffer {i18n} channel={daily.channel} night onClosed={() => stage?.focus()} />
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
				strip={hosting}
				brief={room.view.public === true}
				{covered}
				onComing={(lobby) => (lobbyComing = lobby)}
				{relaunch}
			/>
		{/key}
	{:else if hosting && !covered}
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
