<script lang="ts">
	// A lobby's foot, always in sight, as the production client's: the host's "Start", the screen's
	// main action, with why the room didn't start under it, and for everyone else, on a card, who
	// starts it. A control of the lobby that
	// the focus moves to scrolls clear of it.
	import type { Snippet } from 'svelte';
	import { keepFocusClear } from './focusClear';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		hosting,
		host,
		onstart,
		disabled = false,
		reason,
	}: {
		kit: KitTranslate;
		/** The player hosts the room: theirs is the start. */
		hosting: boolean;
		/** Who hosts it, by name, or undefined while nobody does. */
		host: string | undefined;
		onstart: () => void;
		/** "Start" can't be pressed now, as while it's on its way. */
		disabled?: boolean;
		/** Why the room didn't start, under "Start". */
		reason?: Snippet;
	} = $props();
</script>

<div class="bar" {@attach keepFocusClear}>
	<div class="column">
		{#if hosting}
			<GameButton {disabled} onclick={onstart}>{kit('kit.start')}</GameButton>
			{@render reason?.()}
		{:else if host !== undefined}
			<p class="waiting">{kit('kit.waitHost', { name: host })}</p>
		{/if}
	</div>
</div>

<style>
	/* Stuck to the foot of what scrolls, over the lobby's end as it passes under it, in the sky's foot,
	   whole, so that a bright control passing under it never shows through. Where the place gives
	   the lobby more height than it takes, as a phone's table does, it takes what's left over it, at
	   the lobby's foot. */
	.bar {
		position: sticky;
		z-index: 1;
		bottom: 0;
		box-sizing: border-box;
		width: 100%;
		margin-top: auto;
		padding: var(--ui-space-3) var(--ui-space-5) var(--ui-space-4);
		border-top: var(--ui-size-divider) solid rgb(var(--ui-text-rgb) / 8%);
		background: var(--ui-sky-bottom);
	}

	@media (max-height: 699px) {
		.bar {
			padding: var(--ui-space-2) var(--ui-space-5);
		}
	}

	/* Its own controls, always in sight, count their scroll area as far up as the padding that
	   keeps the focus clear of it goes (focusClear.ts), so that the focus on them scrolls nothing. */
	.bar :global(*) {
		scroll-margin-top: var(--focus-clear, 0px);
		scroll-margin-bottom: calc(-1 * var(--focus-clear, 0px));
	}

	.column {
		display: flex;
		flex-direction: column;
		max-width: 460px;
		margin: 0 auto;
	}

	.waiting {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		font: var(--ui-text-label);
		text-align: center;
	}
</style>
