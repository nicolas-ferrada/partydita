<script lang="ts">
	// A lobby's foot, always in sight, as the production client's: the host's "Start", the screen's
	// main action, with why the room didn't start under it, and for everyone else, on a card, who
	// starts it. A control of the lobby that the focus moves to scrolls clear of it. Where the lobby
	// lets it, Enter and a controller's A press "Start" too with nothing focused, as Play's do in the
	// plaza, and on a computer it shows their hint while the keyboard or a controller is in use. On a
	// computer, it sits at the lobby's bottom right, right under its options, as wide as a column
	// beside the main one.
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
		claimStart,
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
		reason?: Snippet | undefined;
		/**
		 * Lets "Start" take Enter and a controller's A while nothing has the focus, until the function
		 * returned (the lobby's `claimStart`). Without it, they press only what has the focus.
		 */
		claimStart?: ((onStart: () => void) => () => void) | undefined;
	} = $props();

	// Only while the host's "Start" shows and can be pressed.
	$effect(() => {
		if (!hosting || disabled || claimStart === undefined) return;
		return claimStart(() => onstart());
	});
</script>

<div class="bar" {@attach keepFocusClear}>
	<div class="column">
		{#if hosting}
			<GameButton {disabled} onclick={onstart}>
				{kit('kit.start')}
				{#if claimStart}
					<!-- For the eyes: a press, or Enter or A with nothing focused, start it alike. -->
					<span class="keys" aria-hidden="true">
						<kbd class="enter">{kit('bar.keyEnter')}</kbd>
						<kbd class="pad">{kit('bar.keyPad')}</kbd>
					</span>
				{/if}
			</GameButton>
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

	/* On a computer, nothing passes under it: it sits in its own place at the lobby's bottom right,
	   on the sky, as wide as a column beside the main one. */
	:global(html[data-layout='computer']) .bar {
		position: static;
		padding: 0;
		border-top: 0;
		background: none;
	}

	:global(html[data-layout='computer']) .column {
		width: min(100%, var(--ui-size-aside));
		max-width: none;
		margin: 0 0 0 auto;
	}

	/* A key's hint after "Start", as Play's: Enter's while the keyboard is in use and a controller's A
	   while one is, the controller's first, on a computer only; nothing while neither is, as after a
	   tap or a click. */
	.keys,
	.pad {
		display: none;
	}

	:global(html[data-layout='computer'][data-keys]) .keys,
	:global(html[data-layout='computer'][data-gamepad]) .keys {
		display: inline-flex;
		margin-inline-start: var(--ui-space-3);
	}

	:global(html[data-gamepad]) .pad {
		display: inline-flex;
	}

	:global(html[data-gamepad]) .enter {
		display: none;
	}

	kbd {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-size-key);
		height: var(--ui-size-key);
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-key);
		background: var(--ui-key-on-primary);
		box-shadow: inset 0 calc(-1 * var(--ui-size-edge)) 0 var(--ui-key-on-primary);
		color: var(--ui-ink);
		font: var(--ui-text-key);
	}
</style>
