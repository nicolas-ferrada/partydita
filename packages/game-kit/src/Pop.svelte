<script lang="ts">
	// A beat: what it holds grows a little and back as it shows, and again each time `trigger`
	// changes, as a timer's last seconds, a verdict or the impostor's name do in the production
	// client. Never with less motion.
	import { borderHeight } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { popGrowth, roomToPop } from './motion';

	let {
		trigger,
		to = 1.15,
		duration = 420,
		inline = false,
		fill = false,
		within = false,
		children,
	}: {
		/** Each new value beats once. */
		trigger: unknown;
		/** How big it grows, at the beat's middle. */
		to?: number;
		/** In milliseconds. */
		duration?: number;
		/** It sits in a line of text, as wide as what it holds. */
		inline?: boolean;
		/**
		 * It takes its parent's room, as one of two options that share the screen: a column whose
		 * items can take the height in their turn.
		 */
		fill?: boolean;
		/**
		 * Its beat stays within its place, as a card as wide as its column: it leaves free on each
		 * side what the beat grows, and over and under it what the beat grows its height, so that at
		 * the peak it fills its place, whatever holds the place, a phase's own scroll or a phone's
		 * edges, cuts none of it, and nothing beside it, as another card beating at once, draws over
		 * it. Whether it beats or not, so that it's one size with less motion too.
		 */
		within?: boolean;
		children: Snippet;
	} = $props();

	// Rounded up, so that a rounding never takes the peak past its place.
	const room = $derived(within ? `${Math.ceil(roomToPop(to) * 1e5) / 1e3}%` : undefined);

	// Over and under, the room follows what it holds as tall as the browser lays it out, a length CSS
	// has none for: read as the page is laid out, before it's drawn, and as it changes, as a phone
	// turns, never as it beats, which draws it bigger without laying it out again.
	let height = $state(0);
	const over = $derived(within ? `${popGrowth(height, to)}px` : undefined);
</script>

{#key trigger}
	<div
		class={{ pop: true, inline, fill }}
		style:--to={to}
		style:--duration="{duration}ms"
		style:margin-inline={room}
		style:margin-block={over}
		{@attach within && borderHeight((size) => (height = size))}
	>
		{@render children()}
	</div>
{/key}

<style>
	.inline {
		display: inline-block;
	}

	.fill {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}

	/* Up and back as a sine's half turn, each half easing as it goes. */
	.pop {
		animation: pop var(--duration) backwards;
	}

	@keyframes pop {
		0% {
			transform: scale(1);
			animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
		}
		50% {
			transform: scale(var(--to));
			animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
		}
		100% {
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pop {
			animation: none;
		}
	}
</style>
