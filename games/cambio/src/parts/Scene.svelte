<script lang="ts">
	// One microgame on the square: its drawing from the simulation's state, its star reacting to how
	// it goes, and over it, its goal's mark, with the points past it as they come; through its order,
	// its verb and its control's finger, in the same place and at the same size for both: a tap's
	// taps twice, and a hold's presses down as a ring fills around it, or with less motion asked for,
	// a hold's shows down in its full ring, and a tap's up, with none; through its play, the time left
	// as a bar along the square's foot, which burns as a fuse in the last beats before the change, red
	// with a spark at its end; and once it ended, a check or a cross in the corner, by its shape and
	// not only its color, and where the run ended on a miss past the goal, that no heart was lost. It
	// comes in as a TV changing channel, a single sweep of lines that fades within its order, and not
	// at all with less motion asked for.
	import type { GameTranslate } from '@partydita/game-kit';
	import { lessMotion } from '@partydita/game-kit/motion';
	import type { Character } from '@partydita/protocol';
	import { FINGER } from '../icons';
	import { VERBS } from '../microgames';
	import { orderLook } from '../order';
	import { poseOf, reactionOf } from '../reaction';
	import type { Run } from '../run';
	import type { Shown } from '../runner';
	import { MICROGAME } from '../sim';
	import type { en } from '../texts/en';
	import Apila from './Apila.svelte';
	import Carril from './Carril.svelte';
	import Cuerda from './Cuerda.svelte';
	import Infla from './Infla.svelte';
	import Puente from './Puente.svelte';
	import Salto from './Salto.svelte';
	import Tally from './Tally.svelte';
	import Tronco from './Tronco.svelte';

	let {
		shown,
		t,
		side,
		star,
		out,
		turners,
	}: {
		shown: Shown & { readonly scene: NonNullable<Shown['scene']>; readonly run: Run };
		t: GameTranslate<typeof en>;
		/** The square's side, in CSS pixels. */
		side: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		/** The star is the player, out of the game. */
		out: boolean;
		/** What La cuerda's turners wear, or null for a post. */
		turners: readonly [Character | null, Character | null];
	} = $props();

	const scene = $derived(shown.scene);
	const run = $derived(shown.run);
	const control = $derived(MICROGAME[scene.id].control);
	// Read as the microgame comes: each one's scene is its own.
	const still = lessMotion();
	const cue = $derived(orderLook(control, shown.orderAt, still));
	// Holding the button strains where holding plays: blowing up a balloon, growing a stick, charging
	// a jump.
	const held = $derived('held' in scene.state && scene.state.held);
	const pose = $derived(
		poseOf(reactionOf({ out, passed: shown.passed, missed: run.missed, held }), scene.id),
	);
	const points = $derived(run.extra > 0 ? t('extra', { count: run.extra }) : null);
	// A miss past the goal ends the run alone: the microgame is passed, and no heart is lost.
	const kept = $derived(shown.passed === true && run.missed);

	/** The channel's sweep, in milliseconds, or the order's whole time where that's shorter. */
	const CHANNEL_MS = 280;
	const channel = $derived(Math.min(CHANNEL_MS, shown.orderMs));

	// The hold's ring, round the fingertip as the finger presses down, in the icon's 24 units, and
	// how long its stroke is, which fills from the top, clockwise.
	const RING = { x: 11.36, y: 7.25, r: 5.2 } as const;
	const RING_LENGTH = 2 * Math.PI * RING.r;
</script>

{#if scene.id === 'infla'}
	<Infla before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'carril'}
	<Carril before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'apila'}
	<Apila before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'puente'}
	<Puente before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'salto'}
	<Salto before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'tronco'}
	<Tronco before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else}
	<Cuerda before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} {turners} />
{/if}

{#if shown.moment.kind === 'order'}
	<div class="order" aria-hidden="true">
		<!-- Drawn, not written: any text on the stage would be part of its one button's. -->
		<span class="verb" style:font-size="{Math.round(side * 0.14)}px" data-words={t(VERBS[scene.id])}
		></span>
		<svg class={['control', control]} viewBox="0 0 24 24">
			{#if cue.ring !== null}
				<circle
					class="ring"
					cx={RING.x}
					cy={RING.y}
					r={RING.r}
					transform="rotate(-90 {RING.x} {RING.y})"
					stroke-dasharray={RING_LENGTH}
					stroke-dashoffset={RING_LENGTH * (1 - cue.ring)}
				/>
			{/if}
			<path class={['finger', cue.pressed && 'pressed']} d={FINGER} />
		</svg>
	</div>
{:else if shown.moment.kind === 'play'}
	<div class={['time', shown.lit && 'lit']} aria-hidden="true">
		<div class="left" style:transform="scaleX({shown.left})"></div>
		{#if shown.lit}
			<div class="spark" style:transform="translateX({shown.left * side}px)"></div>
		{/if}
	</div>
{/if}

<!-- Over the order too: the order is when the goal is first seen. -->
<Tally {run} {side} {points} />

{#if kept}
	<p class="kept" aria-hidden="true" data-words={t('kept')}></p>
{/if}

{#if shown.passed !== null}
	<svg
		class={['verdict', shown.passed ? 'passed' : 'failed']}
		viewBox="0 0 24 24"
		aria-hidden="true"
	>
		<circle cx="12" cy="12" r="11" />
		{#if shown.passed}
			<path d="M6.5,12.5 L10.5,16.5 L17.5,8" />
		{:else}
			<path d="M7.5,7.5 L16.5,16.5 M16.5,7.5 L7.5,16.5" />
		{/if}
	</svg>
{/if}

<div class="channel" style:--channel="{channel}ms" aria-hidden="true"></div>

<style>
	.order {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4%;
		background: rgb(var(--kit-ink-rgb) / 35%);
		pointer-events: none;
	}

	.verb {
		color: var(--ui-prop-cream);
		font: var(--ui-text-display);
		line-height: 1;
		text-shadow: 0 3px 0 var(--ui-prop-ink);
	}

	.verb::before {
		content: attr(data-words);
	}

	.control {
		width: 22%;
		height: 22%;
		fill: var(--ui-prop-cream);
		filter: drop-shadow(0 2px 0 var(--ui-prop-ink));
	}

	.ring {
		fill: none;
		stroke: var(--kit-yellow);
		stroke-width: 1.6;
	}

	/* A press: the finger goes down into the screen, from its wrist. */
	.finger {
		transform-box: view-box;
		transform-origin: 12px 23px;
	}

	.pressed {
		transform: scale(0.9);
	}

	@media (prefers-reduced-motion: no-preference) {
		.finger {
			transition: transform 40ms ease-out;
		}
	}

	.time {
		position: absolute;
		inset: auto 0 0;
		height: 4%;
		background: rgb(var(--kit-ink-rgb) / 40%);
	}

	.left {
		height: 100%;
		background: var(--kit-yellow);
		transform-origin: left;
	}

	/* The play's last beats: the bar burns down as a fuse, its spark at the end that's left. It
	   changes once, and flashes nothing. */
	.lit .left {
		background: linear-gradient(90deg, var(--kit-red), var(--kit-orange));
	}

	.spark {
		position: absolute;
		top: 50%;
		left: 0;
		width: 0;
		height: 0;
	}

	.spark::before {
		position: absolute;
		top: -9px;
		left: -9px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: radial-gradient(
			var(--ui-prop-cream) 0 25%,
			var(--kit-yellow) 40%,
			rgb(var(--kit-yellow-rgb) / 0%) 70%
		);
		content: '';
	}

	.kept {
		position: absolute;
		inset: auto 6% 20%;
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-2);
		border-radius: var(--ui-radius-notice);
		background: rgb(var(--kit-ink-rgb) / 70%);
		color: var(--ui-prop-cream);
		font: var(--ui-text-subheading);
		text-align: center;
		pointer-events: none;
	}

	.kept::before {
		content: attr(data-words);
	}

	.verdict {
		position: absolute;
		top: 4%;
		right: 4%;
		width: 20%;
		height: 20%;
		stroke: var(--ui-prop-ink);
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.verdict path {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 2.6;
	}

	.passed circle {
		fill: var(--kit-mint);
		stroke-width: 1.2;
	}

	.failed circle {
		fill: var(--kit-red);
		stroke-width: 1.2;
	}

	/* A TV changing channel: a sweep of lines that fades once, as each microgame comes in. */
	.channel {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(
			0deg,
			rgb(var(--kit-ink-rgb) / 70%) 0 2px,
			rgb(var(--ui-prop-cream-rgb) / 25%) 2px 4px
		);
		opacity: 0;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.channel {
			animation: channel var(--channel) ease-out;
		}
	}

	@keyframes channel {
		from {
			opacity: 1;
			transform: scaleY(1);
		}

		to {
			opacity: 0;
			transform: scaleY(0.02);
		}
	}
</style>
