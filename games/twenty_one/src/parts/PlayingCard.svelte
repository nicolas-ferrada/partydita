<script lang="ts">
	// A playing card, as the production client draws it. Face up: white, a little raised, its rank at
	// its top left and its suit as a shape under it, red for hearts and diamonds and ink for spades and
	// clubs. Face down: its back, from the palette's pink at its top left to peach at its bottom right,
	// in a white border, with a thin frame inside. Every size is a share of its width, which the hand
	// it's in may grow by a share of its own, as a computer's hand does. Nothing is downloaded for it:
	// its suits are shapes, not a font's symbols.
	import { twentyOneCardRank, twentyOneCardSuit, type TwentyOneCard } from '@partydita/protocol';
	import { cardHeight } from '../row';
	import { SUIT_SHAPES, suitColor } from '../suits';

	let {
		card,
		width,
	}: {
		/** The card, or null face down. */
		card: TwentyOneCard | null;
		width: number;
	} = $props();

	const suit = $derived(card === null ? null : twentyOneCardSuit(card));
</script>

{#if card === null || suit === null}
	<div class="card back" style:--w="{width}px" style:--h="{cardHeight(width)}px">
		<span class="frame"></span>
	</div>
{:else}
	<div class="card face {suitColor(suit)}" style:--w="{width}px" style:--h="{cardHeight(width)}px">
		<span class="rank">{twentyOneCardRank(card)}</span>
		<svg class="suit" viewBox="0 0 1 1" aria-hidden="true" focusable="false">
			<path d={SUIT_SHAPES[suit]} />
		</svg>
	</div>
{/if}

<style>
	/* Its size as drawn: its own, or bigger where the hand it's in grows its cards (--card-grow). */
	.card {
		--cw: calc(var(--w) * var(--card-grow, 1));
		--ch: calc(var(--h) * var(--card-grow, 1));
		position: relative;
		box-sizing: border-box;
		width: var(--cw);
		height: var(--ch);
		border-radius: calc(var(--cw) * 0.12);
	}

	.face {
		background: var(--ui-card-face);
		box-shadow: 0 2px 4px var(--ui-shadow);
	}

	.red {
		color: var(--kit-red);
	}

	.ink {
		color: var(--kit-ink);
	}

	/* Inside the card's padding, 7 % of its width on every side. */
	.rank {
		position: absolute;
		top: calc(var(--cw) * 0.07);
		left: calc(var(--cw) * 0.07);
		font-size: calc(var(--cw) * 0.34);
		font-weight: 900;
		line-height: 1;
	}

	/* Half the card's width, where the production client aligns it inside the padding: 0.15 of the
	   way from its middle to its right, and 0.45 to its foot. */
	.suit {
		position: absolute;
		top: calc(var(--cw) * 0.621);
		left: calc(var(--cw) * 0.277);
		width: calc(var(--cw) * 0.5);
		height: calc(var(--cw) * 0.5);
		fill: currentColor;
	}

	/* The gradient runs along the diagonal from the top left corner to the bottom right, as the
	   production client's, over the border too, which hides it there. Its peach is the theme's for a
	   card's back, which only the back paints. */
	.back {
		border: calc(var(--cw) * 0.05) solid var(--ui-card-face);
		background: linear-gradient(144.46deg, var(--kit-pink), var(--ui-card-back)) border-box;
	}

	.frame {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		width: calc(var(--cw) * 0.5);
		height: calc(var(--ch) * 0.55);
		margin: auto;
		border: 1.5px solid rgb(var(--ui-card-face-rgb) / 60%);
		border-radius: calc(var(--cw) * 0.08);
	}
</style>
