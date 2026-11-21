<script lang="ts">
	// The call that the turn has become the player's, over the middle of what it's laid on, as the game
	// lays it over who plays when, or over the header: big, in the pink game-kit marks whose turn it is
	// with, beating in, then gone after a moment. It's drawn over what's under it, never moving it, and
	// takes no tap and no focus. A screen reader hears it once, as it comes. With less motion, it shows
	// at once and goes at once.
	import { Pop } from '@partydita/game-kit';

	let {
		turn,
		words,
	}: {
		/** The turn it calls, as the view counts turns across the game: each one shows it anew. */
		turn: number | null;
		/** What it says, or null for no call. */
		words: string | null;
	} = $props();
</script>

<!-- The place stays, empty between calls, so that a screen reader hears each one as it comes. -->
<div class="place" role="status">
	{#if turn !== null && words !== null}
		{#key turn}
			<div class="call">
				<Pop trigger={turn} to={1.15} duration={480}>
					<p class="words">{words}</p>
				</Pop>
			</div>
		{/key}
	{/if}
</div>

<style>
	/* Over what it's laid on, in its middle, as wide as it needs and no wider than it: taller than
	   that, it goes past it as far over it as under it. */
	.place {
		position: absolute;
		z-index: 1;
		top: 50%;
		right: 0;
		left: 0;
		display: flex;
		justify-content: center;
		transform: translateY(-50%);
		pointer-events: none;
	}

	/* A moment in sight, then gone, out of the way of everything under it. */
	.call {
		max-width: 100%;
		animation: gone 240ms ease-in 1400ms forwards;
	}

	@keyframes gone {
		to {
			opacity: 0;
			visibility: hidden;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.call {
			animation: gone 0ms 1640ms forwards;
		}
	}

	.words {
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-6);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-ink);
		font: var(--ui-text-display);
		text-align: center;
	}
</style>
