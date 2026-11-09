<script lang="ts">
	// A game at the table's choice, as its tile: its card's scene filling it over the card's color,
	// and its name and line over a dark fade at its foot, or what the table says in place of the
	// line, as how many games the night played. A mode is a wide banner, its scene at its
	// end and its words beside it. For the host, a button that picks it, ringed in yellow and grown a
	// little where the keyboard or a gamepad reaches it; for everyone else, the same tile with nothing
	// to press. The room's pick is ringed in pink with "Picked", and a locked game is greyed, with
	// "Locked" taped across its corner and why in place of its line. Screen readers hear its name, its
	// line and those marks, and none of its scene.
	import { SCENE } from '@partydita/game-kit/card';
	import { PALETTE, rgbOf } from '@partydita/game-kit/palette';
	import type { I18n } from '@partydita/ui';
	import type { ListedGame } from './registry';

	let {
		i18n,
		game,
		picked = false,
		locked,
		line,
		disabled = false,
		onpick,
	}: {
		i18n: I18n;
		game: ListedGame;
		/** The room's pick, as the host comes back to the choice to change it. */
		picked?: boolean;
		/** Why it can't be picked, said in place of its line; none for a game that can. */
		locked?: string | undefined;
		/** What it says in place of its card's line while it can be pressed, as the night's count. */
		line?: string | undefined;
		/** The host's tile can't be pressed now, as while the room opens again. */
		disabled?: boolean;
		/** The host's press, which picks it; without it, the tile is there to read. */
		onpick?: (() => void) | undefined;
	} = $props();

	const card = $derived(game.entry.card);
	const banner = $derived(game.entry.mode === true);
	const tile = $derived({ tile: true, banner, picked, locked: locked !== undefined });
</script>

{#if onpick}
	<button
		type="button"
		class={tile}
		disabled={disabled || locked !== undefined}
		onclick={onpick}
		style:--tile-color={PALETTE[card.color]}
		style:--tile-ink={PALETTE.ink}
		style:--tile-ink-rgb={rgbOf(PALETTE.ink)}
		style:--tile-pink={PALETTE.pink}
		style:--tile-yellow={PALETTE.yellow}
	>
		{@render face()}
	</button>
{:else}
	<div
		class={tile}
		style:--tile-color={PALETTE[card.color]}
		style:--tile-ink={PALETTE.ink}
		style:--tile-ink-rgb={rgbOf(PALETTE.ink)}
		style:--tile-pink={PALETTE.pink}
		style:--tile-yellow={PALETTE.yellow}
	>
		{@render face()}
	</div>
{/if}

{#snippet face()}
	<span class="art" aria-hidden="true">
		<svg
			viewBox="0 0 {SCENE} {SCENE}"
			preserveAspectRatio={banner ? 'xMaxYMid meet' : 'xMidYMid slice'}
			focusable="false"
		>
			<circle cx={SCENE / 2} cy={SCENE / 2 + 2} r={SCENE / 2 - 10} fill="#fff" opacity="0.17" />
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- the game's own card, shapes alone, never anything a player wrote -->
			{@html card.scene}
		</svg>
	</span>
	<span class="words">
		<span class="name">{game.entry.name[i18n.locale]}</span>
		<span class="line">{locked ?? line ?? card.line[i18n.locale]}</span>
	</span>
	{#if picked}
		<span class="mark">
			<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
				<path d="M5 12.5l4.5 4.5L19 7.5" />
			</svg>
			{i18n.t('table.picked')}
		</span>
	{/if}
	{#if locked !== undefined}
		<span class="tape">
			<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
				<rect x="5" y="10.5" width="14" height="10" rx="2.5" />
				<path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
			</svg>
			{i18n.t('table.locked')}
		</span>
	{/if}
{/snippet}

<style>
	/* A square of the game's color, a little raised, its scene clipped to its rounded corners. */
	.tile {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 10px;
		overflow: hidden;
		background: var(--tile-color);
		box-shadow: 0 4px 0 rgb(0 0 0 / 35%);
		color: #fff;
		font: inherit;
		text-align: left;
		transition: transform 0.15s;
		/* No double-tap zoom, so a tap acts at once, and no square flash over the press. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button.tile {
		cursor: pointer;
	}

	button.tile:disabled {
		cursor: default;
	}

	/* While the room opens again, the host's tiles wait, dimmed. A locked one is greyed instead. */
	button.tile:disabled:not(.locked) {
		opacity: 0.5;
	}

	button.tile:active:not(:disabled) {
		transform: scale(0.98);
	}

	/* The keyboard's and a gamepad's place: a thick yellow ring, the tile a little bigger, over its
	   neighbours. A click or a tap shows none: browsers don't count a gamepad, so the page carries
	   data-gamepad while one is in use, and Safari before 15.4, with no :focus-visible, keeps it. */
	.tile:focus {
		z-index: 1;
		outline: 4px solid var(--tile-yellow);
		outline-offset: 3px;
		transform: scale(1.04);
	}

	.banner:focus {
		transform: scale(1.02);
	}

	:global(html:not([data-gamepad])) .tile:focus:not(:focus-visible) {
		outline: none;
		transform: none;
	}

	/* With less motion, the ring alone: nothing grows or shrinks. */
	@media (prefers-reduced-motion: reduce) {
		.tile {
			transition: none;
		}

		.tile:focus,
		button.tile:active:not(:disabled) {
			transform: none;
		}
	}

	.art {
		position: absolute;
		inset: 0;
		background: var(--tile-color);
	}

	.art svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* A mode's scene at the banner's end, its words beside it. */
	.banner .art svg {
		margin-left: auto;
		width: 74%;
	}

	/* The name and the line over a dark fade at the tile's foot. */
	.words {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 30px 10px 9px;
		background: linear-gradient(rgb(var(--tile-ink-rgb) / 0%), rgb(var(--tile-ink-rgb) / 90%) 46%);
	}

	.name {
		font-size: 15px;
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: 0;
	}

	.line {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		color: #e9e2ff;
		font-size: 11.5px;
		line-height: 1.25;
	}

	.banner .words {
		top: 0;
		right: auto;
		width: 54%;
		justify-content: flex-end;
		padding: 40px 14px 12px;
		background: linear-gradient(
			90deg,
			rgb(var(--tile-ink-rgb) / 92%) 35%,
			rgb(var(--tile-ink-rgb) / 0%)
		);
	}

	.banner .name {
		font-size: 26px;
		font-weight: 900;
	}

	.banner .line {
		font-size: 13px;
	}

	/* The room's pick: a pink border inside its edge, and "Picked" at its corner. */
	.picked::after {
		content: '';
		position: absolute;
		inset: 0;
		border: 4px solid var(--tile-pink);
		border-radius: inherit;
		pointer-events: none;
	}

	.mark {
		position: absolute;
		top: 8px;
		left: 8px;
		display: flex;
		align-items: center;
		gap: 3px;
		padding: 3px 9px 3px 6px;
		border-radius: 999px;
		background: var(--tile-pink);
		box-shadow: 0 2px 0 rgb(0 0 0 / 25%);
		font-size: 11.5px;
		font-weight: 800;
		line-height: 1.2;
	}

	.mark svg {
		width: 14px;
		height: 14px;
		fill: none;
		stroke: currentColor;
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* A locked game: its scene greyed, its why in yellow, and "Locked" taped across its corner. */
	.locked .art {
		filter: grayscale(0.9) brightness(0.55);
	}

	.locked .name {
		color: #d6d0ea;
	}

	.locked .line {
		color: var(--tile-yellow);
		font-weight: 700;
	}

	/* The tape is as long as its word in the player's language. Moved up its own height and right by
	   1 − 1/√2 of its length, then turned about its inner edge's start, its inner edge runs from the
	   tile's top edge to its right edge, however long it is. Those edges cut its ends at 45°, so each
	   end runs past the word by the tape's height, its line and both paddings, and none of the word
	   is cut. */
	.tape {
		--line: 15px;
		--pad: 4px;
		position: absolute;
		top: 0;
		right: 0;
		display: flex;
		align-items: center;
		gap: 4px;
		padding: var(--pad) calc(var(--line) + 2 * var(--pad));
		transform: translate(29.29%, -100%) rotate(45deg);
		transform-origin: 0 100%;
		background: var(--tile-yellow);
		box-shadow: 0 2px 0 rgb(0 0 0 / 30%);
		color: var(--tile-ink);
		font-size: 10.5px;
		font-weight: 900;
		line-height: var(--line);
		letter-spacing: 1px;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.tape svg {
		width: 12px;
		height: 12px;
		fill: currentColor;
	}

	.tape path {
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
	}

	/* On a phone turned sideways, the tiles are shorter, and their words smaller. */
	@media (max-height: 500px) {
		.words {
			padding: 18px 8px 7px;
		}

		.name {
			font-size: 13px;
		}

		.line {
			font-size: 10.5px;
		}

		.banner .words {
			padding: 30px 10px 8px;
		}

		.banner .name {
			font-size: 19px;
		}

		.banner .line {
			font-size: 11px;
		}

		.mark {
			top: 6px;
			left: 6px;
			font-size: 10px;
		}

		/* A thinner tape, its letters smaller and closer, with no padlock: the shorter the tape, the
		   less far down the tile it reaches, and the name and the line, wrapped, take most of it. */
		.tape {
			--line: 11px;
			--pad: 3px;
			font-size: 8px;
			letter-spacing: 0.5px;
		}

		.tape svg {
			display: none;
		}
	}
</style>
