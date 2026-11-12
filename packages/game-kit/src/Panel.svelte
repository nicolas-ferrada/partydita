<script lang="ts">
	// A block in the design system's card, as wide as its column: the production client's panel,
	// ringed inside its edge where it's highlighted, in the theme's tip pink, as whose turn it is, or
	// in its primary yellow, as the call that stops a round.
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
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.tight {
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	/* The ring is drawn inside the block, so that nothing moves as one is highlighted. */
	.highlight {
		box-shadow: inset 0 0 0 2px var(--ui-tip);
	}

	.highlight.yellow {
		box-shadow: inset 0 0 0 2px var(--ui-primary);
	}
</style>
