<script lang="ts">
	// A tip's bubble, as a first-time tip: its words in ink on the tip's pink, pointing down at what
	// it's about, which sits right under it, and a round close button at its end where it closes.
	// Whoever shows it says when, and what it's about takes its words as its description, by its id.
	import Icon from './Icon.svelte';

	let {
		id,
		text,
		close,
		onClose,
	}: {
		/** Its words' id, for what it's about to name them as its description. */
		id?: string | undefined;
		text: string;
	} & (
		| {
				/** "Close the tip", in the language on screen: its close button's name. */
				close: string;
				/** Hides it: its close button. */
				onClose: () => void;
		  }
		| { close?: undefined; onClose?: undefined }
	) = $props();
</script>

<div class={{ tip: true, closes: onClose !== undefined }}>
	<p {id}>{text}</p>
	{#if onClose}
		<button type="button" class="close" aria-label={close} onclick={onClose}>
			<Icon name="close" small />
		</button>
	{/if}
</div>

<style>
	/* One short line, its arrow hanging under it, in the room its margin keeps, so that whatever sits
	   under it takes none of it. */
	.tip {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		max-width: 16em;
		margin: 0 0 var(--ui-size-tip-arrow);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-tip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		line-height: 1.35;
		text-align: center;
		box-shadow: var(--ui-lift-1);
	}

	/* The close button at its end, a step in from its edge. */
	.closes {
		padding: var(--ui-space-1) var(--ui-space-1) var(--ui-space-1) var(--ui-space-4);
	}

	p {
		margin: 0;
	}

	.tip::after {
		content: '';
		position: absolute;
		top: 100%;
		left: 50%;
		margin-left: calc(-1 * var(--ui-size-tip-arrow));
		border: var(--ui-size-tip-arrow) solid transparent;
		border-bottom: none;
		border-top-color: var(--ui-tip);
	}

	/* A small disc in the ink's tint, its X in ink, so that the bubble stays one short line. It takes
	   presses even where what holds the bubble lets them through to what's under it. */
	.close {
		position: relative;
		box-sizing: border-box;
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-chip);
		height: var(--ui-size-chip);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: rgb(var(--ui-ink-rgb) / 12%);
		color: var(--ui-ink);
		cursor: pointer;
		pointer-events: auto;
		/* No double-tap zoom, so a tap closes it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* A finger's target around the disc, past the bubble's edge. */
	.close::before {
		content: '';
		position: absolute;
		inset: calc((var(--ui-size-chip) - var(--ui-size-touch)) / 2);
	}

	@media (hover: hover) {
		.close:hover {
			background: rgb(var(--ui-ink-rgb) / 20%);
		}
	}

	.close:active {
		transform: scale(0.94);
	}

	/* In ink, which shows on the tip's pink where the ring's yellow wouldn't. */
	.close:focus {
		outline: var(--ui-size-ring) solid var(--ui-ink);
		outline-offset: 0;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .close:focus:not(:focus-visible) {
		outline: none;
	}
</style>
