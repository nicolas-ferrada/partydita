<script lang="ts">
	// A rounded, translucent block, as wide as its column: the production client's panel, ringed in
	// pink where it's highlighted, as whose turn it is or whom the player points at, or in yellow, as
	// the call that stops a round.
	import type { Snippet } from 'svelte';

	let {
		highlight = false,
		yellow = false,
		tight = false,
		children,
	}: {
		highlight?: boolean;
		/** Its highlight in yellow rather than pink. */
		yellow?: boolean;
		/** Less room inside, as a row of a list. */
		tight?: boolean;
		children: Snippet;
	} = $props();
</script>

<div class={{ panel: true, highlight, yellow, tight }}>
	{@render children()}
</div>

<style>
	.panel {
		box-sizing: border-box;
		width: 100%;
		padding: 14px;
		border-radius: 16px;
		background: rgb(255 255 255 / 8%);
	}

	.tight {
		padding: 10px 12px;
	}

	/* The ring is drawn inside the block, so that nothing moves as one is highlighted. */
	.highlight {
		background: rgb(var(--kit-pink-rgb) / 22%);
		box-shadow: inset 0 0 0 2px var(--kit-pink);
	}

	.highlight.yellow {
		background: rgb(var(--kit-yellow-rgb) / 22%);
		box-shadow: inset 0 0 0 2px var(--kit-yellow);
	}
</style>
