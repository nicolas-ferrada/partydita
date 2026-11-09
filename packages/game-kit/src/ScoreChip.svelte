<script lang="ts">
	// The player's points in a game's header, as the production client's chip: a trophy and their
	// total, which counts up as it grows, with what they gained floating up from it. One who doesn't
	// play reads "Points". A press opens everyone's points.
	import { untrack } from 'svelte';
	import CountUp from './CountUp.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { EASE, lessMotion } from './motion';
	import { pointsOf, type PointsFormat } from './points';
	import type { KitTranslate } from './texts';

	let {
		kit,
		total,
		onopen,
		expanded = false,
		points = (count) => pointsOf(kit, count),
	}: {
		kit: KitTranslate;
		/** The player's total, as the server counts it, or null for one who doesn't play. */
		total: number | null;
		/** Opens everyone's points. */
		onopen: () => void;
		/** Whether everyone's points show now. */
		expanded?: boolean;
		/** How the game words its total, where it does otherwise than game-kit. */
		points?: PointsFormat;
	} = $props();

	// The last gain, and the total it came with, so that each one floats once.
	let gain = $state<{ readonly total: number; readonly points: number } | null>(null);
	let was = untrack(() => total);
	$effect(() => {
		const now = total;
		if (was !== null && now !== null && now > was && !lessMotion()) {
			gain = { total: now, points: now - was };
		}
		was = now;
	});

	// It pops in, rises and fades in its last third, eased as a whole.
	const float = (node: HTMLElement): (() => void) => {
		const motion = node.animate(
			[
				{ offset: 0, opacity: 1, transform: 'translateY(0) scale(0.6)' },
				{ offset: 0.15, opacity: 1, transform: 'translateY(-2.7px) scale(1.1)' },
				{ offset: 0.25, opacity: 1, transform: 'translateY(-4.5px) scale(1)' },
				{ offset: 0.66, opacity: 1, transform: 'translateY(-11.88px) scale(1)' },
				{ offset: 1, opacity: 0, transform: 'translateY(-18px) scale(1)' },
			],
			{ duration: 1400, easing: EASE.out, fill: 'forwards' },
		);
		return () => motion.cancel();
	};
</script>

<span class="place">
	<button
		type="button"
		class="chip"
		title={kit('kit.scores')}
		aria-haspopup="dialog"
		aria-expanded={expanded}
		onclick={onopen}
	>
		<span class="trophy"><Icon icon={ICONS.trophy} size={18} /></span>
		<span class="label">
			{#if total === null}
				{kit('kit.scores')}
			{:else}
				<CountUp value={total} format={points} />
			{/if}
		</span>
	</button>
	{#if gain}
		{#key gain.total}
			<span class="gain" aria-hidden="true" {@attach float}>
				{kit('kit.gained', { points: gain.points })}
			</span>
		{/key}
	{/if}
</span>

<style>
	.place {
		position: relative;
		display: inline-flex;
		min-width: 0;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
		height: 32px;
		margin: 4px 0;
		padding: 0 10px 0 6px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		background: transparent;
		color: var(--kit-on-surface);
		font: inherit;
		font-weight: 800;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.chip:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	.chip:active {
		background: rgb(255 255 255 / 10%);
	}

	.chip:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
	}

	.trophy {
		display: inline-flex;
		color: var(--kit-pink);
	}

	.label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.gain {
		position: absolute;
		top: -14px;
		right: 4px;
		color: var(--kit-yellow);
		font-size: 16px;
		font-weight: 900;
		pointer-events: none;
	}
</style>
