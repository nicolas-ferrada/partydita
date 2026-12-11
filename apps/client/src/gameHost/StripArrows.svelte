<script lang="ts">
	// The arrows at the ends of the host's strip, over it, where it scrolls sideways: a small round
	// button at each end with more that way, which moves the strip by a page (stripPages.ts),
	// smoothly, or at once with less motion asked for. They come and go over the squares, taking no
	// room, and show only where the strip says (its --arrows): where a mouse may need them, as a
	// touch screen swipes the strip. They're a pointer's, for a click: out of the Tab order and hidden
	// from screen readers, since Tab and the d-pad go along the squares themselves, each scrolled into
	// sight clear of the arrows as it takes the focus (the strip's scroll padding, which a page reads
	// as the arrows' room too). Browsers scroll by that padding only a square out of sight, and leave
	// one in sight under an arrow there, so the strip brings that one clear itself, at once, as the
	// keyboard or a controller moves the focus to it; never for a tap or a click, which would move the
	// square from under the finger before its press lands.
	import { Icon } from '@partydita/ui';
	import {
		clearOfArrows,
		moreOf,
		pageTo,
		type Span,
		type StripScroll,
		type Way,
	} from './stripPages';

	let { strip }: { strip: HTMLElement } = $props();

	const WAYS: readonly Way[] = ['before', 'after'];

	// Which ends have more to show, as the strip scrolls and as it's laid out again: only written as
	// it's watched, never read there, so that its changes don't set the watch up again.
	let before = $state(false);
	let after = $state(false);
	$effect(() => {
		const node = strip;
		const read = (): void => {
			const now = moreOf(scrollOf(node));
			before = now.before;
			after = now.after;
		};
		read();
		node.addEventListener('scroll', read, { passive: true });
		const sized = new ResizeObserver(read);
		sized.observe(node);
		const clear = (event: FocusEvent): void => {
			const focused = event.target;
			if (!(focused instanceof Element) || !keyed(focused)) return;
			const square = [...node.children].find((child) => child.contains(focused));
			if (!(square instanceof HTMLElement)) return;
			const left = clearOfArrows(spanOf(square), scrollOf(node), insetOf(node));
			if (left !== node.scrollLeft) node.scrollTo({ left, behavior: 'auto' });
		};
		node.addEventListener('focusin', clear);
		return () => {
			node.removeEventListener('scroll', read);
			node.removeEventListener('focusin', clear);
			sized.disconnect();
		};
	});

	const scrollOf = (node: HTMLElement): StripScroll => ({
		left: node.scrollLeft,
		width: node.scrollWidth,
		client: node.clientWidth,
	});

	const spanOf = (square: HTMLElement): Span => ({
		start: square.offsetLeft,
		end: square.offsetLeft + square.offsetWidth,
	});

	// The arrows' room at each end, as far in as a square that takes the focus stops.
	const insetOf = (node: HTMLElement): number =>
		Number.parseFloat(getComputedStyle(node).scrollPaddingInlineStart) || 0;

	// Whether the focus came from the keyboard or a controller, which shows its ring, rather than a
	// tap or a click: as the browser says, or as the page's mark says while a controller is in use,
	// where the browser may not, as Safari, which has no selector for it before 15.4.
	const keyed = (element: Element): boolean => {
		if (element.closest('html[data-gamepad]') !== null) return true;
		try {
			return element.matches(':focus-visible');
		} catch {
			return false;
		}
	};

	// A page toward `way`, the squares as the strip lays them out, as far in from each end as a square
	// that takes the focus stops.
	const page = (way: Way): void => {
		const squares = [...strip.children]
			.filter((square) => square instanceof HTMLElement)
			.map(spanOf);
		const left = pageTo(way, scrollOf(strip), squares, insetOf(strip));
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
	   padding (--pad) by the rings' room, over the squares that go on past it; where the strip shows
	   them (--arrows), and nowhere else. */
	.arrow {
		position: absolute;
		top: calc(var(--pad-block) + var(--out) + (var(--pick) - var(--arrow)) / 2);
		z-index: 2;
		display: var(--arrows, none);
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
