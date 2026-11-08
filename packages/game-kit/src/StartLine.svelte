<script lang="ts">
	// The game's line as it starts: a sign over the top of its first phase for a few seconds, which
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
		top: 6px;
		right: 12px;
		left: 12px;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	.line {
		box-sizing: border-box;
		max-width: 460px;
		margin: 0;
		padding: 12px 16px;
		border: 2px solid var(--kit-yellow);
		border-radius: 16px;
		background: rgb(var(--kit-top-rgb) / 96%);
		box-shadow: 0 4px 12px rgb(0 0 0 / 38%);
		font-size: 17px;
		font-weight: 800;
		line-height: 1.25;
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
