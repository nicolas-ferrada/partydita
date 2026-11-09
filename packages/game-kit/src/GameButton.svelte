<script lang="ts">
	// A game's button, as the production client's: the main action filled in pink, as wide as its
	// column, and a lesser one, such as the host's, as pink words. Ringed when the keyboard or a
	// gamepad reaches it, and dimmed while it can't be pressed.
	import type { Snippet } from 'svelte';

	let {
		onclick,
		children,
		text = false,
		narrow = false,
		disabled = false,
		describedby,
	}: {
		onclick: () => void;
		children: Snippet;
		/** A lesser action: pink words rather than a pink fill. */
		text?: boolean;
		/** As wide as its words, as beside a field, rather than as wide as its column. */
		narrow?: boolean;
		/** Can't be pressed now: dimmed, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/** The id of a text that says more about it. */
		describedby?: string;
	} = $props();
</script>

<button
	type="button"
	class={{ button: true, filled: !text, text, narrow }}
	aria-describedby={describedby}
	{disabled}
	{onclick}
>
	{@render children()}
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
		color: #fff;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: normal;
	}

	.text {
		min-height: 40px;
		padding: 8px 12px;
		border-radius: 20px;
		background: transparent;
		color: var(--kit-pink);
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.1px;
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
		.filled:hover:not(:disabled) {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}

		.text:hover:not(:disabled) {
			background: rgb(var(--kit-pink-rgb) / 8%);
		}
	}

	.filled:active:not(:disabled) {
		background-image: linear-gradient(rgb(255 255 255 / 10%), rgb(255 255 255 / 10%));
	}

	.text:active:not(:disabled) {
		background: rgb(var(--kit-pink-rgb) / 10%);
	}

	.filled:disabled {
		background: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.text:disabled {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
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
