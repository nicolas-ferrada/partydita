<script lang="ts" generics="Item">
	// The host's strip of games over a lobby at the table, laid out for the strip and for its shape
	// while the table's room comes, so that the two take the same places: a row of small squares, the
	// room's pick larger, which scrolls sideways where they don't all fit, as on a phone, the pick in
	// the middle of what shows; on a computer, in as many rows as it takes.
	import type { Snippet } from 'svelte';

	let {
		items,
		picked,
		label,
		busy = false,
		tile,
	}: {
		/** What the squares draw, in their order. */
		items: readonly Item[];
		/** Whether an item is the room's pick, larger. */
		picked: (item: Item) => boolean;
		/** What the strip is, for screen readers, where they read it. */
		label?: string | undefined;
		/** An ask to the room from it is on its way. */
		busy?: boolean;
		tile: Snippet<[item: Item, picked: boolean]>;
	} = $props();

	const index = $derived(items.findIndex((item) => picked(item)));

	// The strips the pick was brought into sight in already, which it then slides to.
	const seen = new WeakSet<HTMLElement>();
	// The square at `at`, the pick's, in the middle of what the strip shows, where it scrolls
	// sideways: at once as the strip comes, and smoothly as the room holds another pick, but with
	// less motion asked for. Only the strip scrolls, never what's around it, as an element's
	// scrollIntoView would. A strip that comes hidden, as under the table's shape, has no width to
	// scroll in until it shows: the pick is brought into sight then, at once.
	const showPick =
		(at: number) =>
		(strip: HTMLElement): (() => void) | undefined => {
			const square = strip.children[at];
			if (!(square instanceof HTMLElement)) return;
			const center = (): void => {
				const window = strip.ownerDocument.defaultView;
				const glide =
					seen.has(strip) && !window?.matchMedia('(prefers-reduced-motion: reduce)').matches;
				seen.add(strip);
				strip.scrollTo({
					left: square.offsetLeft - (strip.clientWidth - square.offsetWidth) / 2,
					behavior: glide ? 'smooth' : 'auto',
				});
			};
			if (strip.clientWidth > 0) {
				center();
				return;
			}
			const sized = new ResizeObserver(() => {
				if (strip.clientWidth === 0) return;
				sized.disconnect();
				center();
			});
			sized.observe(strip);
			return () => sized.disconnect();
		};
</script>

<ul class="strip" aria-label={label} aria-busy={busy} {@attach showPick(index)}>
	{#each items as item, i (i)}
		{@const pick = picked(item)}
		<li class={{ picked: pick }}>{@render tile(item, pick)}</li>
	{/each}
</ul>

<style>
	/* Room round the squares for the pick's ring and the focus ring, which what scrolls would cut,
	   and that room out past the column's sides, so that the squares line up with the lobby under
	   them. The bar shows only where a mouse may need it. */
	.strip {
		--tile: 52px;
		--pick: 62px;
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0 calc(-1 * var(--out));
		padding: var(--out);
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scrollbar-width: thin;
		list-style: none;
	}

	li {
		flex: none;
		width: var(--tile);
		height: var(--tile);
	}

	li.picked {
		width: var(--pick);
		height: var(--pick);
	}

	/* A touch screen scrolls it at a swipe, with no bar. */
	@media (hover: none) {
		.strip {
			scrollbar-width: none;
		}

		.strip::-webkit-scrollbar {
			display: none;
		}
	}

	/* On a computer, larger, and in as many rows as it takes, so that a mouse reaches every game
	   without scrolling sideways: all of them in one row at 1280 px wide. */
	:global(html[data-layout='computer']) .strip {
		--tile: 60px;
		--pick: 76px;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
		overflow: visible;
	}
</style>
