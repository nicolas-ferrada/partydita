<script lang="ts">
	// ¡Brinca!: the star stands on a post in the water, the next post across a gap, in a world that
	// goes on to the right, the stage following it. Its jump charges by itself, the star squashing down
	// and straining, and a dotted arc shows the jump a tap would make now, longer and longer, an arrow
	// over where it lands, which turns green and grows over the next post. A tap leaps it, stretched in
	// the air, and it lands where it lands, its next leap from there. Each post's middle is marked: a
	// landing there is perfect, and its post glows, a note rising over it, higher with each one in a
	// row. A charge too weak to leave its post is a hop in place. Short of the next post or past it, it
	// falls into the water with a splash, and is back on its post a moment later. With less motion asked
	// for, it doesn't squash or stretch, and one that fell is simply in the water.
	import type { Character } from '@partydita/protocol';
	import { JUMPER_AT, POST_TOP, saltoLook, STAGE_VIEW, WATER_Y } from '../looks';
	import type { Pose } from '../reaction';
	import type { SaltoState } from '../sim';
	import Note from './Note.svelte';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: SaltoState;
		current: SaltoState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(saltoLook(before, current, alpha));
	// The star's drawing is half the stage's units.
	const SIZE = 0.5;
	// How far down one who fell sinks, and how far the glow reaches past a post's cap.
	const SINK = WATER_Y - POST_TOP + 36;
	const GLOW = 5;
	const CAP = 10;
	// The arc of the jump a tap would make now, from the star's feet: a curve's middle is half as high
	// as its control point.
	const arc = $derived.by(() => {
		if (look.landing === null) return null;
		const { x, height } = look.landing;
		return `M${JUMPER_AT} ${POST_TOP}Q${(JUMPER_AT + x) / 2} ${POST_TOP - 2 * height} ${x} ${POST_TOP}`;
	});
	const glowing = $derived(
		look.streak > 0 ? (look.platforms.find(({ k }) => k === look.on) ?? null) : null,
	);
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet jumper(character: Character)}
		<g transform="translate({-60 * SIZE} {-136 * SIZE}) scale({SIZE})">
			<Star {character} {pose} />
		</g>
	{/snippet}
	{#if star !== null && look.fell !== null}
		<!-- Under the water's top: it drops in where it landed. -->
		<g transform="translate({look.fell.x} {POST_TOP + SINK})">
			<g class="sink" style:--sink="{SINK}px">{@render jumper(star)}</g>
		</g>
	{/if}
	{#if glowing !== null}
		<!-- A perfect landing's post glows. -->
		<rect
			class="glow"
			x={glowing.x - GLOW}
			y={POST_TOP - GLOW}
			width={glowing.width + 2 * GLOW}
			height={CAP + 2 * GLOW}
			rx={GLOW + 3}
		/>
	{/if}
	{#each look.platforms as { k, x, width, mid } (k)}
		<rect
			class="ink post"
			x={x + 4}
			y={POST_TOP}
			width={Math.max(0, width - 8)}
			height={310 - POST_TOP}
			stroke-width="3"
		/>
		<rect class="ink cap" {x} y={POST_TOP} {width} height={CAP} rx="3" stroke-width="3" />
		<!-- Its middle, where a landing is perfect. -->
		<rect
			class="middle"
			x={mid - Math.max(4, look.perfect) / 2}
			y={POST_TOP + 3}
			width={Math.max(4, look.perfect)}
			height={CAP - 6}
			rx="1.5"
		/>
	{/each}
	<rect class="water" x="0" y={WATER_Y} width="360" height={300 - WATER_Y} />
	<path
		class="wave"
		d="M0 {WATER_Y}q15 -6 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0"
	/>
	{#if star !== null && look.fell !== null}
		<g transform="translate({look.fell.x} {WATER_Y})">
			<ellipse class="splash" rx="26" ry="6" />
		</g>
	{/if}
	{#if glowing !== null}
		{#key look.on}
			<Note x={glowing.x + glowing.width / 2 + 12} y={POST_TOP - 30} streak={look.streak} />
		{/key}
	{/if}
	{#if star !== null && look.fell === null}
		<g transform="translate({JUMPER_AT} {POST_TOP - look.lift})">
			<g class="jumper" style:transform="scale({look.squash.x}, {look.squash.y})">
				{@render jumper(star)}
			</g>
		</g>
	{/if}
	{#if look.landing !== null}
		<path class="arc" d={arc} />
		<g
			transform="translate({look.landing.x} {POST_TOP - 3}) scale({look.landing.reaches ? 1.3 : 1})"
		>
			<path
				class={['ink', 'landing', look.landing.reaches && 'reaches']}
				d="M0 0L-10 -15H10Z"
				stroke-width="2.5"
			/>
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

	.post {
		fill: var(--ui-prop-wood);
	}

	.cap {
		fill: var(--ui-prop-cream);
	}

	.middle {
		fill: var(--kit-mint);
	}

	.glow {
		fill: var(--kit-yellow);
		opacity: 0.75;
	}

	.water {
		fill: var(--kit-sky);
		opacity: 0.85;
	}

	.wave {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 2.5;
		stroke-linecap: round;
		opacity: 0.7;
	}

	/* The jump a tap would make now: dots along its arc, and an arrow over where it lands. */
	.arc {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-dasharray: 0 11;
	}

	.landing {
		fill: var(--ui-prop-cream);
	}

	.reaches {
		fill: var(--kit-mint);
	}

	.splash {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 3;
	}

	.jumper {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.sink {
			animation: sink 0.45s ease-in;
		}

		.splash {
			animation: splash 0.6s ease-out;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.jumper {
			transform: none !important;
		}
	}

	/* From the posts' top, where it landed, down into the water. */
	@keyframes sink {
		from {
			transform: translateY(calc(-1 * var(--sink)));
		}
	}

	/* A ring that spreads on the water as it drops in. */
	@keyframes splash {
		from {
			opacity: 0;
			transform: scale(0.3);
		}
	}
</style>
