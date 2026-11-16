<script lang="ts">
	// A piece of what's coming while it's on its way, in its shape (Wait.svelte): a soft block in the
	// theme's raised tone, or in the surface's where it stands for a card or a row of its own, which
	// breathes slowly, its opacity alone, which the graphics card draws, and holds still with less
	// motion. A line of words in a step of the type scale, as tall as that line, so that the words
	// that come take its place; a disc, as an avatar; or a block, round at one of the theme's radii.
	// Screen readers skip it: the wait's own words say what's on its way.
	import type { RADIUS, TYPE } from './theme';

	let {
		text,
		width = '100%',
		height,
		round = false,
		radius,
		surface = false,
	}: {
		/** A line of words in this step of the type scale. */
		text?: keyof typeof TYPE | undefined;
		/** As CSS writes a width: the line's, or the block's. */
		width?: string;
		/** As CSS writes a height: a block's. */
		height?: string | undefined;
		/** A disc, `width` across. */
		round?: boolean;
		/** A block's corners, as the piece it stands for rounds them. */
		radius?: keyof typeof RADIUS | undefined;
		/** In the surface's tone, as a card or a row of its own, rather than the raised one. */
		surface?: boolean;
	} = $props();

	/** A name in the theme's data as its custom property's: `buttonSmall` is `button-small`. */
	const kebab = (name: string): string =>
		name.replace(/[A-Z]/g, (upper) => `-${upper.toLowerCase()}`);
</script>

{#if text}
	<span class="line" style:font="var(--ui-text-{kebab(text)})" style:width aria-hidden="true">
		<span class="block bar"></span>
	</span>
{:else}
	<span
		class={{ block: true, round, surface }}
		style:width
		style:height={round ? width : height}
		style:border-radius={radius && `var(--ui-radius-${kebab(radius)})`}
		aria-hidden="true"
	></span>
{/if}

<style>
	/* Beside other pieces in a row, a block as wide as it can be takes what they leave. */
	.block {
		display: block;
		min-width: 0;
		max-width: 100%;
		background: var(--ui-raised);
		animation: breathe 1.6s ease-in-out infinite alternate;
	}

	.surface {
		background: var(--ui-surface);
	}

	.round {
		flex: none;
		border-radius: 50%;
	}

	/* As tall as a line of words in its step, from an empty letter of the line's own, and its bar
	   in the middle of it, about as tall as the letters. */
	.line {
		display: flex;
		align-items: center;
		max-width: 100%;
	}

	.line::before {
		content: '\200b';
		width: 0;
	}

	.bar {
		width: 100%;
		height: 0.75em;
		border-radius: 0.375em;
	}

	@keyframes breathe {
		to {
			opacity: 0.45;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.block {
			animation: none;
		}
	}
</style>
