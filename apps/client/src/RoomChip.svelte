<script lang="ts">
	// The room's chip, at the top of the plaza while the player is in a room, which opens Friends:
	// the online dot while the room has them, and "Room KMRT · 4", its code and how many are in it,
	// or its code alone until the room says. On the surface tone, lifted, a finger's height, as what
	// floats over the plaza.
	import type { I18n } from '@partydita/ui';

	let {
		i18n,
		code,
		count,
		online,
		open,
		onclick,
	}: {
		i18n: I18n;
		/** The room's code. */
		code: string;
		/** How many are in the room, once the room has said. */
		count: number | undefined;
		/** Whether the room has the player now, rather than getting them in or back. */
		online: boolean;
		/** Whether Friends is open. */
		open: boolean;
		onclick: () => void;
	} = $props();
</script>

<button type="button" class="chip" aria-haspopup="dialog" aria-expanded={open} {onclick}>
	{#if online}<span class="dot"></span>{/if}
	{count === undefined ? i18n.t('bar.room', { code }) : i18n.t('bar.roomCount', { code, count })}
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

	.dot {
		flex: none;
		width: var(--ui-size-dot);
		height: var(--ui-size-dot);
		border-radius: 50%;
		background: var(--ui-success);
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
