<script lang="ts">
	// The games where they're launched from, as the plaza's table where every game is played: a grid
	// of their tiles, the modes first as wide banners, two to a row on a phone held upright, four on
	// a computer and as many as fit on a phone turned sideways. The host picks one through the room,
	// which holds the pick for everyone, and everyone there then sees its lobby; until then, the host
	// reads "Pick a game" with a chip that says they host, and everyone else reads, on a card with the
	// host's face, that the host picks, over the tiles to wait for. A locked game says so and can't
	// be picked. Over the pick's lobby, the host changes it from a strip of every game's picture, in
	// the grid's order, the pick larger and ringed, which scrolls sideways where they don't all fit.
	// A game the room never picks, as the night's awards, starts at the host's press, with no lobby,
	// and one the room keeps locked until the night has played enough counts the games it waits for,
	// then tells the host how many the night played, and everyone else who opens it.
	import type { RoomConnection, RoomSnapshot } from '@partydita/core';
	// Its own module, so that the entry takes none of game-kit's components with it.
	import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
	import { Chip, MemberFace, Notice, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { choiceShows, locks, pickGame, tileOrder, tileSays, type TileSays } from './choice';
	import GameStripTile from './GameStripTile.svelte';
	import GameTile from './GameTile.svelte';
	import type { LobbyLauncher } from './lobby';
	import LobbyStage from './LobbyStage.svelte';
	import type { ListedGame } from './registry';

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
		/** Whether the room is open, rather than opening again: until it is, the choice waits. */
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

	// The strips the pick was brought into sight in already, which it then slides to.
	const seen = new WeakSet<HTMLElement>();
	// The strip's tile at `index`, the pick's, in the middle of what the strip shows, where it scrolls
	// sideways, as on a phone: at once as the strip comes, and smoothly as the room holds another
	// pick, but with less motion asked for. Only the strip scrolls, never what's around it, as an
	// element's scrollIntoView would.
	const showPick =
		(index: number) =>
		(strip: HTMLElement): void => {
			const tile = strip.children[index];
			if (!(tile instanceof HTMLElement)) return;
			const window = strip.ownerDocument.defaultView;
			const glide =
				seen.has(strip) && !window?.matchMedia('(prefers-reduced-motion: reduce)').matches;
			seen.add(strip);
			strip.scrollTo({
				left: tile.offsetLeft - (strip.clientWidth - tile.offsetWidth) / 2,
				behavior: glide ? 'smooth' : 'auto',
			});
		};
</script>

{#if shows.kind === 'lobby'}
	{@const game = shows.game}
	<div class="stage">
		{#if hosting}
			<!-- Every game's picture alone, in the grid's order, named for screen readers. -->
			<ul
				class="strip"
				aria-label={i18n.t('table.change')}
				aria-busy={waiting}
				{@attach showPick(order.indexOf(game))}
			>
				{#each order as other (other.id)}
					{@const picked = other === game}
					{@const says = tileSays(other, room.view.session, { hosting, host: host?.name })}
					<li class={{ picked }}>
						<GameStripTile
							{i18n}
							game={other}
							{picked}
							locked={says !== null && locks(says) ? say(says) : undefined}
							disabled={!live}
							onpick={() => pick(other)}
						/>
					</li>
				{/each}
			</ul>
			{@render refused()}
		{/if}
		<div class="column">
			<!-- Another pick is another lobby. -->
			{#key game.id}
				<LobbyStage {i18n} {game} {connection} {launch} members={room.view.players.length} />
			{/key}
		</div>
	</div>
{:else}
	<div class="choice" aria-busy={waiting}>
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
		<ul class="grid">
			{#each order as game (game.id)}
				{@const says = tileSays(game, room.view.session, { hosting, host: host?.name })}
				{@const words = says === null ? undefined : say(says)}
				<li class={{ banner: game.entry.mode === true }}>
					<GameTile
						{i18n}
						{game}
						locked={locks(says) ? words : undefined}
						line={locks(says) ? undefined : words}
						disabled={!live}
						onpick={hosting ? () => pick(game) : undefined}
					/>
				</li>
			{/each}
		</ul>
		{@render refused()}
	</div>
{/if}

{#snippet refused()}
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
{/snippet}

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

	/* That it's the host's to choose, at the start, and the host's chip at the end. */
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2) var(--ui-space-3);
		width: 100%;
	}

	/* The pick's lobby, as wide as a game's column, which the page widens where it gives a game more
	   room (game-kit's --kit-column), under the host's strip. It takes the rest of the place's
	   height, down to the screen's foot, where its Start sits however short the lobby is
	   (LobbyStage.svelte). */
	.stage {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
		flex: 1 0 auto;
	}

	/* The host's strip: a row of small squares, the pick larger, which scrolls sideways where they
	   don't all fit, as on a phone, the bar showing only where a mouse may need it. Room round the
	   squares for the pick's ring and the focus ring, which what scrolls would cut, and that room
	   out past the column's sides, so that the squares line up with the lobby under them. */
	.strip {
		--tile: 52px;
		--pick: 62px;
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0 calc(-1 * var(--out));
		padding: var(--out);
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scrollbar-width: thin;
		list-style: none;
	}

	.strip li {
		flex: none;
		width: var(--tile);
		height: var(--tile);
	}

	.strip li.picked {
		width: var(--pick);
		height: var(--pick);
	}

	/* A touch screen scrolls it at a swipe, with no bar. */
	@media (hover: none) {
		.strip {
			scrollbar-width: none;
		}

		.strip::-webkit-scrollbar {
			display: none;
		}
	}

	/* On a computer, larger, and in as many rows as it takes, so that a mouse reaches every game
	   without scrolling sideways: all of them in one row at 1280 px wide. */
	:global(html[data-layout='computer']) .strip {
		--tile: 60px;
		--pick: 76px;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
		overflow: visible;
	}

	/* The lobby takes the whole column the stage took: the page's column may be a share of the place
	   it's read in, which the lobby, inside the stage, would take again of a narrower one. */
	.column {
		--kit-column: 100%;
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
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
	   tall. Between them, room for the focus ring out of their edges. */
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-3);
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.grid li {
		min-width: 0;
		aspect-ratio: 1 / 1;
	}

	.grid li.banner {
		grid-column: 1 / -1;
		aspect-ratio: 2.5 / 1;
	}

	/* On a computer, or a tablet: four to a row, under a banner 150 px tall. */
	@media (min-width: 600px) {
		.grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: var(--ui-space-4);
		}

		.grid li.banner {
			height: 150px;
			aspect-ratio: auto;
		}
	}

	/* On a phone turned sideways, under the plaza's strip: as many to a row as fit at 120 px or
	   more, six of them at 844 px, shorter than wide, so that every game fits with little
	   scrolling; a mode's banner two tiles wide. */
	@media (max-height: 500px) {
		.choice {
			gap: var(--ui-space-3);
		}

		.grid {
			grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
			grid-auto-rows: 104px;
		}

		.grid li,
		.grid li.banner {
			height: auto;
			aspect-ratio: auto;
		}

		.grid li.banner {
			grid-column: span 2;
		}
	}
</style>
