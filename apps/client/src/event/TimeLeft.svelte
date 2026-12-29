<script lang="ts">
	// The time left to answer: a bar that empties and its seconds, on the server's clock. While the
	// question is read alone it's full, since the time hasn't started. It only shows it: the server
	// closes the question. Its last five seconds turn the tip's pink.
	import type { EventView } from '@partydita/protocol';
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
</script>

{#if seconds !== null}
	<div
		class={['time', { urgent: !reading && seconds <= 5 }]}
		role="timer"
		aria-label={reading ? t('readIt') : t('seconds', { seconds })}
	>
		<span class="track"><span class="bar" style:transform="scaleX({share})"></span></span>
		<!-- Its place stays while it's empty, so that nothing under it moves as the time starts. -->
		<span class="seconds" aria-hidden="true">{reading ? '\u00a0' : seconds}</span>
	</div>
{/if}

<style>
	.time {
		--tone: var(--ui-primary);
		display: flex;
		align-items: center;
		gap: 0.6em;
		font-size: var(--time-size, 17px);
	}

	.urgent {
		--tone: var(--ui-tip);
	}

	.track {
		flex: 1;
		height: 0.6em;
		overflow: hidden;
		border-radius: 0.3em;
		background: var(--ui-raised);
	}

	.bar {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--tone);
		transform-origin: left;
		transition: transform 0.25s linear;
	}

	.seconds {
		min-width: 1.4em;
		color: var(--tone);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		text-align: end;
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
