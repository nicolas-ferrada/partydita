<script lang="ts" generics="Item">
	// The host's strip of games over a lobby at the table, laid out for the strip and for its shape
	// while the table's room comes, so that the two take the same places: a row of small squares on a
	// tray, the room's pick larger, which scrolls sideways where they don't all fit, as on a phone,
	// the pick in the middle of what shows; on a computer, in as many rows as it takes. Where it
	// scrolls, an arrow at each end with more that way moves it by a page (stripPages.ts). The arrows
	// are a pointer's: Tab and the d-pad go along the squares themselves, each scrolled into sight,
	// clear of the arrows, as it takes the focus.
	import { Icon } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { moreOf, pageTo, type Way } from './stripPages';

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

	/** Whether the player asks for less motion, where the browser says. */
	const still = (strip: HTMLElement): boolean =>
		strip.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ===
		true;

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
				const glide = seen.has(strip) && !still(strip);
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

	// Which ends have more to show, as the strip scrolls and as it's laid out again, and the strip,
	// which the arrows page. Only written as it's watched, never read there, so that its changes
	// don't set the watch up again.
	let before = $state(false);
	let after = $state(false);
	let strip: HTMLElement | undefined;
	const watchEnds = (node: HTMLElement): (() => void) => {
		strip = node;
		const read = (): void => {
			const now = moreOf({
				left: node.scrollLeft,
				width: node.scrollWidth,
				client: node.clientWidth,
			});
			before = now.before;
			after = now.after;
		};
		read();
		node.addEventListener('scroll', read, { passive: true });
		const sized = new ResizeObserver(read);
		sized.observe(node);
		return () => {
			node.removeEventListener('scroll', read);
			sized.disconnect();
			strip = undefined;
		};
	};

	// A page toward `way`, the squares as the strip lays them out, clear of the arrows: as far in from
	// each end as a square that takes the focus stops (its scroll padding, the arrows' room).
	const page = (way: Way): void => {
		if (strip === undefined) return;
		const squares = [...strip.children]
			.filter((square) => square instanceof HTMLElement)
			.map((square) => ({ start: square.offsetLeft, end: square.offsetLeft + square.offsetWidth }));
		const inset = Number.parseFloat(getComputedStyle(strip).scrollPaddingInlineStart) || 0;
		const left = pageTo(
			way,
			{ left: strip.scrollLeft, width: strip.scrollWidth, client: strip.clientWidth },
			squares,
			inset,
		);
		strip.scrollTo({ left, behavior: still(strip) ? 'auto' : 'smooth' });
	};
</script>

<div class="tray">
	<ul
		class="strip"
		aria-label={label}
		aria-busy={busy}
		{@attach showPick(index)}
		{@attach watchEnds}
	>
		{#each items as item, i (i)}
			{@const pick = picked(item)}
			<li class={{ picked: pick }}>{@render tile(item, pick)}</li>
		{/each}
	</ul>
	{#each ['before', 'after'] as const as way (way)}
		<!-- A pointer's, out of the Tab order and hidden from screen readers: the squares take the
		     focus and scroll into sight themselves. -->
		<button
			type="button"
			class={{ arrow: true, [way]: true, shown: way === 'before' ? before : after }}
			tabindex="-1"
			aria-hidden="true"
			onclick={() => page(way)}
		>
			<span class="disc"><Icon name={way === 'before' ? 'back' : 'chevron'} small /></span>
		</button>
	{/each}
</div>

<style>
	/* A tray in the world's light glass, as the lobby's other controls, as wide as its squares or the
	   column, out past the column's sides by its padding, so that the squares line up with the lobby
	   under it, and less over and under them, where the rings' room is. The squares' sizes and the gap between them; the room round them for the pick's ring
	   and the focus ring, which what scrolls would cut; and the arrows' room at each end, which a
	   square that takes the focus scrolls clear of. */
	.tray {
		--tile: 52px;
		--pick: 62px;
		--gap: var(--ui-space-3);
		--out: calc(var(--ui-size-ring-offset) + var(--ui-size-ring));
		--pad: var(--ui-space-2);
		--pad-block: var(--ui-space-1);
		--arrow: var(--ui-size-touch);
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

	/* In the names' type, two lines of which each game keeps under its square. The bar shows only
	   where a mouse may need it. */
	.strip {
		--name-gap: calc(var(--out) + var(--ui-space-1));
		--name-line: 1.2;
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: var(--gap);
		margin: 0 calc(-1 * var(--out));
		padding: var(--out);
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scroll-padding-inline: calc(var(--arrow) + var(--ui-space-1));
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

	/* A touch screen scrolls it at a swipe, with no bar. */
	@media (hover: none) {
		.strip {
			scrollbar-width: none;
		}

		.strip::-webkit-scrollbar {
			display: none;
		}
	}

	/* A small round button at each end, in the middle of the squares' height, a chip's height, in a
	   finger's target, over the squares that go on past it, which only shows where there's more that
	   way. */
	.arrow {
		position: absolute;
		top: calc(var(--pad-block) + var(--out) + (var(--pick) - var(--arrow)) / 2);
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: var(--arrow);
		height: var(--arrow);
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ui-text);
		cursor: pointer;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.15s,
			visibility 0.15s;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.arrow.shown {
		opacity: 1;
		visibility: visible;
	}

	.disc {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--ui-size-chip);
		height: var(--ui-size-chip);
		border-radius: 50%;
		background: var(--ui-raised);
		box-shadow: var(--ui-lift-1);
	}

	.arrow:active .disc {
		background: var(--ui-surface);
	}

	/* At the strip's ends, which go past the tray's padding by the rings' room. */
	.before {
		left: calc(var(--pad) - var(--out));
	}

	.after {
		right: calc(var(--pad) - var(--out));
	}

	@media (prefers-reduced-motion: reduce) {
		.arrow {
			transition: none;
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
		overflow: visible;
	}
</style>
