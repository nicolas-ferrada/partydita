<script lang="ts">
	// A guest's character standing, with its shadow under it, as wide as its place: it breathes, and
	// hops once in a while as people in a crowd do, or jumps for joy, or holds still where there are
	// many to draw or less motion is asked for. Only a picture: whoever shows it names it.
	import CharacterFigure, {
		FIGURE_FRAME,
		type Expression,
	} from '@partydita/game-kit/CharacterFigure';
	import type { Character } from '@partydita/protocol';

	let {
		character,
		expression = 'happy',
		motion = 'none',
		beat = 0,
	}: {
		character: Character;
		expression?: Expression;
		/** How it moves: idle, in joy, or not at all. */
		motion?: 'idle' | 'joy' | 'none';
		/** Its turn, so that no two beside each other move at once. */
		beat?: number;
	} = $props();
</script>

<span class="figure" aria-hidden="true" style:--beat="{(-beat * 1.37) % 7}s">
	<svg class="shadow" viewBox="0 0 120 20"><ellipse cx="60" cy="10" rx="44" ry="9" /></svg>
	<svg class={['body', motion]} viewBox="0 0 {FIGURE_FRAME.width} {FIGURE_FRAME.height}">
		<CharacterFigure {character} {expression} />
	</svg>
</span>

<style>
	.figure {
		position: relative;
		display: block;
		width: 100%;
	}

	svg {
		display: block;
		width: 100%;
		overflow: visible;
	}

	.shadow {
		position: absolute;
		bottom: -4%;
		left: 0;
		fill: rgb(var(--ui-prop-ink-rgb) / 45%);
	}

	.body {
		position: relative;
		transform-origin: 50% 96%;
	}

	.idle {
		animation: idle 7s linear infinite;
		animation-delay: var(--beat);
	}

	.joy {
		animation: joy 0.9s infinite;
		animation-delay: var(--beat);
	}

	/* It breathes, and then a hop: down, up, and back on its feet. */
	@keyframes idle {
		0%,
		24%,
		48%,
		72%,
		100% {
			transform: none;
			animation-timing-function: ease-in-out;
		}
		12%,
		36%,
		60% {
			transform: scale(1.025, 0.965);
			animation-timing-function: ease-in-out;
		}
		76% {
			transform: scale(1.08, 0.9);
			animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
		}
		81% {
			transform: translateY(-15%) scale(0.97, 1.04);
			animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.4);
		}
		86% {
			transform: scale(1.08, 0.9);
			animation-timing-function: ease-out;
		}
		91% {
			transform: none;
		}
	}

	@keyframes joy {
		0%,
		100% {
			transform: scale(1.07, 0.91);
			animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1);
		}
		45% {
			transform: translateY(-14%) scale(0.97, 1.05);
			animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.4);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.body {
			animation: none;
		}
	}
</style>
