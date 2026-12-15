<script lang="ts">
	// ¡Infla!: the star on a foot pump, its hose running to the balloon, which swells as the button
	// goes down and grows while it's held toward the dashed outline and the good zone around it. While
	// it's held, the star hops on the pump, straining, and the pump squashes under it; let go, it
	// stands still. A balloon let go in the zone flies off, and the next comes, half blown up past the
	// goal; popped, it bursts; let go short, as a tap does, it sags back down onto its mouth, limp, far
	// from the outline it needed. With less motion asked for, nothing hops or flies, and a balloon let
	// go short is limp at once.
	import type { Character } from '@partydita/protocol';
	import { balloonAt, inflaLook, MOUTH, STAGE_VIEW, type Ellipse } from '../looks';
	import type { Pose } from '../reaction';
	import type { InflaState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: InflaState;
		current: InflaState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(inflaLook(before, current, alpha));
	const pumping = $derived(look.held && !look.popped);
	// The last balloon done, as it was let go, to fly off: the next starts small at once. Each frame
	// keeps the one before's size, since the simulation keeps none but the balloon being played's.
	type Flown = { readonly n: number; readonly scale: number };
	let seen: { done: number; scale: number; flown: Flown | null } = {
		done: 0,
		scale: 0,
		flown: null,
	};
	const flown = $derived.by((): Flown | null => {
		const { done, scale } = look;
		const now = done > seen.done ? { n: seen.done, scale: seen.scale } : seen.flown;
		seen = { done, scale, flown: now };
		return now;
	});
	// The last one's still the balloon being drawn: it flies off where it is.
	const gone = $derived(look.done === look.count);

	/** A balloon scaled from its mouth. */
	const grown = (scale: number): string =>
		`translate(${MOUTH.x} ${MOUTH.y}) scale(${scale}) translate(${-MOUTH.x} ${-MOUTH.y})`;
	const ellipse = ({ cx, cy, rx, ry }: Ellipse): string =>
		`M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
	const outline = $derived(balloonAt(look.target));
	const band = $derived(`${ellipse(balloonAt(look.high))}${ellipse(balloonAt(look.low))}`);
	// A burst's points around the balloon's middle, as it pops.
	const burst = $derived.by(() => {
		const { cx, cy, rx } = balloonAt(look.scale);
		const points: string[] = [];
		for (let k = 0; k < 16; k += 1) {
			const angle = (Math.PI * 2 * k) / 16;
			const r = rx * (k % 2 === 0 ? 1.15 : 0.55);
			points.push(`${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`);
		}
		return points.join(' ');
	});
</script>

{#snippet balloon(scale: number)}
	<g transform={grown(scale)}>
		<path class="ink rubber" d="M262 182L255 192H269Z" stroke-width="2.5" />
		<ellipse class="ink rubber" cx="262" cy="128" rx="46" ry="54" stroke-width="3" />
		<ellipse class="shine" cx="246" cy="104" rx="8" ry="14" transform="rotate(25 246 104)" />
	</g>
{/snippet}

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	<rect class="ground" x="0" y="250" width="360" height="50" />
	<!-- The good zone, and the outline to let go on. -->
	<path class="band" d={band} fill-rule="evenodd" />
	<ellipse class="outline" cx={outline.cx} cy={outline.cy} rx={outline.rx} ry={outline.ry} />
	<path class="hose" d="M160 240C205 248 250 238 262 188" />
	{#if flown !== null && flown.n < look.done && !gone}
		{#key flown.n}
			<g class="fly flown">{@render balloon(flown.scale)}</g>
		{/key}
	{/if}
	{#if look.popped}
		<polygon class="ink burst" points={burst} stroke-width="3" />
	{:else if look.flat}
		<g class="sag">{@render balloon(look.scale)}</g>
	{:else}
		<g class={[gone && 'fly']}>{@render balloon(look.scale)}</g>
	{/if}
	<g class={['pump', pumping && 'pumping']}>
		<rect class="ink" x="70" y="228" width="90" height="22" rx="5" stroke-width="3" />
		<path class="grooves" d="M88 232V246M106 232V246M124 232V246M142 232V246" />
	</g>
	{#if star !== null}
		<g transform="translate(67 122) scale(0.8)">
			<g class={['pumper', pumping && 'pumping']}>
				<Star character={star} {pose} />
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

	.band {
		fill: var(--kit-mint);
		opacity: 0.35;
	}

	.outline {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-opacity: 0.55;
		stroke-width: 3;
		stroke-dasharray: 8 8;
	}

	.hose {
		fill: none;
		stroke: var(--kit-sky);
		stroke-width: 6;
		stroke-linecap: round;
	}

	.rubber {
		fill: var(--kit-orange);
	}

	.shine {
		fill: var(--ui-prop-cream);
		opacity: 0.5;
	}

	.burst {
		fill: var(--kit-yellow);
	}

	.pump rect {
		fill: var(--kit-yellow);
	}

	.grooves {
		stroke: var(--ui-prop-ink);
		stroke-width: 2;
		stroke-opacity: 0.5;
	}

	.pump,
	.pumper,
	.sag {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	/* Let go short: limp, flattened onto its mouth. */
	.sag {
		transform: scale(1.15, 0.3);
	}

	/* A hop on the pump every half second, its feet squashing it as they come down. */
	@media (prefers-reduced-motion: no-preference) {
		.pumper.pumping {
			animation: pump 0.5s infinite;
		}

		.pump.pumping {
			animation: squash 0.5s infinite;
		}

		/* A balloon let go in the zone holds a moment, then floats up out of sight. */
		.fly {
			animation: fly 1.6s forwards;
		}

		/* One let go short loses its air: it shrinks back, wobbling, and slumps onto its mouth. */
		.sag {
			animation: sag 0.6s ease-in;
		}
	}

	/* With less motion, a balloon done before the last one just goes, as the next comes. */
	@media (prefers-reduced-motion: reduce) {
		.flown {
			display: none;
		}
	}

	@keyframes pump {
		0%,
		100% {
			transform: translateY(9px) scale(1.12, 0.86);
		}

		50% {
			transform: translateY(-20px) scale(0.92, 1.1);
		}
	}

	@keyframes squash {
		0%,
		100% {
			transform: scaleY(0.55);
		}

		50% {
			transform: none;
		}
	}

	@keyframes sag {
		from {
			transform: none;
		}

		35% {
			transform: scale(0.8, 0.85);
		}

		65% {
			transform: scale(1.05, 0.5);
		}
	}

	@keyframes fly {
		0%,
		64% {
			transform: none;
			opacity: 1;
		}

		100% {
			transform: translateY(-90px);
			opacity: 0;
		}
	}
</style>
