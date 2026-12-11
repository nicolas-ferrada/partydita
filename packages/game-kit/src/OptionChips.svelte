<script lang="ts">
	// A game's lobby's options as chips in line, two to a row where two fit and one where they don't,
	// as at a phone zoomed in: each chip its icon, its name and what the room holds (OptionChip.svelte),
	// and the choices of the one open across the row under it, one chip's at a time. The chip after
	// an open one fills the place beside it, so that the row keeps its shape.
	import { setContext, type Snippet } from 'svelte';
	import { OPEN_CHIP, type OpenChip } from './optionChips';

	let { children }: { children: Snippet } = $props();

	let open = $state<string | null>(null);
	setContext<OpenChip>(OPEN_CHIP, {
		get open() {
			return open;
		},
		set open(id) {
			open = id;
		},
	});
</script>

<div class="chips">{@render children()}</div>

<style>
	.chips {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
		grid-auto-flow: row dense;
		gap: var(--ui-space-2);
	}
</style>
