<script lang="ts">
	// A game's picture in its lobby: its card's scene whole, never cropped, on its card's color, a
	// rounded square as its tile is, with the soft light behind its middle that the tile has too. It
	// says nothing of its own: the lobby's heading names the game, so screen readers skip it.
	import { SCENE } from '@partydita/game-kit/card';
	import { PALETTE } from '@partydita/game-kit/palette';
	import type { ListedGame } from './registry';

	let { game }: { game: ListedGame } = $props();

	const card = $derived(game.entry.card);
</script>

<span class="art" aria-hidden="true" style:--art-color={PALETTE[card.color]}>
	<svg viewBox="0 0 {SCENE} {SCENE}" preserveAspectRatio="xMidYMid meet" focusable="false">
		<circle class="glow" cx={SCENE / 2} cy={SCENE / 2 + 2} r={SCENE / 2 - 10} />
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- the game's own card, shapes alone, never anything a player wrote -->
		{@html card.scene}
	</svg>
</span>

<style>
	/* As big as the place the lobby gives it, square, lifted a little off the world. */
	.art {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: var(--ui-radius-tile);
		background: var(--art-color);
		box-shadow: var(--ui-lift-2);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.glow {
		fill: var(--ui-text);
		opacity: 0.17;
	}
</style>
