<script lang="ts">
	// The time left to answer, on the server's clock: its seconds in a ring that empties. While the
	// question is read alone it's full, with an eye in it, since the time hasn't started. It only
	// shows it: the server closes the question. In its last five seconds it turns the tip's pink and
	// beats with each one.
	import type { EventView } from '@partydita/protocol';
	import { Icon } from '@partydita/ui';
	import type { EventTranslate } from './texts';
	import { isReading, secondsLeft, shareLeft } from './timing';

	let {
		t,
		view,
		now,
	}: {
		t: EventTranslate;
		view: EventView;
		now: number | null;
	} = $props();

	const seconds = $derived(secondsLeft(view, now));
	const reading = $derived(isReading(view, now));
	const share = $derived(shareLeft(view, now));
	const urgent = $derived(!reading && seconds !== null && seconds <= 5);

	const RADIUS = 42;
	const AROUND = 2 * Math.PI * RADIUS;
</script>

{#if seconds !== null}
	<div
		class={['time', { urgent }]}
		role="timer"
		aria-label={reading ? t('readIt') : t('seconds', { seconds })}
	>
		<svg viewBox="0 0 100 100" aria-hidden="true">
			<circle class="disc" cx="50" cy="50" r="49" />
			<circle class="track" cx="50" cy="50" r={RADIUS} />
			<circle
				class="left"
				cx="50"
				cy="50"
				r={RADIUS}
				stroke-dasharray={AROUND}
				style:stroke-dashoffset={AROUND * (1 - share)}
			/>
		</svg>
		{#if reading}
			<span class="inside"><Icon name="eye" /></span>
		{:else}
			{#key urgent ? seconds : null}
				<span class="inside seconds" aria-hidden="true">{seconds}</span>
			{/key}
		{/if}
	</div>
{/if}

<style>
	.time {
		--tone: var(--ui-primary);
		position: relative;
		flex: none;
		width: 1em;
		height: 1em;
		font-size: var(--time-size, 52px);
	}

	.urgent {
		--tone: var(--ui-tip);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
		transform: rotate(-90deg);
	}

	.disc {
		fill: var(--ui-prop-ink);
	}

	.track,
	.left {
		fill: none;
		stroke-width: 10;
	}

	.track {
		stroke: var(--ui-raised);
	}

	.left {
		stroke: var(--tone);
		stroke-linecap: round;
		transition: stroke-dashoffset 0.25s linear;
	}

	.inside {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		color: var(--tone);
	}

	.inside :global(.icon) {
		width: 0.42em;
		height: 0.42em;
	}

	.seconds {
		font: 600 0.44em / 1 var(--event-font);
		font-variant-numeric: tabular-nums;
	}

	.urgent .seconds {
		animation: beat 0.4s ease-out;
	}

	@keyframes beat {
		from {
			transform: scale(1.5);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.left {
			transition: none;
		}

		.urgent .seconds {
			animation: none;
		}
	}
</style>
