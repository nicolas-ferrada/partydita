<script lang="ts">
	// ¡Suelta!: a crane over a building site carries a crate back and forth on its cable, high above
	// a base on the ground, and the star below holds the crane's remote. A tap presses its button: the
	// crate falls straight down, faster and faster, onto the base or the crate on top of the tower,
	// which is as wide as it. What overhangs the crate below is cut off and falls to the ground beside
	// the tower, and the next crate is as narrow as what stayed. One that lands right on the middle
	// isn't cut: it glows, and a note rises over it, higher with each one in a row. Landed, the trolley
	// goes back for the next one at the other end. One with too little of it over the crate below
	// tumbles down beside the tower, and another comes a moment later. At level 3 the tower sways, more
	// at the top. With less motion
	// asked for, what was cut off and the crate that fell are simply on the ground, the second tipped
	// over, and the note stays still.
	import type { Character } from '@partydita/protocol';
	import {
		APILA_BASE,
		APILA_GROUND,
		apilaLook,
		BOX_HEIGHT,
		boxTop,
		HANG_TOP,
		STAGE_VIEW,
	} from '../looks';
	import type { Pose } from '../reaction';
	import type { ApilaState } from '../sim';
	import Note from './Note.svelte';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: ApilaState;
		current: ApilaState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(apilaLook(before, current, alpha));
	// The jib's underside, the trolley under it, and the hook at the cable's end.
	const JIB = -34;
	const HOOK = 10;
	// How far the glow reaches past a crate.
	const GLOW = 5;
	const top = $derived(look.tower[look.tower.length - 1] ?? null);
	const fell = $derived.by(() => {
		if (look.fell === null) return null;
		const { x, y, rest, side } = look.fell;
		return { turn: side * 24, back: x - rest, rise: y + BOX_HEIGHT - APILA_GROUND };
	});
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet crate(x: number, bottom: number, width: number)}
		<!-- A crate drawn from its bottom middle. -->
		<g transform="translate({x - width / 2} {bottom - BOX_HEIGHT})">
			<rect class="ink crate" {width} height={BOX_HEIGHT} rx="2.5" stroke-width="2.5" />
			<path class="planks" d="M3 10H{Math.max(3, width - 3)}M3 20H{Math.max(3, width - 3)}" />
		</g>
	{/snippet}
	<rect class="ground" x="0" y={APILA_GROUND} width="360" height={300 - APILA_GROUND} />
	<!-- The crane: its mast at the side, its jib across the top. -->
	<rect class="ink steel" x="330" y="-46" width="16" height="296" stroke-width="2.5" />
	<path
		class="lattice"
		d="M330 -30L346 -6L330 18L346 42L330 66L346 90L330 114L346 138L330 162L346 186L330 210L346 234"
	/>
	<rect class="ink steel" x="30" y="-46" width="316" height="12" stroke-width="2.5" />
	<path
		class="lattice"
		d="M38 -46L50 -34L62 -46L74 -34L86 -46L98 -34L110 -46L122 -34L134 -46L146 -34L158 -46L170 -34L182 -46L194 -34L206 -46L218 -34L230 -46L242 -34L254 -46L266 -34L278 -46L290 -34L302 -46L314 -34L326 -46"
	/>
	<path class="cable" d="M{look.trolley} {JIB + 8}V{HOOK}" />
	<rect
		class="ink trolley"
		x={look.trolley - 12}
		y={JIB}
		width="24"
		height="9"
		rx="2"
		stroke-width="2.5"
	/>
	<path class="ink hook" d="M{look.trolley - 5} {HOOK}H{look.trolley + 5}" stroke-width="4" />
	{#if look.box !== null && look.box.y === HANG_TOP}
		<path
			class="cable"
			d="M{look.trolley} {HOOK}L{look.box.x -
				look.box.width * 0.35} {HANG_TOP}M{look.trolley} {HOOK}L{look.box.x +
				look.box.width * 0.35} {HANG_TOP}"
		/>
	{/if}
	{#if look.cut !== null}
		<!-- What was cut off, behind the tower: it falls from where it was to the ground beside it. -->
		{#key look.tower.length}
			<g transform="translate({look.cut.x} {APILA_GROUND})">
				<g class="cut" style:--drop="{look.cut.drop}px">
					{@render crate(0, 0, look.cut.width)}
				</g>
			</g>
		{/key}
	{/if}
	<rect
		class="ink base"
		x={APILA_BASE - look.base / 2}
		y={boxTop(0)}
		width={look.base}
		height={APILA_GROUND - boxTop(0)}
		rx="2"
		stroke-width="2.5"
	/>
	{#if top !== null && look.streak > 0}
		<!-- The perfect on top glows. -->
		<rect
			class="glow"
			x={top.x - top.width / 2 - GLOW}
			y={boxTop(look.tower.length) - GLOW}
			width={top.width + 2 * GLOW}
			height={BOX_HEIGHT + 2 * GLOW}
			rx={GLOW + 2.5}
		/>
	{/if}
	{#each look.tower as { x, width }, j (j)}
		{@render crate(x, boxTop(j), width)}
	{/each}
	{#if top !== null && look.streak > 0}
		{#key look.tower.length}
			<Note x={top.x + top.width / 2} y={boxTop(look.tower.length) - 4} streak={look.streak} />
		{/key}
	{/if}
	{#if look.box !== null}
		{@render crate(look.box.x, look.box.y + BOX_HEIGHT, look.box.width)}
	{/if}
	{#if look.fell !== null && fell !== null}
		<g transform="translate({look.fell.rest} {APILA_GROUND})">
			<g
				class="tumble"
				style:transform="rotate({fell.turn}deg)"
				style:--back="{fell.back}px"
				style:--rise="{fell.rise}px"
			>
				{@render crate(0, 0, look.fell.width)}
			</g>
		</g>
	{/if}
	{#if star !== null}
		<g transform="translate(-6 176) scale(0.55)">
			<Star character={star} {pose} />
		</g>
		<!-- The crane's remote in its hand, the button down while the crate falls. -->
		<g transform="translate(46 217)">
			<path class="antenna" d="M5 0V-12" />
			<rect class="ink remote" x="0" y="0" width="11" height="17" rx="2.5" stroke-width="2" />
			<circle class={['button', look.pressed && 'pressed']} cx="5.5" cy="6" r="3" />
		</g>
	{/if}
</svg>

<style>
	.scene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.ink {
		stroke: var(--ui-prop-ink);
		stroke-linejoin: round;
	}

	.ground {
		fill: var(--ui-sunken);
	}

	.steel {
		fill: var(--kit-yellow);
	}

	.lattice {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-opacity: 0.45;
		stroke-width: 2;
		stroke-linejoin: round;
	}

	.trolley {
		fill: var(--ui-prop-cream);
	}

	.cable {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-width: 2;
	}

	.hook {
		stroke-linecap: round;
	}

	.base {
		fill: var(--ui-prop-cream);
	}

	.crate {
		fill: var(--ui-prop-wood);
	}

	.planks {
		stroke: var(--ui-prop-ink);
		stroke-opacity: 0.45;
		stroke-width: 2;
	}

	.antenna {
		stroke: var(--ui-prop-ink);
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	.remote {
		fill: var(--kit-sky);
	}

	.button {
		fill: var(--kit-red);
		stroke: var(--ui-prop-ink);
		stroke-width: 1.5;
	}

	.button.pressed {
		fill: var(--kit-yellow);
		transform: translateY(1.5px);
	}

	.glow {
		fill: var(--kit-yellow);
		opacity: 0.75;
	}

	@media (prefers-reduced-motion: no-preference) {
		.tumble {
			animation: tumble 0.4s ease-in;
		}

		.cut {
			animation: cut 0.35s ease-in;
		}
	}

	/* From where it was cut off down to the ground, faster and faster. */
	@keyframes cut {
		from {
			transform: translateY(calc(-1 * var(--drop)));
		}
	}

	/* From where it landed, off the tower, down to the ground beside it, tipping as it goes. */
	@keyframes tumble {
		from {
			transform: translate(var(--back), var(--rise)) rotate(0deg);
		}
	}
</style>
