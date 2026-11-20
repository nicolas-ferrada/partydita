<script lang="ts">
	// A row of 21's cards, as the production client lays one out: those face up, then those face
	// down, side by side or overlapping, and one label for screen readers for the whole row. The cards
	// it holds as it first shows fly in from the deck with the deal, in the seat's turn round the
	// table, where this screen saw the hand dealt, and show in place elsewhere; a card that comes
	// after, as one hit, flies in at once; a card face down that becomes known turns over.
	import type { TwentyOneCard } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { arrivalOf, type DealPlace } from '../deal';
	import { cardHeight, cardLeft, rowWidth } from '../row';
	import Dealt from './Dealt.svelte';

	let {
		cards,
		hidden = 0,
		width,
		overlap = false,
		label,
		place = null,
		deck = () => undefined,
	}: {
		/** The cards face up, in their order. */
		cards: readonly TwentyOneCard[];
		/** How many lie face down after them. */
		hidden?: number;
		width: number;
		overlap?: boolean;
		/** The whole row, as a screen reader hears it. */
		label: string;
		/**
		 * The seat's place in the deal, where this screen saw the hand dealt; null where it didn't,
		 * and its cards show in place. Read as the row first shows.
		 */
		place?: DealPlace | null;
		/** The deck the cards fly from. */
		deck?: () => Element | null | undefined;
	} = $props();

	const all = $derived([...cards, ...Array.from({ length: hidden }, () => null)]);

	// As the row first shows: those it holds then come with the deal, and any after at once.
	const first = untrack(() => ({ shown: all.length, place }));
</script>

<div
	class="row"
	role="img"
	aria-label={label}
	style:--row-width="{rowWidth(all.length, width, overlap)}px"
	style:--row-height="{cardHeight(width)}px"
>
	{#each all as card, index (index)}
		<div class="at" aria-hidden="true" style:--left="{cardLeft(index, width, overlap)}px">
			<Dealt {card} {width} delay={arrivalOf(index, first)} {deck} />
		</div>
	{/each}
</div>

<style>
	/* Its cards' sizes and places, grown by as much as they are (--card-grow). */
	.row {
		position: relative;
		flex: none;
		width: calc(var(--row-width) * var(--card-grow, 1));
		height: calc(var(--row-height) * var(--card-grow, 1));
	}

	.at {
		position: absolute;
		top: 0;
		left: calc(var(--left) * var(--card-grow, 1));
	}
</style>
