<script lang="ts">
	// A phase's seconds left, on the server's clock: a clock and the number, as the production client's
	// header shows them. Its last seconds turn yellow and beat once each, from where the phase turns
	// urgent. It only shows the time: the server closes the phase. Nothing without a deadline.
	import type { ServerClock } from '@partydita/core';
	import { secondsLeft } from './countdown';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Pop from './Pop.svelte';
	import { serverNow } from './serverNow.svelte';
	import { TICK_UNDER_SECONDS } from './sound';
	import type { KitTranslate } from './texts';

	let {
		kit,
		deadline,
		clock,
		urgentUnder = TICK_UNDER_SECONDS,
	}: {
		kit: KitTranslate;
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		clock: ServerClock;
		/** Under how many seconds left it turns urgent, as the phase's ticking does. */
		urgentUnder?: number;
	} = $props();

	const time = serverNow({ now: () => clock.now() });
	const seconds = $derived(secondsLeft(deadline, time.now));
	const urgent = $derived(seconds !== null && seconds < urgentUnder);
</script>

{#if seconds !== null}
	<span
		class={{ timer: true, urgent }}
		role="timer"
		aria-label={kit('kit.secondsLeft', { seconds })}
	>
		{#if urgent && seconds > 0}
			<Pop trigger={seconds} to={1.2} duration={350} inline>{@render face(seconds)}</Pop>
		{:else}
			{@render face(seconds)}
		{/if}
	</span>
{/if}

{#snippet face(seconds: number)}
	<span class="face" aria-hidden="true">
		<Icon icon={ICONS.timer} size={18} />
		<span class="number">{kit('kit.seconds', { seconds })}</span>
	</span>
{/snippet}

<style>
	.timer {
		display: inline-flex;
		align-items: center;
		color: rgb(255 255 255 / 85%);
	}

	.urgent {
		color: var(--kit-yellow);
	}

	.face {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}

	.number {
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
