<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: the
	// host picks one through the room, which holds the pick for everyone, and everyone there then sees
	// its lobby; until then, everyone else reads that the host picks. A locked game says so and can't be
	// picked. From the pick's lobby, the host may go back to the choice to change it.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	// Its own module, so that the entry takes none of game-kit's components with it.
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { Button, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { choiceShows, createChanging, pickGame } from './choice';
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
	<div class="head">
		<h3>{nameOf(game)}</h3>
		{#if hosting}
			<Button quiet disabled={!live} onclick={() => changing.start(game.id)}>
				{i18n.t('table.change')}
			</Button>
		{/if}
	</div>
	<!-- Another pick is another lobby. -->
	{#key game.id}
		<LobbyStage {i18n} {game} {connection} {launch} />
	{/key}
{:else}
	<div class="choice" aria-busy={asked.current.waiting.length > 0}>
		{#if hosting}
			<h3>{i18n.t('table.pick')}</h3>
		{:else if host !== undefined}
			<p>{i18n.t('table.waitPick', { name: host.name })}</p>
		{/if}
		<ul {@attach focusPick}>
			{#each games as game (game.id)}
				{@const locked = !game.entry.available}
				{@const picked = game === shows.picked}
				<li class={{ picked, locked }}>
					{#if hosting}
						<Button big disabled={locked || !live} onclick={() => pick(game)}>
							{@render named(game, locked, picked)}
						</Button>
					{:else}
						<span class="game">{@render named(game, locked, picked)}</span>
					{/if}
				</li>
			{/each}
		</ul>
		{#if note}
			<div class="note" role="alert">
				<p>{i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
				{#if note.kind === 'unanswered'}
					<Button quiet onclick={requests.retry}>{i18n.t('failure.retry')}</Button>
				{/if}
			</div>
		{/if}
	</div>
{/if}

{#snippet named(game: ListedGame, locked: boolean, picked: boolean)}
	<span class="name">{nameOf(game)}</span>
	{#if locked}
		<span class="tag">{i18n.t('table.locked')}</span>
	{:else if picked}
		<span class="tag">{i18n.t('table.picked')}</span>
	{/if}
{/snippet}

<style>
	h3 {
		margin: 0;
		font-size: 1.25rem;
	}

	p {
		margin: 0;
		opacity: 0.8;
	}

	/* The pick's name, and the host's way back to the choice beside it. */
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px 16px;
	}

	.choice {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		max-width: 400px;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A game's name, and under it whether it's locked or the room's pick, in words. */
	.name,
	.tag {
		display: block;
	}

	.tag {
		font-size: 0.875rem;
		font-weight: 400;
		opacity: 0.85;
	}

	/* As everyone else reads the choice: the games, on a faint card rather than a button's pill,
	   since they have nothing to press. */
	.game {
		display: block;
		padding: 10px 16px;
		border-radius: 12px;
		background: rgb(127 127 127 / 15%);
		font-size: 1.125rem;
		font-weight: 600;
	}

	.locked .game {
		opacity: 0.5;
	}

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px 12px;
	}
</style>
