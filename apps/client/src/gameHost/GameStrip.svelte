<script lang="ts" generics="Item">
	// The strip of games over a lobby at the table, for whoever may pick the game, laid out for the
	// strip and for its shape while the table's room comes, so that the two take the same places: a
	// row of small squares on a tray, each with its name's room under it, the room's pick larger,
	// which scrolls sideways where they don't all fit, as on a phone, the pick in the middle of what
	// shows; on a computer, in as many rows as it takes. What goes at its ends, as its arrows where it
	// scrolls, is given the strip once it's laid out, and comes with the strip's own chunk, never the
	// shape's.
	import type { Snippet } from 'svelte';

	let {
		items,
		picked,
		label,
		busy = false,
		tile,
		ends,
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
		/** What goes at the strip's ends, over it, given the strip as it's laid out. */
		ends?: Snippet<[strip: HTMLElement]> | undefined;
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

	// The strip as it's laid out, for what goes at its ends.
	let strip = $state<HTMLElement>();
	const laidOut = (node: HTMLElement): (() => void) => {
		strip = node;
		return () => (strip = undefined);
	};
</script>

<div class="tray">
	<ul class="strip" aria-label={label} aria-busy={busy} {@attach showPick(index)} {@attach laidOut}>
		{#each items as item, i (i)}
			{@const pick = picked(item)}
			<li class={{ picked: pick }}>{@render tile(item, pick)}</li>
		{/each}
	</ul>
	{#if ends && strip}
		{@render ends(strip)}
	{/if}
</div>

<style>
	/* A tray in the world's light glass, as the lobby's other controls, as wide as its squares or the
	   column, out past the column's sides by its padding, so that a computer's squares line up with
	   the lobby under it, and less over and under them, where the rings' room is. The squares' sizes and the
	   gap between them; the room round them for the pick's ring and the focus ring, which what
	   scrolls would cut; the room an arrow at either end takes (--arrow), which a square that
	   takes the focus scrolls clear of; and whether the arrows show at all (--arrows): only where a
	   mouse may need them (below), as a touch screen scrolls the strip at a swipe. */
	.tray {
		--tile: 52px;
		--pick: 62px;
		--gap: var(--ui-space-3);
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		--pad: var(--ui-space-2);
		--pad-block: var(--ui-space-1);
		--arrow: var(--ui-size-touch);
		--arrows: none;
		position: relative;
		box-sizing: border-box;
		width: fit-content;
		max-width: calc(100% + 2 * var(--pad));
		margin: 0 calc(-1 * var(--pad));
		padding: var(--pad-block) var(--pad);
		border-radius: var(--ui-radius-card);
		background: var(--ui-glass);
		box-shadow: inset 0 0 0 var(--ui-size-divider) var(--ui-glass-edge);
	}

	/* In the names' type, two lines of which each game keeps under its square. At either end, the room
	   it keeps (--arrow-room), which a square scrolled into sight stops clear of: on a touch screen,
	   with no arrows, the rings' and a hair more, so that the pick's ring at either end stays clear
	   of the tray's edge, and the next one peeks past its edge where it scrolls. The bar shows only
	   where a mouse may need it. */
	.strip {
		--name-gap: calc(var(--out) + var(--ui-space-1));
		--name-line: 1.2;
		--arrow-room: calc(var(--out) + var(--ui-space-1));
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--gap);
		margin: 0 calc(-1 * var(--out));
		padding: var(--out) var(--arrow-room);
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scroll-padding-inline: var(--arrow-room);
		scrollbar-width: thin;
		font: var(--ui-text-key);
		line-height: var(--name-line);
		list-style: none;
	}

	/* A game: its square (--side), in the middle of the pick's height, so that every name sits on one
	   line, and two lines for its name under it, clear of the pick's ring, whichever is picked. */
	li {
		--side: var(--tile);
		flex: none;
		width: var(--side);
		height: calc(var(--pick) + var(--name-gap) + 2em * var(--name-line));
	}

	li.picked {
		--side: var(--pick);
	}

	/* Where a mouse may need them, the arrows at its ends where it scrolls, and their room, so that
	   the square at either end sits clear of the arrow there. */
	@media (hover: hover) and (pointer: fine) {
		.tray {
			--arrows: flex;
		}

		.strip {
			--arrow-room: calc(var(--arrow) + var(--ui-space-1));
		}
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
	:global(html[data-layout='computer']) .tray {
		--tile: 60px;
		--pick: 76px;
	}

	:global(html[data-layout='computer']) .strip {
		flex-wrap: wrap;
		padding: var(--out);
		overflow: visible;
	}
</style>
