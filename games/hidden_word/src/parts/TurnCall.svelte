<script lang="ts">
	// The call that the turn has become the player's, over the middle of what it's laid on, as the game
	// lays it over who plays when, or over the header: big, in the pink game-kit marks whose turn it is
	// with, beating in, then gone after a moment. It's drawn over what's under it, never moving it, and
	// takes no tap and no focus. A screen reader hears it once, as it comes. With less motion, it shows
	// at once and goes at once.
	import { Pop } from '@partydita/game-kit';

	/** How long the call shows whole, then how long it fades, in milliseconds. */
	const SHOWS_MS = 1400;
	const FADES_MS = 240;

	let {
		turn,
		words,
	}: {
		/** The turn it calls, as the view counts turns across the game: each one shows it anew. */
		turn: number | null;
		/** What it says, or null for no call. */
		words: string | null;
	} = $props();

	// The turn whose call has had its moment, which then leaves the page, rather than stay on it
	// unseen: a CSS animation starts over wherever its element is drawn anew, as when the game comes
	// back into sight, and waits for a hidden tab to show before it starts, so that the fade alone
	// would show a call again, or long after its turn came.
	let over = $state<number | null>(null);
	$effect(() => {
		const called = turn;
		if (called === null) return;
		const timer = setTimeout(() => (over = called), SHOWS_MS + FADES_MS);
		return () => clearTimeout(timer);
	});
</script>

<!-- The place stays, empty between calls, so that a screen reader hears each one as it comes. -->
<div class="place" role="status">
	{#if turn !== null && words !== null && over !== turn}
		{#key turn}
			<div class="call" style:--shows="{SHOWS_MS}ms" style:--fades="{FADES_MS}ms">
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
		animation: gone var(--fades) ease-in var(--shows) forwards;
	}

	@keyframes gone {
		to {
			opacity: 0;
			visibility: hidden;
		}
	}

	/* It goes at once as it leaves the page. */
	@media (prefers-reduced-motion: reduce) {
		.call {
			animation: none;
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
