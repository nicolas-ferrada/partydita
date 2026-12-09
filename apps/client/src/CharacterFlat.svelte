<script module lang="ts">
	import { FIGURE_FRAME } from '@partydita/game-kit/CharacterFigure';

	/** How tall the drawing stands, in the avatar's own units. */
	export const FLAT_HEIGHT = FIGURE_FRAME.height / FIGURE_FRAME.perUnit;
</script>

<script lang="ts">
	// A character drawn flat, from the front, where the 3D one can't be: game-kit's drawing, the one
	// the games draw too, in a picture of its own frame. It's only a picture: whoever shows it names it.
	import CharacterFigure from '@partydita/game-kit/CharacterFigure';
	import type { Character } from '@partydita/protocol';

	let { character }: { character: Character } = $props();
</script>

<!-- In the avatar's own proportions, standing on the bottom edge, 120 units to each of its own. -->
<svg viewBox="0 0 {FIGURE_FRAME.width} {FIGURE_FRAME.height}" aria-hidden="true">
	<CharacterFigure {character} />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
</style>
