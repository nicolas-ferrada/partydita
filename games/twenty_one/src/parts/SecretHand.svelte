<script lang="ts">
	// What the secret card holds in streamer mode: the player's own hand, small enough for the card
	// and sized by it: each card a white chip with its rank and its suit's shape, red or ink, as the
	// playing card draws them, one face down a chip of its back, and the hand's total once every card
	// shows, a soft one's two while it's played, wrapping as the cards come. A screen reader hears the
	// row as it hears the hand's.
	import { twentyOneCardRank, twentyOneCardSuit } from '@partydita/protocol';
	import { rowLabel, totalText } from '../labels';
	import type { Play } from '../play';
	import type { Secret } from '../secret';
	import { SUIT_SHAPES, suitColor } from '../suits';

	let { play, secret }: { play: Play; secret: Secret } = $props();

	const mine = $derived(secret.mine);
	const all = $derived([...mine.cards, ...Array.from({ length: mine.hidden }, () => null)]);
	const total = $derived(
		mine.hidden === 0 && mine.cards.length > 0 ? totalText(play.t, mine.cards, secret.settled) : '',
	);
</script>

<span
	class="hand"
	role="img"
	aria-label={rowLabel(play.t, mine.cards, mine.hidden, secret.settled)}
>
	{#each all as card, index (index)}
		{#if card === null}
			<span class="chip back" aria-hidden="true"></span>
		{:else}
			{@const suit = twentyOneCardSuit(card)}
			<span class="chip {suitColor(suit)}" aria-hidden="true">
				{twentyOneCardRank(card)}<svg viewBox="0 0 1 1" focusable="false">
					<path d={SUIT_SHAPES[suit]} />
				</svg>
			</span>
		{/if}
	{/each}
	{#if total !== ''}
		<span class="total" aria-hidden="true">{total}</span>
	{/if}
</span>

<style>
	/* In rows, centered, each size a share of the card's width. */
	.hand {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 3px 4px;
		font-size: calc(var(--card) * 0.085);
		line-height: 1.2;
	}

	.chip {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: 1px;
		min-width: 1.9em;
		height: 1.45em;
		padding: 0 0.25em;
		border-radius: 0.3em;
		background: #fff;
		font-weight: 900;
		white-space: nowrap;
	}

	.red {
		color: var(--kit-red);
	}

	.ink {
		color: var(--kit-ink);
	}

	.chip svg {
		width: 0.8em;
		height: 0.8em;
		fill: currentColor;
	}

	/* A card face down, in the playing card's back: pink to the production client's peach. */
	.back {
		border: 2px solid #fff;
		background: linear-gradient(135deg, var(--kit-pink), #efbc95) border-box;
	}

	.total {
		margin-left: 2px;
		color: var(--kit-yellow);
		font-size: 1.25em;
		font-weight: 900;
		white-space: nowrap;
	}
</style>
