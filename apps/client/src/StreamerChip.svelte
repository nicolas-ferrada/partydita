<script lang="ts">
	// The chip that says streamer mode is on, at the start of the screen's bar while it is, which
	// opens streamer mode's sheet: a camera and "Streamer mode", on the surface tone, lifted, a
	// finger's height, as what floats over the plaza. Screen readers hear that the mode is on.
	import { Icon, type I18n } from '@partydita/ui';

	let {
		i18n,
		open,
		onclick,
	}: {
		i18n: I18n;
		/** Whether its sheet is open. */
		open: boolean;
		onclick: () => void;
	} = $props();
</script>

<button
	type="button"
	class="chip"
	aria-label={i18n.t('streamer.on')}
	aria-haspopup="dialog"
	aria-expanded={open}
	{onclick}
>
	<Icon name="camera" small />
	{i18n.t('streamer.chip')}
</button>

<style>
	.chip {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
		height: var(--ui-size-float);
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		font: var(--ui-text-label);
		white-space: nowrap;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.chip :global(svg) {
		color: var(--ui-muted);
	}

	/* Under a mouse, which nothing depends on, its icon turns to the text's color, as a round
	   button's does. */
	@media (hover: hover) {
		.chip:hover :global(svg) {
			color: var(--ui-text);
		}
	}

	.chip:active {
		transform: scale(0.97);
	}

	.chip:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
	}
</style>
