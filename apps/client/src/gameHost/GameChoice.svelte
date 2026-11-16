<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: a grid
	// of their tiles, the modes first as wide banners, two to a row on a phone held upright, four on
	// a computer and as many as fit on a phone turned sideways. The host picks one through the room,
	// which holds the pick for everyone, and everyone there then sees its lobby; until then, the host
	// reads "Pick a game" with a chip that says they host, and everyone else reads, on a card with the
	// host's face, that the host picks, over the tiles to wait for. A locked game says so and can't
	// be picked. From the pick's lobby, under its name, the host may go back to the choice to change
	// it.
	// A game the room never picks, as the night's awards, starts at the host's press, with no lobby,
	// and one the room keeps locked until the night has played enough counts the games it waits for,
	// then tells the host how many the night played, and everyone else who opens it.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	// Its own module, so that the entry takes none of game-kit's components with it.
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { Button, Chip, MemberFace, Notice, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import {
		choiceShows,
		createChanging,
		locks,
		pickGame,
		tileOrder,
		tileSays,
		type TileSays,
	} from './choice';
	import GameTile from './GameTile.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';

	let {
		i18n,
		games,
		room,
		live,
		open,
		connection,
		launch,
	}: {
		i18n: I18n;
		/** The games launched from here, locked ones included. */
		games: readonly ListedGame[];
		/** The room as it is, or as it last was while it opens again. */
		room: RoomSnapshot;
		/** Whether the room is open, rather than opening again: until it is, the choice waits. */
		live: boolean;
		/** Whether the player is at the table. Away from it, a change of game in the making is forgotten. */
		open: boolean;
		/** The stay, which is this choice's for as long as it shows. */
		connection: RoomConnection;
		launch: LobbyLauncher;
	} = $props();

	// The pick the host went back to the choice from, to change it. It takes Back while it is open,
	// so that the first press returns to the pick's lobby and the next leaves the table.
	const changing = untrack(() => createChanging(launch.claimBack));
	const changed = fromStore(changing);
	const hosting = $derived(room.view.hostId === room.you);
	const host = $derived(room.view.players.find((player) => player.id === room.view.hostId));
	const shows = $derived(
		choiceShows(games, room.view.selectedGame, { hosting, changing: changed.current }),
	);
	// The host's pick, which the room decides on, and why it didn't, until the next one.
	const requests = untrack(() => createLobbyRequests<'game'>((action) => connection.act(action)));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);

	const nameOf = (game: ListedGame): string => game.entry.name[i18n.locale];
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

	// Away from the table, or once the room holds a pick other than the one being changed, nothing is
	// being changed any more, and the lobby is what shows when the host comes back.
	$effect(() => {
		if (!open || shows.kind === 'lobby') changing.stop();
	});
	$effect(() => () => changing.stop());

	const pick = (game: ListedGame): void => {
		// The one the room holds goes back to its lobby; another shows once the room holds it.
		if (holds(game)) changing.stop();
		requests.pick(
			'game',
			() => holds(game),
			() => pickGame(game),
		);
	};

	// As the host comes back to the choice from the pick's lobby, the focus goes to the pick, so that
	// the keyboard and a gamepad go on from there.
	const focusPick = (list: HTMLElement): void => {
		if (untrack(() => changed.current) === null) return;
		list.querySelector<HTMLElement>('.picked button')?.focus();
	};
</script>

{#if shows.kind === 'lobby'}
	{@const game = shows.game}
	<div class="stage">
		<div class="head">
			<h3>{nameOf(game)}</h3>
			{#if hosting}
				<Button variant="secondary" small disabled={!live} onclick={() => changing.start(game.id)}>
					{i18n.t('table.change')}
				</Button>
			{/if}
		</div>
		<div class="column">
			<!-- Another pick is another lobby. -->
			{#key game.id}
				<LobbyStage {i18n} {game} {connection} {launch} members={room.view.players.length} />
			{/key}
		</div>
	</div>
{:else}
	<div class="choice" aria-busy={asked.current.waiting.length > 0}>
		{#if hosting}
			<div class="head">
				<h3>{i18n.t('table.pick')}</h3>
				<Chip icon="crown" text={i18n.t('member.host')} />
			</div>
		{:else if host !== undefined}
			<div class="waiting">
				<MemberFace
					member={{ ...host, host: true, away: !room.online.includes(host.id) }}
					size={40}
					label={i18n.t('avatar.label', { name: host.name })}
				/>
				<p>{i18n.t('table.waitPick', { name: host.name })}</p>
			</div>
		{/if}
		<ul {@attach focusPick}>
			{#each tileOrder(games) as game (game.id)}
				{@const picked = game === shows.picked}
				{@const says = tileSays(game, room.view.session, { hosting, host: host?.name })}
				{@const words = says === null ? undefined : say(says)}
				<li class={{ picked, banner: game.entry.mode === true }}>
					<GameTile
						{i18n}
						{game}
						{picked}
						locked={locks(says) ? words : undefined}
						line={locks(says) ? undefined : words}
						disabled={!live}
						onpick={hosting ? () => pick(game) : undefined}
					/>
				</li>
			{/each}
		</ul>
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
	</div>
{/if}

<style>
	h3 {
		min-width: 0;
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}

	/* What's chosen, or that it's the host's to choose, at the start, and the host's chip or way back
	   to the choice at the end. */
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2) var(--ui-space-3);
		width: 100%;
	}

	/* The pick's name over its lobby, as wide as a game's column, which the page widens where it
	   gives a game more room (game-kit's --kit-column), so that the name lines up with the lobby
	   under it. */
	.stage {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
	}

	/* The lobby takes the whole column the name took: the page's column may be a share of the place
	   it's read in, which the lobby, inside the stage, would take again of a narrower one. */
	.column {
		--kit-column: 100%;
	}

	/* On a phone, the pick's lobby takes the rest of the place's height, down to the screen's foot,
	   where its Start sits however short the lobby is (LobbyStage.svelte). */
	:global(html[data-layout='phone']) .stage {
		flex: 1 0 auto;
	}

	:global(html[data-layout='phone']) .column {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
	}

	/* On a computer, as tall as what the lobby holds, up to the rest of the place's height and no
	   more, in its middle: past that, what the lobby holds scrolls within it rather than the place
	   (LobbyStage.svelte). */
	:global(html[data-layout='computer']) .stage {
		flex: 0 1 auto;
		min-height: 0;
		margin-block: auto;
	}

	:global(html[data-layout='computer']) .column {
		display: flex;
		flex: 0 1 auto;
		flex-direction: column;
		min-height: 0;
	}

	/* Its own room at its foot, where the place leaves none, for a lobby's Start to sit flush. */
	.choice {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: 820px;
		padding-bottom: var(--ui-space-5);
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

	/* The tiles: square, two to a row, and a mode's banner across the row, 2.5 times as wide as
	   tall. Between them, room for the pick's ring and the focus ring out of their edges. */
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-3);
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		min-width: 0;
		aspect-ratio: 1 / 1;
	}

	li.banner {
		grid-column: 1 / -1;
		aspect-ratio: 2.5 / 1;
	}

	/* On a computer, or a tablet: four to a row, under a banner 150 px tall. */
	@media (min-width: 600px) {
		ul {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: var(--ui-space-4);
		}

		li.banner {
			height: 150px;
			aspect-ratio: auto;
		}
	}

	/* On a phone turned sideways, under the strip: as many to a row as fit at 120 px or more, six of
	   them at 844 px, shorter than wide, so that every game fits with little scrolling; a mode's
	   banner two tiles wide. */
	@media (max-height: 500px) {
		.choice {
			gap: var(--ui-space-3);
		}

		ul {
			grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
			grid-auto-rows: 104px;
		}

		li,
		li.banner {
			height: auto;
			aspect-ratio: auto;
		}

		li.banner {
			grid-column: span 2;
		}
	}
</style>
