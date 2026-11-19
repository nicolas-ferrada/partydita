<script lang="ts">
	// The Shop's layout, which the shape of the Shop on its way takes too, so that nothing moves as
	// the Shop shows in its place: its top, the character's preview beside the player's name and
	// coins; its tabs under it; the tab's choices; and its foot, a line and a button. The top, the
	// tabs and the foot stay in sight while the choices, the only part that scrolls, scroll within
	// themselves, as tall as the sheet it fills leaves them, two rows at least; where the sheet can't
	// hold that, all of it scrolls with the sheet. On a phone held upright or a computer, one part
	// under the other; on a page as short as a phone held sideways, or a computer's under its
	// screen's usual height, the tabs across its top, the top at the left of the choices, and the
	// foot in one line under them, its button first; and on a phone's page too short for any of
	// that, as zoomed in, nothing stays: one part under the other, scrolling with the sheet, as WCAG's
	// reflow asks. What the parts take from that, it says as their sizes and directions (`--shop-*`),
	// so that the Shop's top and foot, and their shapes, adapt with it. The page's shape is read from
	// the root, as the app's other screens read it, never from a media query, which the browser
	// answers for the screen rather than the page the interface lays out.
	import type { Snippet } from 'svelte';

	let {
		at,
		top,
		tabs,
		list,
		foot,
	}: {
		/** What the choices show: as it changes, they show from their top. */
		at?: unknown;
		top: Snippet;
		tabs: Snippet;
		list: Snippet;
		foot: Snippet;
	} = $props();

	// The choices from their top as what they show changes, as another tab's.
	const fromTop = (scroller: HTMLElement) => {
		void at;
		scroller.scrollTop = 0;
	};
</script>

<div class="frame">
	<div class="frame-top">{@render top()}</div>
	<div class="frame-tabs">{@render tabs()}</div>
	<div class="frame-list">
		<div class="frame-scroll" {@attach fromTop}>{@render list()}</div>
	</div>
	<div class="frame-foot">{@render foot()}</div>
</div>

<style>
	/* One part under the other, the choices as tall as what's left, and at least two rows of a
	   finger's size; the preview as big as a phone held upright leaves it room for, beside the
	   player's words, and the foot's line over its button. */
	.frame {
		--shop-preview-width: 120px;
		--shop-preview-height: 144px;
		--shop-top: row;
		--shop-name: block;
		--shop-words: block;
		--shop-foot: column;
		--shop-button: var(--ui-size-control);
		--least: calc(2 * var(--ui-size-touch) + 4 * var(--ui-space-2));
		display: grid;
		flex: 1 1 auto;
		grid-template-rows: auto auto minmax(var(--least), 1fr) auto;
		grid-template-columns: minmax(0, 1fr);
		grid-template-areas: 'top' 'tabs' 'list' 'foot';
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.frame-top {
		grid-area: top;
		min-width: 0;
	}

	.frame-tabs {
		grid-area: tabs;
		min-width: 0;
	}

	.frame-foot {
		grid-area: foot;
		min-width: 0;
	}

	/* The choices' place, which what scrolls in it fills without counting toward its height, so that
	   the frame asks for no more than its other parts and the choices' least. */
	.frame-list {
		position: relative;
		grid-area: list;
		min-width: 0;
		/* Out over the frame's sides by what the rings take, so that the choices line up with the
		   rest. */
		margin: 0 calc(-1 * var(--ui-space-2));
	}

	/* With room on every side for a choice's focus ring, which its edges would cut, and which the
	   focus keeps as it brings a choice into view. */
	.frame-scroll {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-2);
		scroll-padding: var(--ui-space-2);
		scrollbar-color: var(--ui-border) transparent;
		scrollbar-width: thin;
	}

	/* A computer's panel: a smaller preview, as the plaza shows the player in close beside it. */
	:global(html[data-layout='computer']) .frame {
		--shop-preview-width: 96px;
		--shop-preview-height: 115px;
	}

	/* A phone's page shorter than a phone's held upright, as a small one's: a smaller preview, so
	   that the choices keep their room. */
	:global(html[data-layout='phone'][data-short~='700']) .frame {
		--shop-preview-width: 80px;
		--shop-preview-height: 96px;
	}

	/* As short as a phone held sideways, or a computer's page shorter than its screen's usual: the
	   tabs across the top; the preview, the player's name and their coins one under the other in a
	   column at the left of the choices, as wide as their coins take; and the foot in one line under
	   them, its button first. */
	:global(html[data-short~='500']) .frame,
	:global(html[data-layout='computer'][data-short~='700']) .frame {
		--shop-top: column;
		--shop-words: none;
		--shop-foot: row-reverse;
		grid-template-rows: auto minmax(var(--least), 1fr) auto;
		grid-template-columns: 8rem minmax(0, 1fr);
		grid-template-areas: 'tabs tabs' 'top list' 'foot foot';
	}

	/* On a phone held sideways, as short as a page gets: a smaller preview and the coins alone at its
	   left, the button a small control's height, and a step less between the parts, so that it all
	   stays in sight, the choices two rows of a finger's size at least. */
	:global(html[data-layout='phone'][data-short~='500']) .frame {
		--shop-preview-width: 60px;
		--shop-preview-height: 72px;
		--shop-name: none;
		--shop-button: var(--ui-size-control-small);
		--least: calc(2 * var(--ui-size-touch) + 3 * var(--ui-space-2));
		gap: var(--ui-space-2) var(--ui-space-3);
	}

	/* A phone's page too short for any of it to stay, as zoomed in: one part under the other, all of
	   it scrolling with the sheet, the choices as tall as they are. */
	:global(html[data-layout='phone'][data-short~='600']:not([data-short~='500'])) .frame {
		grid-template-rows: auto auto auto auto;
	}

	:global(html[data-layout='phone'][data-short~='600']:not([data-short~='500'])) .frame-scroll {
		position: static;
		overflow: visible;
	}
</style>
