<script lang="ts">
	// The table's panel, on the sky as a game's screen is, and in a game's lobby on the game's world,
	// its card's color under a veil deep enough for the words (the theme's world shades): the way back
	// to the plaza and, while the plaza draws, the eye that hides it, with a note when the plaza hid
	// itself for being too slow, and before it, for one of the room's members, the gestures and quick
	// phrases' button; what the room needs the player to know first; and its games before one starts,
	// whose code its holder fetches, a chunk of its own: until it's there, the table's shape, as their
	// own wait begins with it, which carries on where it stood, or that it couldn't connect, with
	// "Try again", or, where a newer build took it away, that a new version is ready, with the
	// platform's relaunch.
	// Every game this app has is launched from here, the host's pick among them and its lobby
	// included, each headed by its own step, and while one runs, the panel says the game will appear
	// there. The table's
	// name names it for screen readers. Its buttons go where a game's screen's go: over the plaza
	// beside it, round over a phone's strip, and over a computer's column's top with the way back in
	// its words; and with no plaza to show, in a row at its head, on a computer where they'd be over
	// the column. Never at its foot, which is a lobby's Start's alone. They're the same buttons
	// wherever they go, so that the focus stays on one as the plaza hides or shows again.
	import type { ChunkFailure, Platform, RoomConnection, RoomSnapshot } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import { ChunkFailureNote, Icon, IconButton, Wait, type I18n } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { NightChannel } from './daily/channelNight';
	import type GameLobby from './gameHost/GameLobby.svelte';
	import type { LobbyLauncher } from './gameHost/lobby';
	import type { ListedGame } from './gameHost/registry';
	import TableShape from './gameHost/TableShape.svelte';
	import { tableShape } from './gameHost/tableWait';
	import { worldGame } from './gameHost/world';

	let {
		games,
		i18n,
		connection,
		kept,
		creating,
		launch,
		lobby,
		lobbyFailed,
		onRetryLobby,
		nightChannel,
		relaunch,
		canHide,
		plazaHidden,
		beside = false,
		tooSlow = false,
		onBack,
		onTogglePlaza,
		moments,
		notice,
		onReady,
	}: {
		/** The games this app has, one at least, launched from the table. */
		games: readonly ListedGame[];
		i18n: I18n;
		/** The stay in the room the player is in, or none out of a room. */
		connection: RoomConnection | undefined;
		/**
		 * The room as the stay last had it, where it stopped and keeps it under the pause, or opens it
		 * again from there.
		 */
		kept?: RoomSnapshot | undefined;
		/**
		 * Whether the room on its way is one the player creates, which the player will host. Out of a
		 * room, where every way to the table creates one, unless said otherwise.
		 */
		creating?: boolean | undefined;
		/** Launches a game's lobby for a stay. */
		launch: LobbyLauncher;
		/** What shows its games before one starts, once its code is there. */
		lobby: typeof GameLobby | undefined;
		/** Why its code didn't come, until "Try again". */
		lobbyFailed?: ChunkFailure | undefined;
		/** Asks for its code once more. */
		onRetryLobby: () => void;
		/** The offer of the Daily Trivia for the Activity's channel, and today's, between games. */
		nightChannel: NightChannel;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/**
		 * Whether the 3D plaza shows beside the panel, as a strip along its top or a column at its
		 * left, whose top the panel's buttons go over.
		 */
		beside?: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
		/**
		 * The gestures and quick phrases' button, where the player may make them: whether their sheet
		 * is open, and what opens it. None where they may not, as out of a room.
		 */
		moments?: { readonly open: boolean; readonly onOpen: () => void } | undefined;
		/** What the room needs the player to know first, as a game this version doesn't have. */
		notice?: Snippet | undefined;
		/** Told whether its games' place shows what it holds, its wait over, each time that changes. */
		onReady?: ((ready: boolean) => void) | undefined;
	} = $props();

	const id = $props.id();
	const stay = $derived(connection && fromStore(connection));
	// The room as it is, or as it last was while it opens again or the stay stopped.
	const room = $derived(stay && 'room' in stay.current ? stay.current.room : kept);
	const world = $derived(room && worldGame(games, room.view));
	// Whether the table's shape showed while the code came, which the games' own wait then shows at
	// once.
	let shaped = $state(false);
</script>

<section
	class={['panel', { beside, world: world !== undefined }]}
	style:--world={world && PALETTE[world.entry.card.color]}
	aria-labelledby="{id}-name"
>
	<h2 id="{id}-name" class="hidden">{i18n.t('table.name')}</h2>
	<div class="actions">
		<button type="button" class="back" onclick={onBack}>
			<Icon name="back" />
			<span class="words">{i18n.t('table.back')}</span>
		</button>
		<div class="tools">
			{#if moments}
				<IconButton
					icon="smile"
					label={i18n.t('moments.short')}
					haspopup="dialog"
					expanded={moments.open}
					floating={beside}
					onclick={moments.onOpen}
				/>
			{/if}
			{#if canHide}
				<!-- The eye crossed out hides the plaza, and open shows it again. -->
				<IconButton
					icon={plazaHidden ? 'eye' : 'eyeOff'}
					label={i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
					floating={beside}
					onclick={onTogglePlaza}
				/>
			{/if}
		</div>
	</div>
	{#if canHide && plazaHidden && tooSlow}
		<p role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	{@render notice?.()}
	{#if lobby}
		{@const Lobby = lobby}
		<Lobby
			{i18n}
			{games}
			{connection}
			{kept}
			{creating}
			{launch}
			{shaped}
			{nightChannel}
			{relaunch}
			{onReady}
		/>
	{:else if lobbyFailed}
		<ChunkFailureNote {i18n} failed={lobbyFailed} {relaunch} onRetry={onRetryLobby} />
	{:else}
		<!-- The wait the games' own begins with: the same words, and the same shape, laid out alike. -->
		<Wait
			waiting
			label={i18n.t(room === undefined ? 'table.roomComing' : 'game.loading')}
			onLook={(look) => (shaped = look === 'shape')}
		>
			{#snippet shape()}
				<TableShape {games} shape={tableShape(games, room, creating ?? connection === undefined)} />
			{/snippet}
		</Wait>
	{/if}
</section>

<style>
	/* As tall as the place it shows in, on the sky, which stays put while what it holds scrolls over
	   it, as a game's frame does, so that a lobby's foot, stuck to the foot of what scrolls, sits on
	   the sky's foot. From the top down, so that it follows the strip's edge as the strip moves. Its
	   paddings are a phone's, or a computer's where the page is laid out for one, but at its foot,
	   where a lobby's Start sticks flush, with nothing showing under it. Not positioned, so that its
	   buttons over the plaza are placed on the table's place, out of what scrolls. */
	.panel {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-4);
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-4) var(--ui-space-4) 0;
		background: var(--ui-sky);
		color: var(--ui-text);
		text-align: start;
	}

	:global(html[data-layout='computer']) .panel {
		--panel-top: var(--ui-space-6);
		--panel-side: var(--ui-space-7);
		padding: var(--panel-top) var(--panel-side) 0;
	}

	/* In a game's lobby, the game's world: its card's color under a veil of black, under every word
	   at least as deep as they need, and deeper down a phone's panel; on a computer, deepest at the
	   left, where the words go, and lightest at the right, toward the game's picture. Its color comes
	   in softly as another game is picked. */
	.panel.world {
		background-color: var(--world);
		background-image: linear-gradient(var(--ui-world-words), var(--ui-world-deep));
		transition: background-color var(--ui-fade) ease-out;
	}

	:global(html[data-layout='computer']) .panel.world {
		background-image: linear-gradient(
			to right,
			var(--ui-world-deep),
			var(--ui-world-words) 60%,
			var(--ui-world-light)
		);
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* With no plaza beside it, a row at its head: the way back at its start, and the eye at its end. */
	.actions {
		box-sizing: border-box;
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
		width: 100%;
	}

	/* Emotes and the eye, at the row's end. */
	.tools {
		display: flex;
		gap: var(--ui-space-2);
	}

	/* On a computer, as wide as the plaza's column within a closer inset, as a game's screen's are:
	   over the column (below), and with no plaza beside it, in that row where they'd be over the
	   column, out of the panel's paddings to near the screen's top and left, so that the eye stays
	   under the pointer that hides or shows the plaza. */
	:global(html[data-layout='computer']) .actions {
		width: calc(var(--ui-size-plaza-column) - 2 * var(--ui-space-3));
	}

	:global(html[data-layout='computer']) .panel:not(.beside) .actions {
		align-self: flex-start;
		margin: calc(var(--ui-space-3) - var(--panel-top)) 0 0
			calc(var(--ui-space-3) - var(--panel-side));
	}

	/* Over the plaza, as a game's screen's are: lifted, along the top of a phone's strip, within the
	   screen's safe area, in the gear's place across the plaza; or of a computer's column, as wide as
	   it within the closer inset a game's screen's take there. Taps between them go through to the
	   plaza. */
	.beside .actions {
		position: absolute;
		top: calc(var(--ui-size-inset-top) + env(safe-area-inset-top));
		right: calc(var(--ui-size-inset-top) + env(safe-area-inset-right));
		left: calc(var(--ui-size-inset-top) + env(safe-area-inset-left));
		width: auto;
		pointer-events: none;
	}

	:global(html[data-layout='computer']) .beside .actions {
		top: calc(var(--ui-space-3) + env(safe-area-inset-top));
		right: auto;
		left: calc(var(--ui-space-3) + env(safe-area-inset-left));
	}

	.beside .actions > :global(*) {
		pointer-events: auto;
	}

	/* The way back, as a game's screen's: round, as the eye is, its words for screen readers alone;
	   and on a computer, its icon and its words, as tall, close to its edges, as in the game's
	   screen's row. */
	.back {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-muted);
		font: var(--ui-text-button);
		white-space: nowrap;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	:global(html[data-layout='computer']) .back {
		width: auto;
		padding: 0 var(--ui-space-3) 0 var(--ui-space-2);
		border-radius: var(--ui-radius-float);
		color: var(--ui-text);
	}

	:global(html[data-layout='computer']) .words {
		position: static;
		width: auto;
		height: auto;
		overflow: visible;
		clip: auto;
	}

	@media (hover: hover) {
		.back:hover {
			color: var(--ui-text);
		}
	}

	.back:active {
		transform: scale(0.94);
	}

	.back:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .back:focus:not(:focus-visible) {
		outline: none;
	}

	.beside .back {
		box-shadow: var(--ui-lift-1);
	}
</style>
