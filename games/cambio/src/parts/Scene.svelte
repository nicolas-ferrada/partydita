<script lang="ts">
	// One microgame on the square: its drawing from the simulation's state, its star reacting to how
	// it goes, and over it, through its order, its verb and its control's icon, a finger for a tap
	// and a finger in a ring for a hold; through its play, the time left as a bar along the square's
	// foot; and once it ended, a check or a cross in the corner, by its shape and not only its color.
	// It comes in as a TV changing channel, a single sweep of lines that fades within its order, and
	// not at all with less motion asked for.
	import type { Character } from '@partydita/protocol';
	import { FINGER } from '../icons';
	import { CONTROLS } from '../microgames';
	import { poseOf, reactionOf } from '../reaction';
	import type { Shown } from '../runner';
	import Apila from './Apila.svelte';
	import Carril from './Carril.svelte';
	import Cuerda from './Cuerda.svelte';
	import Infla from './Infla.svelte';

	let {
		shown,
		verb,
		side,
		star,
		out,
		turners,
	}: {
		shown: Shown & { readonly scene: NonNullable<Shown['scene']> };
		/** The microgame's one word. */
		verb: string;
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
	const control = $derived(CONTROLS[scene.id]);
	// Holding the button strains only where it blows up a balloon.
	const held = $derived(scene.id === 'infla' && scene.state.held);
	const pose = $derived(poseOf(reactionOf({ out, passed: shown.passed, held }), scene.id));

	/** The channel's sweep, in milliseconds, or the order's whole time where that's shorter. */
	const CHANNEL_MS = 280;
	const channel = $derived(Math.min(CHANNEL_MS, shown.orderMs));
</script>

{#if scene.id === 'infla'}
	<Infla before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'carril'}
	<Carril before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else if scene.id === 'apila'}
	<Apila before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} />
{:else}
	<Cuerda before={scene.before} current={scene.state} alpha={shown.alpha} {star} {pose} {turners} />
{/if}

{#if shown.moment.kind === 'order'}
	<div class="order" aria-hidden="true">
		<!-- Drawn, not written: any text on the stage would be part of its one button's. -->
		<span class="verb" style:font-size="{Math.round(side * 0.14)}px" data-words={verb}></span>
		<svg class={['control', control]} viewBox="0 0 24 24">
			{#if control === 'hold'}
				<circle class="ring" cx="12" cy="6" r="5.5" />
			{/if}
			<path d={FINGER} />
		</svg>
	</div>
{:else if shown.moment.kind === 'play'}
	<div class="time" aria-hidden="true">
		<div class="left" style:transform="scaleX({shown.left})"></div>
	</div>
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
