<script lang="ts">
	// A public room's last seconds in the plaza, big, in a disc a little over the screen's middle: 3,
	// 2, 1, then "Go!" until the room starts the game, each second popping in but with less motion.
	// For the eyes alone, and no press. Its own chunk, which loads as a room starts counting, so that
	// the first screen doesn't carry it.
	let {
		last,
		text,
	}: {
		/** The second it shows, or "Go!" once the time is up. */
		last: number | 'go';
		/** What the disc says: the second, or "Go!" in the language on screen. */
		text: string | number;
	} = $props();
</script>

<div class="last" aria-hidden="true">
	{#key last}
		<span class={{ big: true, go: last === 'go' }}>{text}</span>
	{/key}
</div>

<style>
	/* Its last seconds over the whole screen, a little over its middle: the disc alone takes the
	   plaza's room, for those seconds alone, and no press. */
	.last {
		position: fixed;
		inset: 0 0 20% 0;
		display: grid;
		place-items: center;
		pointer-events: none;
	}

	/* Its own size, as a game's big countdown has: a disc on the surface tone, lifted, the seconds in
	   the primary, readable on the narrowest phone at a glance. */
	.big {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: 128px;
		height: 128px;
		border-radius: 50%;
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-primary);
		font: var(--ui-text-display);
		font-size: 72px;
		font-variant-numeric: tabular-nums;
		animation: pop 300ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
	}

	/* "Go!" in a size its words fit the disc at, in every language. */
	.go {
		font-size: 36px;
	}

	/* Each second pops in, from bigger and clear. */
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(1.4);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.big {
			animation: none;
		}
	}
</style>
