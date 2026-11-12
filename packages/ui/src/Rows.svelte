<script lang="ts">
	// A group of rows (Row.svelte), as a screen's settings or a list of what it holds: one piece on
	// the surface tone, the rows under each other with a thin line between them.
	import type { Snippet } from 'svelte';

	let {
		label,
		children,
	}: {
		/** What the rows are, for screen readers, where no heading over them says it. */
		label?: string;
		children: Snippet;
	} = $props();
</script>

<div class="rows" role={label === undefined ? undefined : 'group'} aria-label={label}>
	{@render children()}
</div>

<style>
	.rows {
		display: flex;
		flex-direction: column;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		color: var(--ui-text);
	}
</style>
