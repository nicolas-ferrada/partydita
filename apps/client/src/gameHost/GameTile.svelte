<script lang="ts">
	// A game at the table's choice, as its tile: its card's scene filling it over the card's color,
	// and its name and line over a dark fade at its foot, or what the table says in place of the
	// line, as how many games the night played. A mode is a wide banner, its scene at its end and its
	// words beside it. For the host, a button that picks it, ringed where the keyboard or a gamepad
	// reaches it; for everyone else, the same tile with nothing to press. The room's pick wears the
	// one look of what's picked, a ring out of its edge, with "Picked" and its check, and a locked
	// game is greyed, with "Locked" taped across its corner and why in place of its line. Screen
	// readers hear its name, its line and those marks, and none of its scene.
	import { SCENE } from '@partydita/game-kit/card';
	import { PALETTE } from '@partydita/game-kit/palette';
	import { Icon, type I18n } from '@partydita/ui';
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
	>
		{@render face()}
	</button>
{:else}
	<div class={tile} style:--tile-color={PALETTE[card.color]}>
		{@render face()}
	</div>
{/if}

{#snippet face()}
	<!-- What the tile's rounded corners clip: its scene, its words and its marks. Its ring goes out of
	     them. -->
	<span class="clip">
		<span class="art" aria-hidden="true">
			<svg
				viewBox="0 0 {SCENE} {SCENE}"
				preserveAspectRatio={banner ? 'xMaxYMid meet' : 'xMidYMid slice'}
				focusable="false"
			>
				<circle class="glow" cx={SCENE / 2} cy={SCENE / 2 + 2} r={SCENE / 2 - 10} />
				<!-- eslint-disable-next-line svelte/no-at-html-tags -- the game's own card, shapes alone, never anything a player wrote -->
				{@html card.scene}
			</svg>
		</span>
		<span class="words">
			<span class="name">{game.entry.name[i18n.locale]}</span>
			<span class="line">{locked ?? line ?? card.line[i18n.locale]}</span>
		</span>
		{#if picked}
			<span class="mark"><Icon name="check" small />{i18n.t('table.picked')}</span>
		{/if}
		{#if locked !== undefined}
			<span class="tape"><Icon name="lock" small />{i18n.t('table.locked')}</span>
		{/if}
	</span>
	{#if picked}
		<span class="ring" aria-hidden="true"></span>
	{/if}
{/snippet}

<style>
	/* A square of the game's color, its scene clipped to its rounded corners. */
	.tile {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-tile);
		background: var(--tile-color);
		color: var(--ui-text);
		font: inherit;
		text-align: start;
		transition: transform 0.15s;
		/* No double-tap zoom, so a tap acts at once, and no square flash over the press. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.clip {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
	}

	button.tile {
		cursor: pointer;
	}

	button.tile:disabled {
		cursor: default;
	}

	/* While the room opens again, the host's tiles wait, faded. A locked one is greyed instead. */
	button.tile:disabled:not(.locked) {
		opacity: var(--ui-disabled);
	}

	button.tile:active:not(:disabled) {
		transform: scale(0.98);
	}

	/* The keyboard's and a gamepad's place, over the pick's ring while it has the focus: the pick
	   still shows by its mark. A click or a tap shows none: browsers don't count a gamepad, so the
	   page carries data-gamepad while one is in use, and Safari before 15.4, with no
	   :focus-visible, keeps it. */
	.tile:focus {
		z-index: 1;
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .tile:focus:not(:focus-visible) {
		outline: none;
	}

	/* With less motion, nothing grows or shrinks. */
	@media (prefers-reduced-motion: reduce) {
		.tile {
			transition: none;
		}

		button.tile:active:not(:disabled) {
			transform: none;
		}
	}

	/* The room's pick: the one look of what's picked, a ring as wide as the focus ring and as far out
	   of its edge, following its corners. */
	.ring {
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		position: absolute;
		inset: calc(-1 * var(--out));
		border: var(--ui-size-ring) solid var(--ui-selected);
		border-radius: calc(var(--ui-radius-tile) + var(--out));
		pointer-events: none;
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

	/* The soft light behind the scene's middle. */
	.glow {
		fill: var(--ui-text);
		opacity: 0.17;
	}

	/* A mode's scene at the banner's end, its words beside it. */
	.banner .art svg {
		margin-left: auto;
		width: 74%;
	}

	/* The name and the line over a dark fade at the tile's foot, in the ink words take on a bright
	   fill. */
	.words {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 30px var(--ui-space-3) var(--ui-space-3);
		background: linear-gradient(rgb(var(--ui-ink-rgb) / 0%), rgb(var(--ui-ink-rgb) / 90%) 46%);
	}

	.name {
		font: var(--ui-text-subheading);
		line-height: 1.15;
	}

	.line {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		line-height: 1.25;
	}

	.banner .words {
		top: 0;
		right: auto;
		width: 54%;
		justify-content: flex-end;
		padding: 40px var(--ui-space-4) var(--ui-space-3);
		background: linear-gradient(
			90deg,
			rgb(var(--ui-ink-rgb) / 92%) 35%,
			rgb(var(--ui-ink-rgb) / 0%)
		);
	}

	.banner .name {
		font: var(--ui-text-title);
	}

	/* "Picked" at its corner, on the picked look's own color, with its check. */
	.mark {
		position: absolute;
		top: var(--ui-space-2);
		left: var(--ui-space-2);
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		padding: 3px var(--ui-space-2) 3px 6px;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-selected);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		line-height: 1.2;
	}

	.mark :global(svg) {
		width: 14px;
		height: 14px;
	}

	/* A locked game: its scene greyed, its why in the primary's yellow, and "Locked" taped across
	   its corner. */
	.locked .art {
		filter: grayscale(0.9) brightness(0.55);
	}

	.locked .name {
		color: var(--ui-muted);
	}

	.locked .line {
		color: var(--ui-primary);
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
		gap: var(--ui-space-1);
		padding: var(--pad) calc(var(--line) + 2 * var(--pad));
		transform: translate(29.29%, -100%) rotate(45deg);
		transform-origin: 0 100%;
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-key);
		line-height: var(--line);
		letter-spacing: 1px;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.tape :global(svg) {
		width: 12px;
		height: 12px;
	}

	/* On a phone turned sideways, the tiles are shorter, and their words smaller. */
	@media (max-height: 500px) {
		.words {
			padding: 18px var(--ui-space-2) 7px;
		}

		.name {
			font-size: 13px;
		}

		.line {
			font-size: 12px;
		}

		.banner .words {
			padding: 30px 10px var(--ui-space-2);
		}

		.banner .name {
			font-size: 19px;
		}

		.mark {
			top: 6px;
			left: 6px;
			font-size: 12px;
		}

		/* A thinner tape, its letters smaller and closer, with no padlock: the shorter the tape, the
		   less far down the tile it reaches, and the name and the line, wrapped, take most of it. The
		   one word under the type scale's least, since the screen readers' "Locked" and the greyed
		   scene say it too. */
		.tape {
			--line: 11px;
			--pad: 3px;
			font-size: 8px;
			letter-spacing: 0.5px;
		}

		.tape :global(svg) {
			display: none;
		}
	}
</style>
