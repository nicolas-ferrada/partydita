<script lang="ts">
	// A game's button, as the production client's: the main action filled in pink, or in yellow, with
	// dark, heavy words, as the call that stops a round, as wide as its column; a lesser one, such as
	// the host's, as pink words, or as pink words in an outline, as one that opens another way to
	// play, in a lighter pink than the fills', which reads on the screen's panels; or one of two
	// equal actions that share a row. An icon may stand before its words. Ringed when the keyboard or
	// a gamepad reaches it, and dimmed while it can't be pressed: out of their reach, or within it
	// while it waits, so that the focus doesn't drop off a button that soon takes a press again.
	// Marked by its place where each round draws it anew, for the focus to come back.
	import type { Snippet } from 'svelte';
	import { fitScale } from './fit';
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';

	let {
		onclick,
		children,
		text = false,
		outlined = false,
		yellow = false,
		paired = false,
		icon,
		narrow = false,
		disabled = false,
		waiting = false,
		place,
		describedby,
	}: {
		onclick: () => void;
		children: Snippet;
		/** A lesser action: pink words rather than a pink fill. */
		text?: boolean;
		/** A lesser action that stands out a little more: pink words in an outline. */
		outlined?: boolean;
		/** The main action filled in yellow rather than pink, its words dark and heavy. */
		yellow?: boolean;
		/**
		 * One of two equal actions side by side, filled or outlined, as the production client's Hit
		 * and Stand: an equal share of the row it's in, whichever its look as tall as the filled one,
		 * its words heavy, on one line that shrinks to fit rather than wraps.
		 */
		paired?: boolean;
		/** Before its words. */
		icon?: IconShape;
		/** As wide as its words, as beside a field, rather than as wide as its column. */
		narrow?: boolean;
		/** Can't be pressed now: dimmed, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/**
		 * Can't be pressed yet, as the host's "Next" while an award's drumroll plays: dimmed, and
		 * unavailable to screen readers, but it keeps the focus and the keyboard's and a gamepad's
		 * reach, and a press does nothing.
		 */
		waiting?: boolean;
		/**
		 * Its place among a round's controls, which each round draws anew, as a hand's Hit and Stand:
		 * the focus that comes back to its place finds it by it (`placeFocus('data-place')`).
		 */
		place?: string;
		/** The id of a text that says more about it. */
		describedby?: string;
	} = $props();

	const filled = $derived(!text && !outlined);

	// A paired action's room inside it, and its words' own width, which are drawn smaller to fit it.
	// That width is a layout width, so the scale drawn on the words never feeds back into it.
	let room = $state(0);
	let natural = $state(0);
	const scale = $derived(fitScale(natural, room));
</script>

{#snippet content()}
	{#if icon}
		<Icon {icon} size={18} />
	{/if}
	{@render children()}
{/snippet}

<button
	type="button"
	class={{
		button: true,
		filled,
		yellow: filled && yellow,
		text,
		outlined: outlined && !text,
		iconed: icon !== undefined && !paired,
		narrow,
		paired,
		dimmed: disabled || waiting,
	}}
	aria-describedby={describedby}
	data-place={place}
	aria-disabled={waiting ? 'true' : undefined}
	{disabled}
	onclick={() => {
		if (!waiting) onclick();
	}}
>
	{#if paired}
		<span class="room" bind:clientWidth={room}>
			<span
				class="fit"
				bind:offsetWidth={natural}
				style:transform={scale < 1 ? `scale(${scale})` : undefined}
			>
				{@render content()}
			</span>
		</span>
	{:else}
		{@render content()}
	{/if}
</button>

<style>
	.button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		margin: 0;
		border: 0;
		color: inherit;
		font: inherit;
		text-align: center;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		/* The press itself answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	.filled {
		min-height: 52px;
		padding: 8px 24px;
		border-radius: 16px;
		background: var(--kit-pink);
		/* Dark words, as on the yellow: white ones come to 2.86:1 on the pink. */
		color: var(--kit-ink);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: normal;
	}

	.yellow {
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-size: 18px;
		font-weight: 900;
	}

	.text {
		min-height: 40px;
		padding: 8px 12px;
		border-radius: 20px;
		background: transparent;
		color: var(--kit-pink-words);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.1px;
	}

	/* Its outline is inside its size, as the production client draws it, so the padding is 1px less. */
	.outlined {
		min-height: 40px;
		padding: 7px 23px;
		border: 1px solid var(--kit-outline);
		border-radius: 20px;
		background: transparent;
		color: var(--kit-pink-words);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.1px;
	}

	/* An icon takes the room of the padding before it, as the production client's buttons do. */
	.iconed {
		gap: 8px;
	}

	.filled.iconed {
		padding-left: 16px;
	}

	.outlined.iconed {
		padding-left: 15px;
	}

	.text.iconed {
		padding-right: 16px;
	}

	/* One of two equal actions, as the production client draws Hit and Stand: an equal share of its
	   row, as tall as the main action whichever its look, 6px at its sides, its words heavy. */
	.paired {
		flex: 1 1 0;
		min-width: 0;
		min-height: 52px;
		padding: 0 6px;
		font-weight: 800;
	}

	/* Outlined, it's a pill as tall as the filled one, its outline inside its size. */
	.outlined.paired {
		padding: 0 5px;
		border-radius: 26px;
	}

	/* Its room, the whole of its inside, with the words in its middle. */
	.room {
		display: flex;
		flex: 1 1 0;
		justify-content: center;
		min-width: 0;
	}

	/* The words, after the icon where there is one, on one line, scaled from their middle to fit. */
	.fit {
		display: inline-flex;
		flex-shrink: 0;
		gap: 8px;
		align-items: center;
		white-space: nowrap;
	}

	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.button:not(.narrow) {
		display: flex;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.narrow {
		width: auto;
		min-width: 96px;
	}

	@media (hover: hover) {
		.filled:hover:not(.dimmed) {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}

		.yellow:hover:not(.dimmed) {
			background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 8%), rgb(var(--kit-ink-rgb) / 8%));
		}

		.text:hover:not(.dimmed),
		.outlined:hover:not(.dimmed) {
			background: rgb(var(--kit-pink-rgb) / 8%);
		}
	}

	.filled:active:not(.dimmed) {
		background-image: linear-gradient(rgb(255 255 255 / 10%), rgb(255 255 255 / 10%));
	}

	.yellow:active:not(.dimmed) {
		background-image: linear-gradient(rgb(var(--kit-ink-rgb) / 10%), rgb(var(--kit-ink-rgb) / 10%));
	}

	.text:active:not(.dimmed),
	.outlined:active:not(.dimmed) {
		background: rgb(var(--kit-pink-rgb) / 10%);
	}

	.filled.dimmed {
		background: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.text.dimmed,
	.outlined.dimmed {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.outlined.dimmed {
		border-color: rgb(var(--kit-on-surface-rgb) / 12%);
	}

	.button:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
