<script lang="ts">
	// ¡Clava!: a log turns over the star, the knives it came with stuck in it, and the star stands
	// under it, a knife over its head. A tap throws the knife straight up: it sticks where it lands
	// and turns with the log, the log jolting. One that lands on a knife already there bounces off in
	// a spark and falls beside the star, the log still for a moment. After each throw the next knife
	// grows into the star's hand;
	// a tap before it's there sends it back, so mashing throws nothing. Arrows beside the log show
	// which way it turns, and turn around with it. The knives left stand on the ground beside the
	// star. With less motion asked for, nothing jolts, and the knife that bounced is simply on the
	// ground.
	import type { Character } from '@partydita/protocol';
	import { LOG, STAGE_VIEW, THROWER_FEET, troncoLook } from '../looks';
	import type { Pose } from '../reaction';
	import type { TroncoState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: TroncoState;
		current: TroncoState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(troncoLook(before, current, alpha));
	// The star's drawing is half the stage's units.
	const SIZE = 0.5;
	// A knife's length, tip to handle, and how far a stuck one's tip goes into the log.
	const KNIFE = 34;
	const IN = 8;
	// The knife over the star's head, by its tip, and where a thrown one's tip sticks, under the log.
	const HAND_TIP = THROWER_FEET - 136 * SIZE - 3 - KNIFE;
	const STICK_TIP = LOG.y + LOG.r - IN;
	// The knives left besides the next one, standing on the ground: their size, and how far apart.
	const SPARE = 0.6;
	const SPARE_GAP = 13;
	// Where the knife that bounced off comes to rest on the ground, beside the star.
	const REST = LOG.x + 58;

	// An arrow round the log's right side, clockwise, from 24 degrees over it to 24 under it, and the
	// same round its left side.
	const ARC = LOG.r + 34;
	const arrow = (side: 1 | -1): string => {
		const point = (degrees: number): [number, number] => {
			const angle = (degrees * Math.PI) / 180;
			return [side * ARC * Math.cos(angle), side * ARC * Math.sin(angle)];
		};
		const [fromX, fromY] = point(-24);
		const [toX, toY] = point(24);
		// The head, back along the arc from its end.
		const [backX, backY] = point(15);
		const [outX, outY] = [backX * 1.08, backY * 1.08];
		const [inX, inY] = [backX * 0.92, backY * 0.92];
		const at = (x: number, y: number): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
		return `M${at(fromX, fromY)}A${ARC} ${ARC} 0 0 1 ${at(toX, toY)}M${at(outX, outY)}L${at(toX, toY)}L${at(inX, inY)}`;
	};
	const ARROWS = `${arrow(1)}${arrow(-1)}`;

	// Where a knife's tip arrived as it bounced off, round the log, and how far that is from where it
	// comes to rest.
	const bounce = $derived.by(() => {
		if (look.bounced === null) return null;
		const angle = (look.bounced * Math.PI) / 180;
		const x = LOG.x - (LOG.r - IN) * Math.sin(angle);
		const y = LOG.y + (LOG.r - IN) * Math.cos(angle);
		return { x, y, back: x - REST, rise: y - (THROWER_FEET - 4) };
	});
	// A spark's points around its middle.
	const SPARK = Array.from({ length: 12 }, (_, k) => {
		const angle = (Math.PI * 2 * k) / 12;
		const r = k % 2 === 0 ? 11 : 4.5;
		return `${(r * Math.cos(angle)).toFixed(1)},${(r * Math.sin(angle)).toFixed(1)}`;
	}).join(' ');
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet knife(own: boolean)}
		<!-- A knife pointing up from its tip, at 0: its blade, its guard and its handle. -->
		<path class="ink blade" d="M0 0L3.5 7V18H-3.5V7Z" stroke-width="2" />
		<rect class="ink guard" x="-6" y="18" width="12" height="3.5" rx="1.5" stroke-width="2" />
		<rect
			class={['ink', own ? 'own' : 'came']}
			x="-3"
			y="21.5"
			width="6"
			height={KNIFE - 21.5}
			rx="2.5"
			stroke-width="2"
		/>
	{/snippet}
	<rect class="ground" x="0" y={THROWER_FEET} width="360" height={300 - THROWER_FEET} />
	{#each { length: Math.max(0, look.left - 1) }, j (j)}
		<g transform="translate({24 + j * SPARE_GAP} {THROWER_FEET - KNIFE * SPARE}) scale({SPARE})">
			{@render knife(true)}
		</g>
	{/each}
	{#if star !== null}
		<g transform="translate({LOG.x - 60 * SIZE} {THROWER_FEET - 136 * SIZE}) scale({SIZE})">
			<Star character={star} {pose} />
		</g>
	{/if}
	{#key look.knives.length}
		<g class="thud">
			{#each look.knives as { k, angle, own } (k)}
				<!-- Behind the log, its tip in it. -->
				<g transform="rotate({angle} {LOG.x} {LOG.y}) translate({LOG.x} {STICK_TIP})">
					{@render knife(own)}
				</g>
			{/each}
			<circle class="ink log" cx={LOG.x} cy={LOG.y} r={LOG.r} stroke-width="3" />
			<g transform="rotate({look.turn} {LOG.x} {LOG.y})">
				<circle class="grain" cx={LOG.x} cy={LOG.y} r={LOG.r * 0.66} />
				<circle class="grain" cx={LOG.x} cy={LOG.y} r={LOG.r * 0.34} />
				<path
					class="grain"
					d="M{LOG.x} {LOG.y + LOG.r * 0.42}V{LOG.y + LOG.r * 0.86}M{LOG.x - LOG.r * 0.5} {LOG.y -
						LOG.r * 0.5}L{LOG.x - LOG.r * 0.28} {LOG.y - LOG.r * 0.28}"
				/>
				<ellipse
					class="knot"
					cx={LOG.x + LOG.r * 0.5}
					cy={LOG.y - LOG.r * 0.16}
					rx={LOG.r * 0.1}
					ry={LOG.r * 0.07}
				/>
			</g>
		</g>
	{/key}
	<g transform="translate({LOG.x} {LOG.y}) scale({look.dir} 1)">
		<path class="arrows" d={ARROWS} />
	</g>
	{#if look.flying !== null}
		<g transform="translate({LOG.x} {HAND_TIP + (STICK_TIP - HAND_TIP) * look.flying})">
			{@render knife(true)}
		</g>
	{/if}
	{#if look.hand > 0}
		<!-- Growing into the hand, from its handle. -->
		<g transform="translate({LOG.x} {HAND_TIP + KNIFE}) scale({look.hand}) translate(0 {-KNIFE})">
			{@render knife(true)}
		</g>
	{/if}
	{#if bounce !== null}
		<polygon class="ink spark" points={SPARK} transform="translate({bounce.x} {bounce.y})" />
		<g transform="translate({REST} {THROWER_FEET - 4})">
			<g class="bounced" style:--back="{bounce.back}px" style:--rise="{bounce.rise}px">
				<g transform="rotate(100) translate(0 {-KNIFE / 2})">{@render knife(true)}</g>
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

	.ground {
		fill: var(--ui-sunken);
	}

	.blade {
		fill: var(--ui-prop-cream);
	}

	.guard,
	.came {
		fill: var(--ui-prop-ink);
	}

	.own {
		fill: var(--kit-sky);
	}

	.log {
		fill: var(--ui-prop-wood);
	}

	.grain {
		fill: none;
		stroke: rgb(var(--ui-prop-ink-rgb) / 30%);
		stroke-width: 2;
		stroke-linecap: round;
	}

	.knot {
		fill: rgb(var(--ui-prop-ink-rgb) / 30%);
	}

	.arrows {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 3.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.85;
	}

	.spark {
		fill: var(--kit-yellow);
		stroke-width: 1.5;
	}

	@media (prefers-reduced-motion: no-preference) {
		.thud {
			animation: thud 0.14s ease-out;
		}

		.bounced {
			animation: bounced 0.5s ease-in;
		}
	}

	/* The log jolts up as a knife sticks in it. */
	@keyframes thud {
		50% {
			transform: translateY(-3px);
		}
	}

	/* From where it hit, off the log, spinning down to the ground beside the star. */
	@keyframes bounced {
		from {
			transform: translate(var(--back), var(--rise)) rotate(-100deg);
		}

		40% {
			transform: translate(calc(var(--back) * 0.5), calc(var(--rise) * 0.9)) rotate(160deg);
		}
	}
</style>
