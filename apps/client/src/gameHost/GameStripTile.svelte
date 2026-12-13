<script lang="ts">
	// A game in the strip over its lobby, where whoever may pick the game changes it: a small rounded
	// square of its card's color with its scene whole, drawn as a key, and its name under it, as a
	// button that picks it, or in a public room's catalog, that opens what it offers instead. The
	// room's pick wears the one look of what's picked, a ring out of its edge, and a locked game is
	// greyed, with a padlock at its corner, and can't be pressed. The game
	// the table recommends to start with carries a star at its top corner, unless it's locked. Screen
	// readers hear its name, with "Recommended" for that one, "Picked" for the room's pick and why
	// for a locked one, and none of its scene.
	import { SCENE } from '@partydita/game-kit/card';
	// The chrome's icons have no star. game-kit's comes alone, never its other icons.
	import ShapeIcon from '@partydita/game-kit/Icon';
	import { PALETTE } from '@partydita/game-kit/palette';
	import { STAR } from '@partydita/game-kit/starIcon';
	import { Icon, type I18n } from '@partydita/ui';
	import type { ListedGame } from './registry';

	let {
		i18n,
		game,
		picked = false,
		locked,
		disabled = false,
		expanded,
		controls,
		onpick,
	}: {
		i18n: I18n;
		game: ListedGame;
		/** The room's pick. */
		picked?: boolean;
		/** Why it can't be picked; none for a game that can. */
		locked?: string | undefined;
		/** It can't be pressed now, as while the room opens again. */
		disabled?: boolean;
		/** Where a press opens what it offers, as in a catalog: whether it shows now. */
		expanded?: boolean | undefined;
		/** The id of what a press opens, where it opens something. */
		controls?: string | undefined;
		/** The press of whoever may pick the game, which picks it, or opens what it offers. */
		onpick: () => void;
	} = $props();

	const card = $derived(game.entry.card);
	// A locked game can't be picked, so it isn't one to start with.
	const recommended = $derived(game.entry.recommended === true && locked === undefined);
</script>

<button
	type="button"
	class={{ tile: true, picked, locked: locked !== undefined }}
	disabled={disabled || locked !== undefined}
	aria-expanded={expanded}
	aria-controls={controls}
	onclick={onpick}
	style:--tile-color={PALETTE[card.color]}
>
	<span class="slot">
		<span class="square">
			<span class="art" aria-hidden="true">
				<svg viewBox="0 0 {SCENE} {SCENE}" preserveAspectRatio="xMidYMid meet" focusable="false">
					<circle class="glow" cx={SCENE / 2} cy={SCENE / 2 + 2} r={SCENE / 2 - 10} />
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- the game's own card, shapes alone, never anything a player wrote -->
					{@html card.scene}
				</svg>
			</span>
			{#if recommended}
				<span class="star"><ShapeIcon icon={STAR} size={12} /></span>
			{/if}
			{#if locked !== undefined}
				<span class="lock"><Icon name="lock" small /></span>
			{/if}
			{#if picked}
				<span class="ring" aria-hidden="true"></span>
			{/if}
		</span>
	</span>
	<span class="name">{game.entry.name[i18n.locale]}</span>
	{#if recommended}
		<span class="words">{i18n.t('lobby.recommended')}</span>
	{/if}
	{#if picked}
		<span class="words">{i18n.t('table.picked')}</span>
	{/if}
	{#if locked !== undefined}
		<span class="words">{locked}</span>
	{/if}
</button>

<style>
	/* As big as the strip makes it: its square, and its name under it. */
	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-tile);
		background: transparent;
		color: var(--ui-text);
		font: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once, and no square flash over the press. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.tile:disabled {
		cursor: default;
	}

	/* While the room opens again, the tiles wait, faded. A locked one is greyed instead. */
	.tile:disabled:not(.locked) {
		opacity: var(--ui-disabled);
	}

	/* Pressed, its square goes down onto its key's foot. */
	.tile:active:not(:disabled) .square {
		transform: translateY(var(--ui-size-edge));
	}

	.tile:active:not(:disabled) .art::after {
		box-shadow: inset 0 calc(-1 * var(--ui-size-edge) / 2) 0 var(--ui-key);
	}

	/* The keyboard's and a gamepad's place, as on the choice's tiles (GameTile.svelte), over the
	   pick's ring while it has the focus. */
	.tile:focus {
		z-index: 1;
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .tile:focus:not(:focus-visible) {
		outline: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.square {
			transition: none;
		}

		.tile:active:not(:disabled) .square {
			transform: none;
		}
	}

	/* Its square (the strip's --side) in the middle of the pick's height (--pick), so that every
	   game's name sits on one line. Its scene is clipped to its rounded corners, and its color is
	   its scene's, so that a locked one's greys with it. */
	.slot {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: var(--pick, 100%);
	}

	.square {
		position: relative;
		display: block;
		flex: none;
		width: var(--side, 100%);
		height: var(--side, 100%);
		border-radius: var(--ui-radius-tile);
		transition: transform 0.15s;
	}

	/* Its name, at most two lines in the strip's type, under it, clear of the pick's ring
	   (--name-gap), and as wide as the square and half the gap beside it, so that two names next
	   to each other never run into one. */
	.name {
		display: -webkit-box;
		box-sizing: border-box;
		width: calc(100% + var(--gap, 0px) / 2);
		margin: var(--name-gap, 0px) calc(var(--gap, 0px) / -4) 0;
		overflow: hidden;
		overflow-wrap: break-word;
		text-align: center;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.art {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background: var(--tile-color);
	}

	/* A key: its foot shaded over its scene, as a key's hint is, so that it reads as something to
	   press. */
	.art::after {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: inset 0 calc(-2 * var(--ui-size-edge)) 0 var(--ui-key);
		content: '';
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* The soft light behind the scene's middle, as on the choice's tiles. */
	.glow {
		fill: var(--ui-text);
		opacity: 0.17;
	}

	/* For screen readers only. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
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

	/* A locked game: its scene greyed, and a padlock on the primary's yellow at its corner. */
	.locked .art {
		filter: grayscale(0.9) brightness(0.55);
	}

	.lock {
		position: absolute;
		right: 3px;
		bottom: 3px;
		display: flex;
		padding: 2px;
		border-radius: 50%;
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.lock :global(svg) {
		width: 12px;
		height: 12px;
	}

	/* The recommended game: a star on the primary's yellow at its top corner, as the padlock at its
	   foot, since no word fits a square this small. */
	.star {
		position: absolute;
		top: 3px;
		right: 3px;
		display: flex;
		padding: 2px;
		border-radius: 50%;
		background: var(--ui-primary);
		color: var(--ui-ink);
	}
</style>
