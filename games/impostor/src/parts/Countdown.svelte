<script lang="ts">
	// A phase's countdown, on the server's clock. It only shows the time left: the server closes the
	// phase, and nothing here does.
	import type { ServerClock } from '@partydita/game-kit';
	import { createSubscriber } from 'svelte/reactivity';
	import { secondsLeft } from '../countdown';

	let {
		deadline,
		clock,
		label,
	}: {
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		clock: ServerClock;
		/** What a screen reader hears, from the seconds left. */
		label: (seconds: number) => string;
	} = $props();

	// A few times a second while it shows, so that each second shows as it turns.
	const ticking = createSubscriber((tick) => {
		const timer = setInterval(tick, 250);
		return () => clearInterval(timer);
	});

	const left = $derived.by(() => {
		if (deadline === null) return null;
		ticking();
		return secondsLeft(deadline, clock.now());
	});
</script>

{#if left !== null}
	<span class={{ countdown: true, soon: left <= 5 }} role="timer" aria-label={label(left)}>
		{left}
	</span>
{/if}

<style>
	.countdown {
		display: inline-grid;
		place-items: center;
		min-width: 2.5em;
		height: 2em;
		padding: 0 8px;
		box-sizing: border-box;
		border-radius: 999px;
		background: rgb(255 255 255 / 12%);
		font-variant-numeric: tabular-nums;
		font-weight: 700;
	}

	.soon {
		background: #ffd166;
		color: #1d1440;
	}
</style>
