<script lang="ts">
	// The arrows at the ends of the host's strip, over it, where it scrolls sideways: a small round
	// button at each end with more that way, which moves the strip by a page (stripPages.ts),
	// smoothly, or at once with less motion asked for. They come and go over the squares, taking no
	// room. They're a pointer's, for a tap or a click: out of the Tab order and hidden from screen
	// readers, since Tab and the d-pad go along the squares themselves, each scrolled into sight
	// clear of the arrows as it takes the focus (the strip's scroll padding, which a page reads as
	// the arrows' room too).
	import { Icon } from '@partydita/ui';
	import { moreOf, pageTo, type Way } from './stripPages';

	let { strip }: { strip: HTMLElement } = $props();

	const WAYS: readonly Way[] = ['before', 'after'];

	// Which ends have more to show, as the strip scrolls and as it's laid out again: only written as
	// it's watched, never read there, so that its changes don't set the watch up again.
	let before = $state(false);
	let after = $state(false);
	$effect(() => {
		const node = strip;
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
		};
	});

	// A page toward `way`, the squares as the strip lays them out, as far in from each end as a square
	// that takes the focus stops.
	const page = (way: Way): void => {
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
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		strip.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
	};
</script>

{#each WAYS as way (way)}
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

<style>
	/* A chip's size in a finger's target (the strip's --arrow), in the middle of the squares' height
	   (the strip's --pad-block, --out and --pick), at the strip's ends, which go past the tray's
	   padding (--pad) by the rings' room, over the squares that go on past it. */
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

	.shown {
		opacity: 1;
		visibility: visible;
	}

	.before {
		left: calc(var(--pad) - var(--out));
	}

	.after {
		right: calc(var(--pad) - var(--out));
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

	@media (prefers-reduced-motion: reduce) {
		.arrow {
			transition: none;
		}
	}
</style>
