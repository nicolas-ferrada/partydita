<script lang="ts">
	// A button for what a screen offers, in one of the design's four looks: the primary, a screen's
	// one main action, filled in yellow; the secondary, every lesser one, filled in the raised tone;
	// a link, its words alone, for a way somewhere; and danger, filled, for what can't be undone.
	// Words on a fill are the ink, never the text's color. At a control's height or a small one's,
	// never under a finger's where the pointer is one; as wide as its words, or as its place; ringed
	// only when the keyboard or a gamepad reaches it; faded while it can't be pressed; and deaf to
	// presses while what it did is on its way. Today's `quiet`, `big` and `danger` keep working until
	// each screen moves to the looks' names.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';

	type Look = 'primary' | 'secondary' | 'link' | 'danger';

	let {
		onclick,
		children,
		variant,
		small = false,
		wide = false,
		icon,
		disabled = false,
		busy = false,
		describedby,
		expanded,
		controls,
		haspopup,
		quiet = false,
		big = false,
		danger = false,
	}: {
		onclick: () => void;
		children: Snippet;
		/**
		 * Its look: `primary` for a screen's one main action, `secondary` for every lesser one, `link`
		 * for a way somewhere (on a sheet, a card or the sky's top half alone), and `danger` for what
		 * can't be undone. Without it, `primary`, or what today's props below ask for.
		 */
		variant?: Look | undefined;
		/** Shorter, in smaller words, as beside a field or at a row's end. */
		small?: boolean;
		/** As wide as its place, as a screen's main action at its foot. */
		wide?: boolean;
		/** A chrome icon before its words. */
		icon?: IconName | undefined;
		/**
		 * Can't be pressed now, as while the room opens again: faded, and out of the keyboard's and a
		 * gamepad's reach.
		 */
		disabled?: boolean;
		/**
		 * What it did is on its way, as a save: screen readers hear it's busy, and a press does
		 * nothing, while it keeps the focus. Its words say so, from whoever draws it.
		 */
		busy?: boolean;
		/** The id of a text that says more about the choice, such as what pressing it confirms. */
		describedby?: string | undefined;
		/** For a button that shows and hides something: whether it shows now. */
		expanded?: boolean | undefined;
		/** The id of what it shows and hides. */
		controls?: string | undefined;
		/** For a button that opens a dialog or a menu. */
		haspopup?: 'dialog' | 'menu' | undefined;
		/** Today's name for the `secondary` look. */
		quiet?: boolean;
		/** Today's name for a `wide` button. */
		big?: boolean;
		/** Today's name for the `danger` look. */
		danger?: boolean;
	} = $props();

	const look = $derived<Look>(variant ?? (danger ? 'danger' : quiet ? 'secondary' : 'primary'));
</script>

<button
	type="button"
	class={['button', look, { small, wide: wide || big }]}
	aria-describedby={describedby}
	aria-expanded={expanded}
	aria-controls={controls}
	aria-haspopup={haspopup}
	aria-busy={busy || undefined}
	{disabled}
	onclick={() => {
		if (!busy) onclick();
	}}
>
	<!-- The words straight after the icon, with no space of their own before them. -->
	{#if icon}<Icon name={icon} {small} />{/if}{@render children()}
</button>

<style>
	.button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		min-height: var(--ui-size-control);
		padding: 0 var(--ui-space-5);
		border: 0;
		border-radius: var(--ui-radius-button);
		font: var(--ui-text-button);
		text-align: center;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		/* The press itself answers a tap, so the browser's square flash isn't needed. */
		-webkit-tap-highlight-color: transparent;
	}

	.primary {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.secondary {
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	.danger {
		background: var(--ui-danger);
		color: var(--ui-ink);
	}

	/* Words alone, underlined, as tall as a small control so that a finger still finds it. */
	.link {
		min-height: var(--ui-size-control-small);
		padding: 0;
		background: none;
		color: var(--ui-link);
		font: var(--ui-text-button-small);
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
	}

	.small {
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-button-small);
		font: var(--ui-text-button-small);
	}

	.link.small {
		padding: 0;
	}

	.wide {
		width: 100%;
	}

	/* A finger's target, however small the button looks. */
	@media (pointer: coarse) {
		.small,
		.link {
			min-height: var(--ui-size-touch);
		}
	}

	/* Brighter under a mouse, which only raises the contrast of the words on a fill. A link's words
	   go to the text's color. */
	@media (hover: hover) {
		.button:hover:not(:disabled, .link) {
			filter: brightness(1.08);
		}

		.link:hover:not(:disabled) {
			color: var(--ui-text);
		}
	}

	.button:active:not(:disabled) {
		transform: scale(0.97);
	}

	.button[aria-busy='true'] {
		cursor: progress;
	}

	.button:disabled {
		box-shadow: none;
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do. Browsers don't count a
	   gamepad, so the page carries data-gamepad while one is in use. Safari before 15.4 has no
	   :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) .button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
