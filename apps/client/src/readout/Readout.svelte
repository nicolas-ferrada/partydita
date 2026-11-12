<script lang="ts">
	// The test build's readout, for a manual test: how the plaza draws, its frames per second,
	// frames drawn, the screen's refresh rate, which a capped strip divides, and the quality tier and
	// pixel ratio that the governor steps; and how the page loaded, from the load watch.
	import type { Plaza } from '@partydita/plaza';
	import type { I18n } from '@partydita/ui';
	import { createSubscriber } from 'svelte/reactivity';
	import { GRAPHICS_NAMES } from '../graphics';
	import { loadLines } from './lines';
	import type { LoadWatch } from './loads';
	import { readoutTranslator } from './say';

	let { plaza, i18n, loads }: { plaza: Plaza; i18n: I18n; loads: LoadWatch } = $props();

	// Twice a second is enough to read, and costs nothing next to a frame.
	const REFRESH_MS = 500;

	// Ticks while the readout shows, so the stats are read again on every tick.
	const tick = createSubscriber((update) => {
		const timer = setInterval(update, REFRESH_MS);
		return () => clearInterval(timer);
	});

	const stats = $derived.by(() => {
		tick();
		return plaza.stats();
	});

	const say = $derived(readoutTranslator(i18n.locale));

	const loaded = $derived.by(() => {
		tick();
		return loadLines(loads.read(), say);
	});
</script>

<p class="readout">
	<span>{say('fps', { fps: stats.fps })}</span>
	<span>{say('frames', { frames: stats.framesDrawn })}</span>
	<span>{say('refresh', { hz: Math.round(stats.refreshRate) })}</span>
	<span>
		{say('quality', {
			tier: i18n.t(GRAPHICS_NAMES[stats.tier]),
			ratio: stats.pixelRatio,
		})}
	</span>
	{#each loaded as line, index (index)}
		<span>{line}</span>
	{/each}
</p>

<style>
	.readout {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 6px 10px;
		border-radius: 8px;
		background: rgb(var(--ui-prop-ink-rgb) / 75%);
		color: var(--ui-text);
		font:
			0.75rem/1.4 ui-monospace,
			'SF Mono',
			Menlo,
			Consolas,
			monospace;
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
</style>
