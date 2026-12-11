<script lang="ts">
	// A game's lobby's options as chips in line, two to a row where two fit and one where they don't,
	// as at a phone zoomed in: each chip its icon, its name and what the room holds (OptionChip.svelte),
	// and the choices of the one open across the row under it, one chip's at a time. The chip after
	// an open one fills the place beside it, so that the row keeps its shape. Under them, where the
	// game has more, its other settings, folded (Fold.svelte). On a phone, all of it in one row
	// instead: the chips, which scroll sideways where they don't all fit, until one opens, and at the
	// row's end, the fold's head, what it opens going under the row. Where its chips take no press,
	// as for everyone but whoever may change them, the row takes the focus itself while it scrolls,
	// for the keyboard and a controller to scroll it.
	import { reachWhileScrolling } from '@partydita/ui';
	import { setContext, type Snippet } from 'svelte';
	import Fold from './Fold.svelte';
	import { OPEN_CHIP, type OpenChip } from './optionChips';

	let {
		children,
		more,
	}: {
		children: Snippet;
		/** The game's other settings, folded under its title, for whoever may change them. */
		more?: { readonly title: string; readonly settings: Snippet } | undefined;
	} = $props();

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

<div class={['row', { open: open !== null }]}>
	<div class="chips" {@attach reachWhileScrolling}>{@render children()}</div>
	{#if more}
		<Fold title={more.title} inline>{@render more.settings()}</Fold>
	{/if}
</div>

<style>
	.row {
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.chips {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
		grid-auto-flow: row dense;
		gap: var(--ui-space-2);
	}

	/* On a phone, the fold's head beside the chips, level with them, and while one is open, under
	   them, which then lay out as anywhere else, for its choices to go across under it. */
	:global(html:not([data-layout='computer'])) .row {
		flex-flow: row wrap;
		align-items: flex-start;
	}

	:global(html:not([data-layout='computer'])) .chips {
		flex: 1 1 100%;
		min-width: 0;
	}

	/* Until then, each chip as wide as it says, but never wider than the row shows, its words cut
	   short there, so that each one scrolls whole into sight, in one row, which scrolls sideways
	   where they don't all fit, the next cut short at its edge. The focus ring's room round them,
	   which what scrolls would cut: out past the row's sides and top, and under the chips, inside
	   the row, so that nothing of it reaches under what follows. The bar shows only where a mouse
	   may need it. */
	:global(html:not([data-layout='computer'])) .row:not(.open) > .chips {
		flex-basis: 0;
		grid-template-columns: none;
		grid-auto-columns: fit-content(100%);
		grid-auto-flow: column;
		margin: calc(-1 * var(--out)) calc(-1 * var(--out)) 0;
		padding: var(--out);
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: thin;
	}

	/* A touch screen swipes it, with no bar. */
	@media (hover: none) {
		:global(html:not([data-layout='computer'])) .row:not(.open) > .chips {
			scrollbar-width: none;
		}

		:global(html:not([data-layout='computer'])) .row:not(.open) > .chips::-webkit-scrollbar {
			display: none;
		}
	}
</style>
