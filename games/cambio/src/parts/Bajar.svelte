<script lang="ts">
	// ¡Rompe!: the star stands on a tower of rings that turns, seen a little from above, at the front
	// of the top ring, most of the rings coloured, some black with a coloured gap that turns with the
	// tower. While the button is held, it crouches a moment, winding up, then smashes down feet first,
	// ring after ring breaking under it as the tower goes up past it; let go, it stops where it is. A
	// black ring is gone through only by its gap, which lights up while it's under the star; smashing
	// into its black part knocks the star out on top of it, in a burst. With less motion asked for,
	// the star doesn't squash, stretch or bounce, and nothing flies off a ring it breaks.
	import type { Character } from '@partydita/protocol';
	import { bajarLook, bandOf, faceOf, roundTower, STAGE_VIEW, TOWER, type Arc } from '../looks';
	import type { Pose } from '../reaction';
	import type { BajarState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: BajarState;
		current: BajarState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(bajarLook(before, current, alpha));
	// The star's drawing is half the stage's units.
	const SIZE = 0.5;
	// The coloured rings' colors, down the tower in turn; a black ring's gap is its own.
	const COLORS = ['mint', 'sky', 'pink', 'yellow', 'lilac', 'orange'] as const;
	const colorOf = (i: number): string => COLORS[i % COLORS.length] ?? 'mint';
	// Where the rings are drawn down to, past the square's foot, and the pole's top.
	const FOOT = 310;
	const POLE_TOP = 34;
	// The pole, from its top down to where it comes out of the top ring, round at its foot.
	const POLE_RY = TOWER.pole * (TOWER.ry / TOWER.r);
	const POLE_FOOT = TOWER.feet - TOWER.ry;
	const POLE = `M${TOWER.x - TOWER.pole} ${POLE_TOP}V${POLE_FOOT}A${TOWER.pole} ${POLE_RY} 0 0 0 ${TOWER.x + TOWER.pole} ${POLE_FOOT}V${POLE_TOP}`;
	// A ring's whole front, and its whole top, in two halves.
	const FRONT: Arc = [-Math.PI / 2, Math.PI / 2];
	const faceAll = (front: number): string =>
		`${faceOf(front, [0, Math.PI])}${faceOf(front, [Math.PI, 2 * Math.PI])}`;
	const top = $derived(look.rings[0] ?? null);
	// The seams down the tower's front, from the top ring's top, and across its top, from the pole out.
	const seams = $derived.by(() => {
		if (top === null) return '';
		let path = '';
		for (const angle of look.seams) {
			const [x1, y1] = roundTower(angle, top.top, TOWER.pole / TOWER.r);
			const [x2, y2] = roundTower(angle, top.top);
			path += `M${x1} ${y1}L${x2} ${y2}`;
			if (Math.cos(angle) > 0) path += `V${FOOT}`;
		}
		return path;
	});
	// The pieces of a ring broken, flying off to either side: each one's way and its turn.
	const SHARDS = [
		{ x: -70, y: -26, turn: -200 },
		{ x: -44, y: -50, turn: 160 },
		{ x: 46, y: -46, turn: -150 },
		{ x: 72, y: -22, turn: 210 },
	] as const;
	// A burst's points around the star's feet, as it smashes into a black part.
	const BURST = Array.from({ length: 14 }, (_, k) => {
		const angle = (Math.PI * 2 * k) / 14;
		const r = k % 2 === 0 ? 30 : 13;
		return `${(r * Math.cos(angle)).toFixed(1)},${(0.6 * r * Math.sin(angle)).toFixed(1)}`;
	}).join(' ');
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#each look.rings as { i, top, bottom, black, gap, open } (i)}
		{@const foot = Math.min(bottom, FOOT)}
		<path class={['ring', colorOf(i)]} d={bandOf(top, foot, FRONT)} />
		{#if black !== null}
			<path class="black" d={bandOf(top, foot, black)} />
		{/if}
		{#if open && gap !== null}
			<path class="open" d={bandOf(top, foot, gap)} />
		{/if}
		<path class="ink edge" d={bandOf(top, foot, FRONT)} stroke-width="2.5" />
	{/each}
	{#if top !== null}
		<!-- The top of the ring under the star, all the way round. -->
		<path class={['ring', colorOf(top.i)]} d={faceAll(top.top)} />
		<path class="lit" d={faceAll(top.top)} />
		{#if top.black !== null}
			<path class="black" d={faceOf(top.top, top.black)} />
		{/if}
		{#if top.open && top.gap !== null}
			<path class="open" d={faceOf(top.top, top.gap)} />
		{/if}
	{/if}
	<path class="seams" d={seams} />
	{#if top !== null}
		<path class="ink edge" d={faceAll(top.top)} stroke-width="2.5" />
	{/if}
	<!-- The pole the rings are threaded on, out of the top ring's middle, what was over it broken off. -->
	<path class="ink pole" d={POLE} stroke-width="2.5" />
	<ellipse
		class="ink pole"
		cx={TOWER.x}
		cy={POLE_TOP}
		rx={TOWER.pole}
		ry={POLE_RY}
		stroke-width="2.5"
	/>
	{#if look.at > 0}
		{#key look.at}
			<g transform="translate({TOWER.x} {TOWER.feet})">
				{#each SHARDS as { x, y, turn }, j (j)}
					<rect
						class={['ink', 'shard', colorOf(look.at - 1)]}
						x="-9"
						y="-5"
						width="18"
						height="10"
						rx="2"
						stroke-width="2"
						style:--x="{x}px"
						style:--y="{y}px"
						style:--turn="{turn}deg"
					/>
				{/each}
			</g>
		{/key}
	{/if}
	{#if look.broke}
		<polygon
			class="ink burst"
			points={BURST}
			transform="translate({TOWER.x} {TOWER.feet})"
			stroke-width="2.5"
		/>
	{/if}
	{#if look.smashing}
		<!-- Speed lines over its head, as it goes down. -->
		<path
			class="speed"
			d="M{TOWER.x - 22} {TOWER.feet - 80}v-24M{TOWER.x + 22} {TOWER.feet -
				80}v-24M{TOWER.x} {TOWER.feet - 84}v-28"
		/>
	{/if}
	{#if star !== null}
		<g transform="translate({TOWER.x} {TOWER.feet})">
			<g class={[look.broke && 'bonk']}>
				<g class="smasher" style:transform="scale({look.squash.x}, {look.squash.y})">
					<g transform="translate({-60 * SIZE} {-136 * SIZE}) scale({SIZE})">
						<Star character={star} {pose} />
					</g>
				</g>
			</g>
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

	.pole {
		fill: var(--ui-prop-cream);
	}

	.mint {
		fill: var(--kit-mint);
	}

	.sky {
		fill: var(--kit-sky);
	}

	.pink {
		fill: var(--kit-pink);
	}

	.yellow {
		fill: var(--kit-yellow);
	}

	.lilac {
		fill: var(--kit-lilac);
	}

	.orange {
		fill: var(--kit-orange);
	}

	.black {
		fill: var(--ui-prop-ink);
	}

	/* A top, in the light. */
	.lit {
		fill: rgb(var(--ui-prop-cream-rgb) / 30%);
	}

	.open {
		fill: rgb(var(--ui-prop-cream-rgb) / 50%);
	}

	.seams {
		fill: none;
		stroke: rgb(var(--ui-prop-ink-rgb) / 30%);
		stroke-width: 2;
	}

	.edge {
		fill: none;
	}

	.burst {
		fill: var(--kit-red);
	}

	.speed {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 3;
		stroke-linecap: round;
		opacity: 0.8;
	}

	.smasher {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.shard {
		opacity: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.shard {
			animation: shard 0.4s ease-out;
		}

		.bonk {
			animation: bonk 0.45s ease-out;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.smasher {
			transform: none !important;
		}
	}

	/* A piece of the ring just broken, flying off to its side and fading. */
	@keyframes shard {
		from {
			opacity: 1;
			transform: none;
		}

		to {
			opacity: 0;
			transform: translate(var(--x), var(--y)) rotate(var(--turn));
		}
	}

	/* Knocked back up off the black part, and down onto it again. */
	@keyframes bonk {
		40% {
			transform: translateY(-16px);
		}
	}
</style>
