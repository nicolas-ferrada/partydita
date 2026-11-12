<script lang="ts">
	// A sheet: what opens over the screen to hold one of its screens, as "Your profile" or the room's
	// QR code. On a phone, it comes up from the screen's foot with its handle, never taller than the
	// screen leaves under the row of the chip and the gear; on a computer, it's a panel at the right,
	// under the row of the gear and over the row of Play, as tall as what it holds. Its title and a
	// round "Close" head it, and all of it scrolls where what it holds doesn't fit. A veil covers
	// the rest of the screen, and a tap on it closes the sheet, unless its holder says a stray tap
	// would cost the player something. It takes the focus as it opens, on itself unless what it holds
	// took it first, and gives it back to what had it as it closes. Escape and a controller's B close
	// it too, from whoever drives the keys, which calls `onClose` as the veil does. While a question
	// over it asks the player something, it's out of reach. It tells its holder how tall it is, as
	// that changes. Where it shows a step within itself, as one setting's choices within the
	// settings, a round Back heads it in Close's place, which its holder wires as it wires Escape.
	import type { Snippet } from 'svelte';
	import { borderHeight } from './borderHeight';
	import IconButton from './IconButton.svelte';
	import { inertWhile } from './inert';
	import { focusedNow, holdFocus } from './layer';

	let {
		title,
		close,
		back,
		onBack,
		busy = false,
		outsideCloses = true,
		covered = false,
		onClose,
		onHeight,
		children,
	}: {
		/** Its title, which names it for screen readers too. */
		title: string;
		/** "Close", in the language on screen: its round button's name, and the veil's. */
		close: string;
		/**
		 * Back, in the language on screen, where it shows a step within itself: its round button's
		 * name, at its head's start, in Close's place. With `onBack`.
		 */
		back?: string | undefined;
		/** Goes back a step within it: its round Back. */
		onBack?: (() => void) | undefined;
		/** Whether what it holds is still on its way. */
		busy?: boolean;
		/** Whether a tap outside closes it: not where a stray tap would cost the player something. */
		outsideCloses?: boolean;
		/** Whether a question over it asks the player something, which keeps it out of reach. */
		covered?: boolean;
		/** Closes it: its round button, a tap outside where it may, and Back from its holder. */
		onClose: () => void;
		/** Its height in CSS pixels, as it first lays out and on every change. */
		onHeight?: ((height: number) => void) | undefined;
		children: Snippet;
	} = $props();

	const id = $props.id();
	// What had the focus as it opened, read before anything it holds can take it.
	const before = focusedNow();
	const open = (sheet: HTMLElement) => holdFocus(sheet, before);
</script>

<!-- Outside the sheet, a tap closes it, where it may. The keyboard and a gamepad close it with Escape
     and B, so this takes no focus. -->
{#if outsideCloses}
	<button type="button" class="veil" tabindex="-1" aria-label={close} onclick={onClose}></button>
{:else}
	<div class="veil"></div>
{/if}

<div
	class="sheet"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-busy={busy}
	tabindex="-1"
	{@attach inertWhile(covered)}
	{@attach open}
	{@attach onHeight && borderHeight(onHeight)}
>
	<div class="head">
		{#if back !== undefined && onBack}
			<IconButton icon="back" label={back} onclick={onBack} />
		{/if}
		<h2 id="{id}-title">{title}</h2>
		{#if back === undefined || !onBack}
			<IconButton icon="close" label={close} onclick={onClose} />
		{/if}
	</div>
	<div class="body">
		{@render children()}
	</div>
</div>

<style>
	/* Over the plaza, the screen's bar and its notices, and under a dialog over it and the maintenance
	   screen. */
	.veil {
		position: fixed;
		z-index: 5;
		inset: 0;
		padding: 0;
		border: 0;
		background: var(--ui-veil);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
		animation: fade 0.2s ease-out;
	}

	/* A phone's: along the screen's foot, within its safe area's sides, its top corners rounded, and
	   no taller than what the row of the chip and the gear leaves, or on a screen as short as a phone
	   turned sideways or zoomed in, a tenth of it, so that what it holds has room. Where the screen is
	   wider than a phone's, as a tablet's or a phone's turned sideways, as wide as a computer's panel,
	   in the middle. All of it scrolls, its head too, where what it holds doesn't fit, with room on
	   every side for a control's focus ring, and over a phone's home indicator. */
	.sheet {
		--side: var(--ui-space-4);
		position: fixed;
		z-index: 6;
		right: env(safe-area-inset-right);
		bottom: 0;
		left: env(safe-area-inset-left);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		max-width: var(--ui-size-sheet-width);
		max-height: calc(
			100% - env(safe-area-inset-top) - min(2 * var(--ui-size-inset) + var(--ui-size-float), 10%)
		);
		margin: 0 auto;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-2) var(--side) calc(var(--ui-space-6) + env(safe-area-inset-bottom));
		border-radius: var(--ui-radius-sheet) var(--ui-radius-sheet) 0 0;
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-sheet);
		animation: rise 0.25s ease-out;
	}

	/* Its handle, which says it's a sheet: nothing to press, since a tap outside or "Close" close it. */
	.sheet::before {
		content: '';
		flex: none;
		align-self: center;
		width: var(--ui-size-handle-width);
		height: var(--ui-size-handle-height);
		border-radius: calc(var(--ui-size-handle-height) / 2);
		background: var(--ui-raised);
	}

	/* A computer's: a panel at the right, under the row of the gear and over the row of Play, never
	   over either, as tall as what it holds, and scrolling past that. */
	:global([data-layout='computer']) .sheet {
		--side: var(--ui-space-6);
		top: calc(
			env(safe-area-inset-top) + var(--ui-size-inset) + var(--ui-size-float) + var(--ui-space-4)
		);
		right: calc(env(safe-area-inset-right) + var(--ui-size-inset));
		bottom: auto;
		left: auto;
		width: var(--ui-size-sheet-width);
		max-height: calc(
			100% - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 2 * var(--ui-size-inset) -
				var(--ui-size-float) - var(--ui-size-play) - 2 * var(--ui-space-4)
		);
		padding: var(--ui-space-5) var(--side) var(--ui-space-6);
		border-radius: var(--ui-radius-sheet);
		box-shadow: var(--ui-lift-3);
		animation-name: slide;
	}

	:global([data-layout='computer']) .sheet::before {
		display: none;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@keyframes rise {
		from {
			transform: translateY(100%);
		}
	}

	@keyframes slide {
		from {
			opacity: 0;
			transform: translateX(var(--ui-space-4));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.veil,
		.sheet {
			animation: none;
		}
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.sheet:focus {
		outline: none;
	}

	/* Its title, with Close at its end, or Back at its start. */
	.head {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-3);
	}

	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	/* What it holds, one piece under the other. */
	.body {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: var(--ui-space-5);
	}
</style>
