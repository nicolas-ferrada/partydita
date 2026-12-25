<script lang="ts">
	// What a phase asks for once everything on it is read, as "Ready" or the host's "Next", in the
	// frame's foot (Frame.svelte), so that on a phone it's in sight however long what scrolls over it
	// is; on a computer, right under the phase, as wide as a game's piece.
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="bar">
	<div class="piece">{@render children()}</div>
</div>

<style>
	.bar {
		padding: var(--ui-space-2) var(--ui-space-4) var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .bar {
		padding: var(--ui-space-2) var(--ui-space-7) var(--ui-space-6);
	}

	.piece {
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}
</style>
