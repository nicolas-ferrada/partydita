<script lang="ts">
	// A phase's seconds left, on the server's clock: a chip with a clock and the number, the number
	// only, since the API says when a phase ends and not how long it lasts. From where the phase turns
	// urgent, it's filled in the tip's pink with dark words, and its number beats once a second. It only
	// shows the time: the server closes the phase. Nothing without a deadline.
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
		<Icon icon={ICONS.timer} size={16} />
		<span class="number">{kit('kit.seconds', { seconds })}</span>
	</span>
{/snippet}

<style>
	/* A chip, its number a little bigger than a chip's words, as a clock's is. */
	.timer {
		display: inline-flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3) 0 var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-button-small);
	}

	.urgent {
		background: var(--ui-tip);
		color: var(--ui-ink);
	}

	.face {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.number {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
