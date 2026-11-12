<script lang="ts">
	// The game's line as it starts: a notice over the top of its first phase for a few seconds, which
	// adds no time and takes no tap, so the game runs under it from the first second. It shows at
	// once, fades away, and goes at once with less motion.
	import { lessMotion } from './motion';

	let { text }: { text: string } = $props();

	/** How long it stays, in milliseconds, as in the production client. */
	const STAYS_MS = 3500;

	let shown = $state(true);
	let gone = $state(false);

	$effect(() => {
		const timer = setTimeout(() => {
			shown = false;
			if (lessMotion()) gone = true;
		}, STAYS_MS);
		return () => clearTimeout(timer);
	});
</script>

{#if !gone}
	<div class="place">
		<p class={{ line: true, shown }} role="status" ontransitionend={() => (gone = !shown)}>
			{text}
		</p>
	</div>
{/if}

<style>
	.place {
		position: absolute;
		z-index: 2;
		top: var(--ui-space-2);
		right: var(--ui-space-3);
		left: var(--ui-space-3);
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	/* In a notice's look: a sheet, lifted over the game. */
	.line {
		box-sizing: border-box;
		max-width: 460px;
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-text);
		font: var(--ui-text-subheading);
		text-align: center;
		opacity: 0;
		transition: opacity 250ms;
	}

	.line.shown {
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.line {
			transition: none;
		}
	}
</style>
