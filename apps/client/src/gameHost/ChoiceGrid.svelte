<script lang="ts" generics="Item">
	// The game choice's tiles laid out, for the choice and for its shape while the room comes, so that
	// the two take the same places: square, two to a row on a phone held upright, four on a computer
	// and as many as fit on a phone turned sideways, a mode's banner across the row.
	import type { Snippet } from 'svelte';

	let {
		items,
		banner,
		tile,
	}: {
		/** What the tiles draw, in their order. */
		items: readonly Item[];
		/** Whether an item is a mode's banner, across the row. */
		banner: (item: Item) => boolean;
		tile: Snippet<[item: Item]>;
	} = $props();
</script>

<ul class="grid">
	{#each items as item, i (i)}
		<li class={{ banner: banner(item) }}>{@render tile(item)}</li>
	{/each}
</ul>

<style>
	/* Square, two to a row, and a mode's banner across the row, 2.5 times as wide as tall. Between
	   them, room for the focus ring out of their edges. */
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-3);
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		min-width: 0;
		aspect-ratio: 1 / 1;
	}

	li.banner {
		grid-column: 1 / -1;
		aspect-ratio: 2.5 / 1;
	}

	/* On a computer, or a tablet: four to a row, under a banner 150 px tall. */
	@media (min-width: 600px) {
		.grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: var(--ui-space-4);
		}

		li.banner {
			height: 150px;
			aspect-ratio: auto;
		}
	}

	/* On a phone turned sideways, under the plaza's strip: as many to a row as fit at 120 px or
	   more, six of them at 844 px, shorter than wide, so that every game fits with little
	   scrolling; a mode's banner two tiles wide. */
	@media (max-height: 500px) {
		.grid {
			grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
			grid-auto-rows: 104px;
		}

		li,
		li.banner {
			height: auto;
			aspect-ratio: auto;
		}

		li.banner {
			grid-column: span 2;
		}
	}
</style>
