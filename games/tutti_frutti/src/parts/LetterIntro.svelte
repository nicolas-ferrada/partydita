<script lang="ts">
	// The round's letter as its writing opens, as the production client shows it alone for a moment:
	// "The letter is" over the letter, big and yellow, in the middle of the phase's room, falling in
	// from above as it turns straight, and bouncing as it lands. Still, with less motion.
	let { letter, intro }: { letter: string; intro: string } = $props();

	// As tall as what scrolls the phase, whatever its size, so that it shows in its middle.
	const fill = (node: HTMLElement): (() => void) | undefined => {
		const view = node.ownerDocument.defaultView;
		let room: HTMLElement | null = node.parentElement;
		while (room && view && !/auto|scroll/.test(view.getComputedStyle(room).overflowY)) {
			room = room.parentElement;
		}
		if (!room || !view || typeof ResizeObserver === 'undefined') return undefined;
		const scroller = room;
		const size = (): void => {
			const style = view.getComputedStyle(scroller);
			const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
			node.style.minHeight = `${Math.max(0, scroller.clientHeight - padding)}px`;
		};
		const watch = new ResizeObserver(size);
		watch.observe(scroller);
		size();
		return () => watch.disconnect();
	};
</script>

<div class="intro" {@attach fill}>
	<div class="fall">
		<p class="is">{intro}</p>
		<p class="letter">{letter}</p>
	</div>
</div>

<style>
	.intro {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.fall {
		display: flex;
		flex-direction: column;
		align-items: center;
		animation: fall 900ms both;
	}

	p {
		margin: 0;
	}

	.is {
		font-size: 20px;
		font-weight: 700;
	}

	.letter {
		color: var(--kit-yellow);
		font-size: 120px;
		font-weight: 900;
		line-height: 1.17;
	}

	/* The production client's bounce: it falls 220px, then bounces three times, each lower, each rise
	   easing out and each fall easing in, tilted by as much as it's off the ground, so that it lands
	   straight. */
	@keyframes fall {
		0% {
			transform: translateY(-220px) rotate(-20.05deg);
			animation-timing-function: cubic-bezier(0.55, 0.085, 0.68, 0.53);
		}
		36.36% {
			transform: none;
			animation-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
		}
		54.55% {
			transform: translateY(-55px) rotate(-5.01deg);
			animation-timing-function: cubic-bezier(0.55, 0.085, 0.68, 0.53);
		}
		72.73% {
			transform: none;
			animation-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
		}
		81.82% {
			transform: translateY(-13.75px) rotate(-1.25deg);
			animation-timing-function: cubic-bezier(0.55, 0.085, 0.68, 0.53);
		}
		90.91% {
			transform: none;
			animation-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
		}
		95.45% {
			transform: translateY(-3.44px) rotate(-0.31deg);
			animation-timing-function: cubic-bezier(0.55, 0.085, 0.68, 0.53);
		}
		100% {
			transform: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fall {
			animation: none;
		}
	}
</style>
