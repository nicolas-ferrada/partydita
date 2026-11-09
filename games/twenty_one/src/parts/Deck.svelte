<script lang="ts">
	// The deck every card of 21 comes from, as the production client's: three backs, each a little up
	// and to the right of the one under it. A screen reader skips it. Its element is where the cards
	// fly from.
	import { cardHeight, CARD_WIDTHS } from '../row';
	import PlayingCard from './PlayingCard.svelte';

	let {
		element = $bindable(),
	}: {
		/** The deck's own element, once it shows, for the cards to fly from. */
		element?: HTMLElement | undefined;
	} = $props();

	const width = CARD_WIDTHS.deck;

	/** Its backs, from the bottom one. */
	const BACKS = 3;

	/** How far each back lies up and to the right of the one under it. */
	const SHIFT = 3;

	const backs = Array.from({ length: BACKS }, (_, back) => back);
</script>

<div
	class="deck"
	aria-hidden="true"
	bind:this={element}
	style:width="{width + SHIFT * (BACKS - 1)}px"
	style:height="{cardHeight(width) + SHIFT * (BACKS - 1)}px"
>
	{#each backs as back (back)}
		<div class="back" style:left="{SHIFT * back}px" style:top="{SHIFT * (BACKS - 1 - back)}px">
			<PlayingCard card={null} {width} />
		</div>
	{/each}
</div>

<style>
	.deck {
		position: relative;
		flex: none;
	}

	.back {
		position: absolute;
	}
</style>
