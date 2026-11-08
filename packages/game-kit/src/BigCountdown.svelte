<script lang="ts">
	// A wait everyone should see coming, big, as "Voting starts in 0:42": the server's deadline, so
	// every screen shows the same time, yellow in its last seconds. The header's timer still ticks.
	import type { ServerClock } from '@partydita/core';
	import { minutesAndSeconds, secondsLeft } from './countdown';
	import Panel from './Panel.svelte';
	import { serverNow } from './serverNow.svelte';
	import { TICK_UNDER_SECONDS } from './sound';

	let {
		label,
		deadline,
		clock,
	}: {
		/** What it counts down to. */
		label: string;
		deadline: number | null;
		clock: ServerClock;
	} = $props();

	const time = serverNow({ now: () => clock.now() });
	const seconds = $derived(secondsLeft(deadline, time.now));
</script>

{#if seconds !== null}
	<Panel>
		<div class="countdown">
			<span class="label">{label}</span>
			<span class={{ time: true, urgent: seconds <= TICK_UNDER_SECONDS }}>
				{minutesAndSeconds(seconds)}
			</span>
		</div>
	</Panel>
{/if}

<style>
	.countdown {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		text-align: center;
	}

	.label {
		color: rgb(255 255 255 / 75%);
		font-weight: 700;
	}

	.time {
		font-size: 40px;
		font-weight: 900;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}

	.urgent {
		color: var(--kit-yellow);
	}
</style>
