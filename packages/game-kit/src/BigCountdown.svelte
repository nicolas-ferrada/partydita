<script lang="ts">
	// A wait everyone should see coming, big, as "Voting starts in 0:42": the server's deadline, so
	// every screen shows the same time; in its last seconds filled in the tip's pink with dark words,
	// as the header's timer turns. The header's timer still ticks.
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
		gap: var(--ui-space-1);
		text-align: center;
	}

	.label {
		color: var(--ui-muted);
		font: var(--ui-text-label);
	}

	/* Its own size, a game's: a chip's shape around it, filled only while it's urgent, so that the
	   number doesn't move as it turns. */
	.time {
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		font-size: 40px;
		font-weight: 700;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}

	.urgent {
		background: var(--ui-tip);
		color: var(--ui-ink);
	}
</style>
