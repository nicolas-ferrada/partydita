<script lang="ts">
	// A face's running total of the match's points, by a star over the face's corner, for the whole
	// match. As it grows, it's paid: the points just made, "+2", pop up at the face's foot, where the
	// result shows them, and fly up into it, and it counts up to its new value as they land, bumping.
	// With less motion asked for, nothing flies, counts or bumps: it shows its new value at once. It
	// sits in its face, and is drawn for the eye alone, its words as generated content.
	import { ICONS } from '@partydita/game-kit';
	import { lessMotion } from '@partydita/game-kit/motion';
	import { untrack } from 'svelte';
	import { FLY_SHARE, PAY_MS, paidAt } from '../total';

	let {
		value,
		plus,
	}: {
		/** The total, as the server's numbers add up. */
		value: number;
		/** Points paid, in words, as "+2". */
		plus: (count: number) => string;
	} = $props();

	let shown = $state(untrack(() => value));
	// The points in flight, from the total they fly to, numbered so that each payout flies anew.
	let paid = $state<{ readonly words: string; readonly from: number; readonly n: number } | null>(
		null,
	);
	let flights = 0;
	// Each point bumps the total as it lands, never before.
	const landing = $derived(paid !== null && shown > paid.from);

	$effect(() => {
		const to = value;
		const from = untrack(() => shown);
		if (to <= from || lessMotion()) {
			shown = to;
			paid = null;
			return;
		}
		flights += 1;
		paid = { words: plus(to - from), from, n: flights };
		let frame = requestAnimationFrame((start) => {
			const step = (now: number): void => {
				shown = paidAt(from, to, now - start);
				if (now - start < PAY_MS) frame = requestAnimationFrame(step);
				else paid = null;
			};
			step(start);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

{#key shown}
	<span class={['total', landing && 'landing']} style:--pay="{PAY_MS}ms">
		<svg viewBox="0 0 24 24"><path d={ICONS.star.d} /></svg>
		<span data-words={shown}></span>
	</span>
{/key}
{#if paid !== null}
	{#key paid.n}
		<span class="paid" style:--pay="{PAY_MS}ms" style:--fly={FLY_SHARE} data-words={paid.words}
		></span>
	{/key}
{/if}

<style>
	/* Over the face's top left corner, where nothing else of the face's goes: its verdict takes the
	   right, and the result's points its foot. */
	.total {
		position: absolute;
		top: -5px;
		left: -9px;
		display: inline-flex;
		align-items: center;
		gap: 1px;
		padding: 0 3px 0 2px;
		border: 1.5px solid var(--ui-prop-ink);
		border-radius: 999px;
		background: var(--ui-prop-cream);
		color: var(--ui-prop-ink);
		font: var(--ui-text-small);
		font-size: 10px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}

	.total svg {
		width: 8px;
		height: 8px;
		fill: var(--kit-yellow);
		stroke: var(--ui-prop-ink);
		stroke-width: 2.5;
	}

	/* Where the result's points show, under the face's corner, flying up to the total. */
	.paid {
		position: absolute;
		bottom: -6px;
		left: -8px;
		padding: 0 3px;
		border: 1.5px solid var(--ui-prop-ink);
		border-radius: 999px;
		background: var(--kit-yellow);
		color: var(--ui-prop-ink);
		font: var(--ui-text-small);
		font-size: 10px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
		opacity: 0;
		pointer-events: none;
	}

	[data-words]::before {
		content: attr(data-words);
	}

	@media (prefers-reduced-motion: no-preference) {
		.landing {
			animation: bump calc(var(--pay) * 0.25) ease-out;
		}

		.paid {
			animation: fly calc(var(--pay) * var(--fly)) ease-in;
		}
	}

	/* It pops up at the foot, then flies up to the total, from the face's foot to its top, and is
	   gone into it as it lands. */
	@keyframes fly {
		0% {
			opacity: 1;
			transform: scale(1.6);
		}

		50% {
			opacity: 1;
			transform: none;
		}

		100% {
			opacity: 1;
			transform: translateY(-20px) scale(0.8);
		}
	}

	@keyframes bump {
		from {
			transform: scale(1.35);
		}

		to {
			transform: none;
		}
	}
</style>
