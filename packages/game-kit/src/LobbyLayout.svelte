<script lang="ts">
	// A game's lobby laid out around what the game puts in it: one piece on a phone and a computer,
	// in the same markup, laid out by the page's layout in its styles alone.
	// - On a phone, as the production client's: who's in the room on its card; the game's card, its
	//   line and its rules' "?" over its options; why an ask didn't go through; and the start, stuck
	//   to the foot.
	// - On a computer, in two columns under who's in the room, drawn as the table's row, with the
	//   host's "Remove" in each bot's chip and "Add a bot" at its end: at the left, the game's
	//   picture as its tile draws it, its line and "How to play"; at the right, its options on their
	//   card, which scroll within it where they run past the place, why an ask didn't go through, and
	//   the start at the bottom right, right under them.
	// Its rules show over it, and Back closes them. It decides nothing: the game hands it the room's
	// lobby, its own words and its options, and every press is the game's to send.
	import { inertWhile, zoomOf } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import Card from './Card.svelte';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { LobbyContext, LobbySnapshot } from './lobby';
	import LobbyPlayers from './LobbyPlayers.svelte';
	import type { LobbyNote } from './lobbyRequests';
	import { lobbyChips } from './lobbyRow';
	import { wouldBePractice } from './practice';
	import RequestNote from './RequestNote.svelte';
	import { returnFocus } from './returnFocus.svelte';
	import RulesDialog from './RulesDialog.svelte';
	import StartBar from './StartBar.svelte';
	import type { TableChip } from './table';
	import TableRow from './TableRow.svelte';
	import Theme from './Theme.svelte';

	let {
		context,
		lobby,
		busy,
		description,
		rules,
		flush = false,
		note,
		onRetry,
		onAddBot,
		onRemoveBot,
		startDisabled,
		onstart,
		settings,
		reason,
	}: {
		/** What the lobby's context gives its layout: game-kit's texts, Back, Start's keys, the picture. */
		context: Pick<LobbyContext, 'kit' | 'claimBack' | 'claimStart' | 'picture'>;
		/** The room's lobby as it is now. */
		lobby: LobbySnapshot;
		/** An ask to the room is on its way. */
		busy: boolean;
		/** The game in a line, in its own words. */
		description: string;
		/** Its rules in a few numbered lines, in its own words, which "How to play" opens. */
		rules: readonly string[];
		/**
		 * The game's line flush with its card's edge, as some games' lobbies have always had it, rather
		 * than a couple of pixels in. A phone's alone: a computer's is laid out otherwise.
		 */
		flush?: boolean;
		/** Why the room refused an ask, or that it got no answer, until the next one. */
		note: LobbyNote | undefined;
		/** Sends again the ask that got no answer. */
		onRetry: () => void;
		/** Asks the room for one more bot. */
		onAddBot: () => void;
		/** Asks the room to take the bot with that id out. */
		onRemoveBot: (id: string) => void;
		/** The host's Start can't be pressed now, as before the room holds the game, or while it starts. */
		startDisabled: boolean;
		onstart: () => void;
		/** The host's options, or what the host picked for everyone else to read. */
		settings: Snippet;
		/** Why the room didn't start, under Start. */
		reason?: Snippet | undefined;
	} = $props();

	const kit = $derived(context.kit);
	const host = $derived(lobby.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const chips = $derived(lobbyChips(kit, lobby.members));
	// What the players' card says under who's in the room on a phone, said under the row on a computer.
	const watch = $derived(lobby.bots?.watch === true && lobby.members.some((member) => member.bot));
	const practice = $derived(wouldBePractice(lobby.members, lobby.bots));

	// The rules over the lobby, by the line that opened them: where they sit from the lobby's top, in
	// its own pixels, where the boxes read off the screen are in the screen's.
	let shown = $state<number | null>(null);
	let place: HTMLElement | undefined;
	const hold = (node: HTMLElement): (() => void) => {
		place = node;
		return () => (place = undefined);
	};
	returnFocus(() => shown !== null);
	const openRules = (event: MouseEvent): void => {
		const from = (event.currentTarget as HTMLElement | null)?.getBoundingClientRect().top ?? 0;
		const top = place?.getBoundingClientRect().top ?? 0;
		shown = Math.max(0, (from - top) / (place ? zoomOf(place) : 1));
	};

	// Start's keys, which do nothing while its rules show over it.
	const claimStart = $derived.by(() => {
		const claim = context.claimStart;
		return (
			claim &&
			((onStart: () => void) =>
				claim(() => {
					if (shown === null) onStart();
				}))
		);
	});
</script>

<Theme>
	<div class="place" {@attach hold}>
		<!-- Out of reach under its rules, by hand where the browser has no inert. -->
		<div class="lobby" aria-busy={busy} {@attach inertWhile(shown !== null)}>
			<div class="row">
				<TableRow
					{kit}
					{chips}
					words={kit('lobby.players', { count: lobby.members.length })}
					action={hosting && lobby.bots !== null ? remove : undefined}
					end={hosting && lobby.bots?.more ? add : undefined}
				/>
				{#if watch}
					<p class="aside">{kit('lobby.botsWatch')}</p>
				{/if}
				{#if practice}
					<p class="aside"><Icon icon={ICONS.smartToy} size={16} />{kit('lobby.botsPractice')}</p>
				{/if}
			</div>

			<div class="cards">
				<div class="players">
					<LobbyPlayers {kit} members={lobby.members} bots={lobby.bots} {onAddBot} {onRemoveBot} />
				</div>

				<div class="game">
					<Card>
						<div class="hero">
							{#if context.picture}
								<div class="picture" {@attach context.picture}></div>
							{/if}
							<div class={['tile', { flush }]}>
								<p class="description">{description}</p>
								<IconButton
									icon={ICONS.help}
									label={kit('kit.rules')}
									size={16}
									haspopup="dialog"
									words
									onclick={openRules}
								/>
							</div>
						</div>
						<div class="options">{@render settings()}</div>
					</Card>
				</div>

				{#if note}
					<div class="asked">
						<RequestNote {kit} {note} {onRetry} />
					</div>
				{/if}
			</div>

			<StartBar
				{kit}
				{hosting}
				host={host?.name}
				disabled={startDisabled}
				{onstart}
				{reason}
				{claimStart}
			/>
		</div>
		{#if shown !== null}
			<RulesDialog
				{kit}
				{rules}
				top={shown}
				claimBack={context.claimBack}
				onclose={() => (shown = null)}
			/>
		{/if}
	</div>
</Theme>

{#snippet add()}
	<GameButton look="secondary" small narrow icon={ICONS.add} onclick={onAddBot}>
		{kit('lobby.addBot')}
	</GameButton>
{/snippet}

{#snippet remove(chip: TableChip)}
	{#if chip.seat.bot}
		{@const label = kit('member.removeBot', { name: chip.seat.name })}
		<button
			type="button"
			class="drop"
			aria-label={label}
			title={label}
			onclick={() => onRemoveBot(chip.seat.id)}
		>
			<Icon icon={ICONS.close} size={18} />
		</button>
	{/if}
{/snippet}

<style>
	/* What the rules show over, as far down as the lobby goes. */
	.place {
		position: relative;
		display: flex;
		justify-content: center;
		width: 100%;
	}

	/* On a phone, as wide as the production client's lobby, its cards each under the one before, and
	   its start at the foot. Where the page gives a game's column more room (game-kit's
	   --kit-column), it's as wide as that column, and its cards sit side by side where two fit. */
	.lobby {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
		text-align: start;
	}

	.cards {
		display: flex;
		flex-flow: row wrap;
		gap: var(--ui-space-4);
		padding-bottom: var(--ui-space-4);
	}

	.cards > * {
		flex: 1 1 340px;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	/* A computer's alone: on a phone, who's in the room is on its card, and the game's card has no
	   picture. */
	.row,
	.picture {
		display: none;
	}

	/* The game's line, and its rules' "?" at its end. */
	.tile {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-2);
		padding: 2px 0 2px 2px;
	}

	.tile.flush {
		padding: 0;
	}

	.description {
		flex: 1;
		align-self: center;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* What the players' card says under who's in the room: a bot's icon first where it has one. */
	.aside {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a computer, as tall as what it holds, up to what the place leaves it, under who's in the room:
	   the game at the left, as wide as a column beside the main one and never more than about a
	   third, and its options at the right, as tall as they are up to the rest of the height, and
	   scrolling within their card past it, with why an ask didn't go through and the start under
	   them. The game's card and the cards' row give their pieces to this grid, and the players' card
	   gives way to the row. Its pieces keep apart by their margins, so that a piece that isn't there
	   leaves no gap. */
	:global(html[data-layout='computer']) .lobby {
		display: grid;
		grid-template-columns: min(var(--ui-size-aside), 35%) minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		grid-template-areas:
			'row row'
			'hero options'
			'hero asked'
			'hero foot';
		column-gap: var(--ui-space-6);
		padding-bottom: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .cards,
	:global(html[data-layout='computer']) .game,
	:global(html[data-layout='computer']) .game > :global(.card) {
		display: contents;
	}

	:global(html[data-layout='computer']) .players {
		display: none;
	}

	:global(html[data-layout='computer']) .row {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		grid-area: row;
		margin-bottom: var(--ui-space-4);
	}

	/* The game's picture, its line and "How to play", one under the other: the picture shortens where
	   the height runs short, its scene cut at its top and foot as a tile's is, and what still doesn't
	   fit scrolls, with room inside for a focus ring. */
	:global(html[data-layout='computer']) .hero {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		grid-area: hero;
		min-height: 0;
		margin: calc(-1 * var(--ui-space-2));
		padding: var(--ui-space-2);
		overflow-y: auto;
	}

	/* Never under half its column, so that its name and line keep some of its scene over them: past
	   that, what's under it scrolls instead. */
	:global(html[data-layout='computer']) .picture {
		display: block;
		flex: 0 1 auto;
		width: 100%;
		min-height: 50%;
		aspect-ratio: 1 / 1;
	}

	:global(html[data-layout='computer']) .tile {
		flex: none;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: 0;
	}

	:global(html[data-layout='computer']) .description {
		flex: none;
		align-self: auto;
		color: var(--ui-text);
		font: var(--ui-text-body);
	}

	:global(html[data-layout='computer']) .options {
		box-sizing: border-box;
		grid-area: options;
		min-height: 0;
		padding: var(--ui-space-4) var(--ui-space-5);
		overflow-y: auto;
		overscroll-behavior: contain;
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	/* The host's way to take a bot out, at its chip's end: round, in its quieter words, as small as
	   the chip leaves it room for, but never under a finger where the pointer is one. */
	.drop {
		display: inline-grid;
		place-items: center;
		width: var(--ui-size-chip);
		height: var(--ui-size-chip);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--ui-muted);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (pointer: coarse) {
		.drop {
			width: var(--ui-size-touch);
			height: var(--ui-size-touch);
		}
	}

	@media (hover: hover) {
		.drop:hover {
			background: rgb(var(--ui-text-rgb) / 8%);
			color: var(--ui-text);
		}
	}

	.drop:active {
		background: rgb(var(--ui-text-rgb) / 12%);
	}

	.drop:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .drop:focus:not(:focus-visible) {
		outline: none;
	}

	:global(html[data-layout='computer']) .asked {
		grid-area: asked;
		margin-top: var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .lobby > :global(.bar) {
		grid-area: foot;
		margin-top: var(--ui-space-4);
	}
</style>
