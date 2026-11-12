<script lang="ts">
	// What the secret card holds in streamer mode: the player's own hand, drawn with the game's own
	// playing cards, overlapping as a fan, as big as the card lets them be, up to the size of the
	// player's own cards, one still face down its back; and beside them, once every card shows, the
	// hand's total in a badge, yellow, or coral once it's over 21, a soft one's two while it's played.
	// A screen reader hears it as it hears the hand.
	import { TWENTY_ONE_BEST, twentyOneHandValue } from '@partydita/protocol';
	import { FAN_PIVOT, fanOf } from '../fan';
	import { rowLabel, totalText } from '../labels';
	import type { Play } from '../play';
	import { CARD_WIDTHS } from '../row';
	import type { Secret } from '../secret';
	import PlayingCard from './PlayingCard.svelte';

	let { play, secret }: { play: Play; secret: Secret } = $props();

	/** The space between the fan and its total, in CSS pixels. */
	const GAP = 8;

	const mine = $derived(secret.mine);
	const all = $derived([...mine.cards, ...Array.from({ length: mine.hidden }, () => null)]);
	const known = $derived(mine.hidden === 0 && mine.cards.length > 0);
	const total = $derived(known ? totalText(play.t, mine.cards, secret.settled) : '');
	const over = $derived(known && twentyOneHandValue(mine.cards).total > TWENTY_ONE_BEST);

	// The room the card leaves the hand, and the badge's width, which the fan fits beside: endless
	// until they're laid out, so that the cards show from the first.
	let width = $state(Infinity);
	let height = $state(Infinity);
	let badge = $state(0);
	const fan = $derived(
		fanOf(
			all.length,
			{ width: total === '' ? width : width - badge - GAP, height },
			CARD_WIDTHS.own,
		),
	);
</script>

<span
	class="hand"
	role="img"
	aria-label={rowLabel(play.t, mine.cards, mine.hidden, secret.settled)}
	style:gap="{GAP}px"
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	<span class="fan" style:width="{fan.box.width}px" style:height="{fan.box.height}px">
		{#each fan.cards as at, index (index)}
			<span
				class="at"
				aria-hidden="true"
				style:left="{at.left}px"
				style:top="{at.top}px"
				style:transform="rotate({at.angle}deg)"
				style:transform-origin="50% {FAN_PIVOT * 100}%"
			>
				<PlayingCard card={all[index] ?? null} width={fan.width} />
			</span>
		{/each}
	</span>
	{#if total !== ''}
		<span class={{ total: true, over }} aria-hidden="true" bind:offsetWidth={badge}>{total}</span>
	{/if}
</span>

<style>
	/* All the room the card leaves, the fan and its total side by side in its middle. */
	.hand {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		align-self: stretch;
		justify-content: center;
		min-width: 0;
		min-height: 0;
	}

	.fan {
		position: relative;
		flex: none;
	}

	.at {
		position: absolute;
	}

	/* The total, round and bold, as the game's yellow says the number that counts; coral once the
	   hand went over. Its size a share of the card's width. */
	.total {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		min-width: 1.9em;
		height: 1.9em;
		padding: 0 0.45em;
		border-radius: 999px;
		background: var(--kit-yellow);
		box-shadow: 0 2px 4px var(--ui-shadow);
		color: var(--kit-ink);
		font-size: calc(var(--card) * 0.1);
		font-weight: 900;
		line-height: 1;
		white-space: nowrap;
	}

	.over {
		background: var(--kit-coral);
	}
</style>
