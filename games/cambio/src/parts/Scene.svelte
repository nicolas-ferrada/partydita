<script lang="ts">
	// One microgame on the square: its drawing from the simulation's state, its star reacting to how
	// it goes, and over it, its goal's mark, with the points past it as they come; through its order,
	// its verb and a finger that taps once, or with less motion asked for, keeps still; through its
	// play, the time left as a bar along the square's foot, which burns as a fuse in the last beats
	// before the change, red with a spark at its end, and as a miss costs the microgame, the heart it
	// cost, broken, for the moment the world holds still, or a cross where there are no hearts, while
	// the play goes on; and once it ended, a check or a cross in the corner, by its shape and not only
	// its color. It comes in as a TV changing channel, a single sweep of lines that fades within its
	// order, and not at all with less motion asked for.
	import type { GameTranslate } from '@partydita/game-kit';
	import { lessMotion } from '@partydita/game-kit/motion';
	import type { Character } from '@partydita/protocol';
	import { FINGER, HEART_BROKEN } from '../icons';
	import { VERBS } from '../microgames';
	import { fingerDown } from '../order';
	import { growsIn, poseOf, reactionOf } from '../reaction';
	import type { Run } from '../run';
	import type { Shown } from '../runner';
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
	// Read as the microgame comes: each one's scene is its own.
	const still = lessMotion();
	const pressed = $derived(fingerDown(shown.orderAt, still));
	const pose = $derived(
		poseOf(
			reactionOf({ out, passed: shown.passed, hurt: run.hurt, grows: growsIn(scene) }),
			scene.id,
		),
	);
	const points = $derived(run.extra > 0 ? t('extra', { count: run.extra }) : null);
	// The miss that cost the microgame, its first: what it cost shows while the world holds still.
	const costs = $derived(
		run.missed && run.hurt && shown.misses === 1 && shown.moment.kind === 'play',
	);
	const hearts = $derived(shown.view.mode !== 'zapping');

	/** The channel's sweep, in milliseconds, or the order's whole time where that's shorter. */
	const CHANNEL_MS = 280;
	const channel = $derived(Math.min(CHANNEL_MS, shown.orderMs));

	// The tap's ripple, round the fingertip, in the icon's 24 units.
	const RIPPLE = { x: 11.36, y: 6.5, r: 5.4 } as const;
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
		<svg class="control" viewBox="0 0 24 24">
			{#if pressed}
				<circle class="ripple" cx={RIPPLE.x} cy={RIPPLE.y} r={RIPPLE.r} />
			{/if}
			<path class={['finger', pressed && 'pressed']} d={FINGER} />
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
<Tally {run} {side} {points} {hearts} />

{#if costs}
	<svg class={['cost', hearts ? 'heart' : 'cross']} viewBox="0 0 24 24" aria-hidden="true">
		<path d={hearts ? HEART_BROKEN : 'M6 6L18 18M18 6L6 18'} />
	</svg>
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

	.ripple {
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

	/* What the miss cost, over the middle of the scene, gone as the play goes on. */
	.cost {
		position: absolute;
		top: 24%;
		left: 35%;
		width: 30%;
		height: 30%;
		overflow: visible;
		pointer-events: none;
	}

	.cost path {
		stroke: var(--ui-prop-ink);
		stroke-width: 1.4;
		stroke-linejoin: round;
		paint-order: stroke;
	}

	.cost.heart path {
		fill: var(--kit-red);
	}

	.cost.cross path {
		fill: none;
		stroke: var(--kit-red);
		stroke-width: 4;
		stroke-linecap: round;
		filter: drop-shadow(0 1px 0 var(--ui-prop-ink));
	}

	@media (prefers-reduced-motion: no-preference) {
		.ripple {
			animation: ripple 0.2s ease-out;
		}

		.cost {
			animation: cost 0.6s ease-out forwards;
		}
	}

	@keyframes ripple {
		from {
			opacity: 0;
			transform: scale(0.4);
			transform-origin: 11.36px 6.5px;
		}

		to {
			transform-origin: 11.36px 6.5px;
		}
	}

	/* It pops in, holds, and drops away as the play goes on. */
	@keyframes cost {
		from {
			transform: scale(1.7);
			opacity: 0;
		}

		25%,
		70% {
			transform: none;
			opacity: 1;
		}

		to {
			transform: translateY(40%) rotate(14deg);
			opacity: 0;
		}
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
