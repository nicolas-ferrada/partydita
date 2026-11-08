<script lang="ts">
	// A button for what a screen offers: a finger-sized pill, filled for the main choice, outlined
	// for a lesser one and red for one that can't be undone, ringed when the keyboard or a gamepad
	// reaches it, and dimmed while it can't be pressed.
	import type { Snippet } from 'svelte';

	let {
		onclick,
		children,
		quiet = false,
		big = false,
		danger = false,
		disabled = false,
		describedby,
		expanded,
		controls,
	}: {
		onclick: () => void;
		children: Snippet;
		/** A lesser choice beside the main one: outlined in the text's color rather than filled. */
		quiet?: boolean;
		/** One of the few choices a screen is made of: taller, in larger text, and as wide as its place. */
		big?: boolean;
		/** A choice that can't be undone, such as deleting an account: filled in red. */
		danger?: boolean;
		/**
		 * Can't be pressed now, as while the room opens again: dimmed, and out of the keyboard's and a
		 * gamepad's reach.
		 */
		disabled?: boolean;
		/** The id of a text that says more about the choice, such as what pressing it confirms. */
		describedby?: string;
		/** For a button that shows and hides something: whether it shows now. */
		expanded?: boolean;
		/** The id of what it shows and hides. */
		controls?: string;
	} = $props();
</script>

<button
	type="button"
	class={{ quiet, big, danger }}
	aria-describedby={describedby}
	aria-expanded={expanded}
	aria-controls={controls}
	{disabled}
	{onclick}
>
	{@render children()}
</button>

<style>
	button {
		/* A finger-sized target. */
		min-height: 44px;
		padding: 0 20px;
		border: 2px solid #5b3cc4;
		border-radius: 999px;
		background: #5b3cc4;
		color: #fff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		/* The press itself answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	button.quiet {
		border-color: currentColor;
		background: transparent;
		color: inherit;
	}

	button.danger {
		border-color: #b3261e;
		background: #b3261e;
	}

	button.big {
		width: 100%;
		min-height: 64px;
		padding: 8px 16px;
		font-size: 1.25rem;
	}

	@media (hover: hover) {
		button:hover:not(:disabled) {
			background: #6a4bd6;
		}

		button.quiet:hover:not(:disabled) {
			background: rgb(127 127 127 / 20%);
		}

		button.danger:hover:not(:disabled) {
			background: #c93a30;
		}
	}

	button:active:not(:disabled) {
		transform: scale(0.97);
	}

	button:disabled {
		cursor: default;
		opacity: 0.5;
	}

	button:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do. Browsers don't count a
	   gamepad, so the page carries data-gamepad while one is in use. Safari before 15.4 has no
	   :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
