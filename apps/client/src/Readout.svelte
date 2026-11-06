<script lang="ts">
	// The test build's readout of the plaza, for a manual test: frames per second, frames drawn, the
	// screen's refresh rate, which a capped strip divides, and the quality tier and pixel ratio that
	// the governor steps.
	import type { Plaza } from '@partydita/plaza';
	import type { I18n } from '@partydita/ui';
	import { createSubscriber } from 'svelte/reactivity';
	import { GRAPHICS_NAMES } from './graphics';

	let { plaza, i18n }: { plaza: Plaza; i18n: I18n } = $props();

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
</script>

<p class="readout">
	<span>{i18n.t('readout.fps', { fps: stats.fps })}</span>
	<span>{i18n.t('readout.frames', { frames: stats.framesDrawn })}</span>
	<span>{i18n.t('readout.refresh', { hz: Math.round(stats.refreshRate) })}</span>
	<span>
		{i18n.t('readout.quality', {
			tier: i18n.t(GRAPHICS_NAMES[stats.tier]),
			ratio: stats.pixelRatio,
		})}
	</span>
</p>

<style>
	.readout {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 6px 10px;
		border-radius: 8px;
		background: rgb(29 20 64 / 75%);
		color: #fff;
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
