<script lang="ts">
	// The player's points in a game's header, as the production client's chip: a trophy and their
	// total, which counts up as it grows, with what they gained floating up from its end, or beside it,
	// within its row, in a game's header, whose title keeps the room over the row: as far beside it as
	// the row leaves room, and back over its end where it's wider than that. One who doesn't play reads
	// "Points". A press opens everyone's points.
	import { untrack } from 'svelte';
	import CountUp from './CountUp.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { gainsFloatBeside } from './gainFloat';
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

	const beside = gainsFloatBeside();

	/** How far what the chip gains rises, in pixels, as the production client's. */
	const RISE = 18;

	/** Up by `share` of the rise. */
	const up = (share: number): string => `translateY(${-Math.round(RISE * share * 100) / 100}px)`;

	// It pops in, rises and fades in its last third, eased as a whole.
	const float = (node: HTMLElement): (() => void) => {
		const motion = node.animate(
			[
				{ offset: 0, opacity: 1, transform: `${up(0)} scale(0.6)` },
				{ offset: 0.15, opacity: 1, transform: `${up(0.15)} scale(1.1)` },
				{ offset: 0.25, opacity: 1, transform: `${up(0.25)} scale(1)` },
				{ offset: 0.66, opacity: 1, transform: `${up(0.66)} scale(1)` },
				{ offset: 1, opacity: 0, transform: `${up(1)} scale(1)` },
			],
			{ duration: 1400, easing: EASE.out, fill: 'forwards' },
		);
		return () => motion.cancel();
	};
</script>

<span class={['place', beside && 'beside']}>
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
	<span class="room">
		{#if gain}
			{#key gain.total}
				<span class="gain" aria-hidden="true" style:--rise="{RISE}px" {@attach float}>
					{kit('kit.gained', { points: gain.points })}
				</span>
			{/key}
		{/if}
	</span>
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

	/* In a game's header, the chip's place spans the room its row leaves it, up to the gap the row
	   keeps before its next control. */
	.beside {
		flex: auto;
	}

	/* That room, after the chip. It's 0 wide before it grows, so that what floats in it never widens
	   the row's points and sends the row's controls to a second line. */
	.beside .room {
		display: flex;
		flex: 1 1 0;
		justify-content: flex-end;
		align-items: flex-start;
		width: 0;
		min-width: 0;
	}

	/* By the chip's end, over its border and 4 px clear of its words, and clear of what's over its
	   row: one line 16 px tall, it starts as far under the row's top as it rises, so that it ends
	   level with that top, never over it. Its auto margin takes what room is left after it. A gain
	   wider than the room leaves none, and an auto margin takes nothing then, so the room's end holds
	   it: it goes back over the chip's end by just what it lacks, never over the row's next control. */
	.beside .gain {
		position: static;
		flex: none;
		margin: var(--rise) auto 0 -6px;
		line-height: 1;
		white-space: nowrap;
	}
</style>
