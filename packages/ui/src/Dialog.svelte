<script lang="ts">
	// A dialog: a question that asks before something happens, as leaving the room or deleting the
	// account, or something to read before going on, as a link's address. Centered over a veil that
	// covers the whole screen, on a phone and a computer alike: its title, its words and its actions,
	// at its foot, side by side where they fit and one under the other where they don't. A tap on
	// the veil closes it, unless its holder says a stray tap would cost the player something. It
	// takes the focus as it opens, on itself unless what it holds took it first, as a question's safe
	// choice does, and gives it back to what had it as it closes. Escape and a controller's B close
	// it too, from whoever drives the keys, which calls `onClose` as the veil does.
	import type { Snippet } from 'svelte';
	import { focusedNow, holdFocus } from './layer';

	let {
		title,
		labelledby,
		describedby,
		close,
		asks = false,
		busy = false,
		outsideCloses = true,
		onClose,
		children,
		actions,
	}: {
		/** Its title, which names it for screen readers too. */
		title?: string | undefined;
		/** Where it draws no title of its own: the id of what names it, in what it holds. */
		labelledby?: string | undefined;
		/** The id of its words, which screen readers read with its name. */
		describedby?: string | undefined;
		/** What a tap on the veil does, in the language on screen, as "Cancel": the veil's name. */
		close: string;
		/** Whether it asks before something happens, which screen readers hear as an alert. */
		asks?: boolean;
		/** Whether what it does or holds is on its way. */
		busy?: boolean;
		/** Whether a tap outside closes it: not where a stray tap would cost the player something. */
		outsideCloses?: boolean;
		/** Closes it: a tap outside where it may, and Back from its holder. */
		onClose: () => void;
		/** Its words, and whatever else it holds, under its title. */
		children?: Snippet | undefined;
		/** Its buttons, at its foot. */
		actions?: Snippet | undefined;
	} = $props();

	const id = $props.id();
	// What had the focus as it opened, read before anything it holds can take it.
	const before = focusedNow();
	const open = (dialog: HTMLElement) => holdFocus(dialog, before);
</script>

<div class="layer">
	<!-- Outside the dialog, a tap closes it, where it may. The keyboard and a gamepad close it with
	     Escape and B, so this takes no focus. -->
	{#if outsideCloses}
		<button type="button" class="veil" tabindex="-1" aria-label={close} onclick={onClose}></button>
	{:else}
		<div class="veil"></div>
	{/if}
	<div
		class="dialog"
		role={asks ? 'alertdialog' : 'dialog'}
		aria-modal="true"
		aria-labelledby={title === undefined ? labelledby : `${id}-title`}
		aria-describedby={describedby}
		aria-busy={busy}
		tabindex="-1"
		{@attach open}
	>
		{#if title !== undefined}
			<h2 id="{id}-title">{title}</h2>
		{/if}
		{@render children?.()}
		{#if actions}
			<div class="actions">{@render actions()}</div>
		{/if}
	</div>
</div>

<style>
	/* Over everything but the maintenance screen, sheets included, and the dialog in the screen's
	   middle, within its safe area and a little from a phone's sides. */
	.layer {
		position: fixed;
		z-index: 6;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: calc(var(--ui-space-4) + env(safe-area-inset-top))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-right))
			calc(var(--ui-space-4) + env(safe-area-inset-bottom))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-left));
	}

	.veil {
		position: absolute;
		inset: 0;
		padding: 0;
		border: 0;
		background: var(--ui-veil);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
		animation: fade 0.2s ease-out;
	}

	/* As wide as a phone leaves it, and no wider than a computer's; scrolling within itself where
	   what it holds doesn't fit, as on a phone turned sideways. */
	.dialog {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		width: 100%;
		max-width: var(--ui-size-dialog-width);
		max-height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-6);
		border-radius: var(--ui-radius-dialog);
		background: var(--ui-sheet);
		color: var(--ui-text);
		font: var(--ui-text-body);
		box-shadow: var(--ui-lift-3);
		animation: fade 0.2s ease-out;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.veil,
		.dialog {
			animation: none;
		}
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.dialog:focus {
		outline: none;
	}

	h2 {
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	/* Side by side, each as wide as they share, where they fit, and one under the other, each as wide
	   as the dialog, where they don't. */
	.actions {
		display: flex;
		flex: none;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.actions > :global(*) {
		flex: 1 1 auto;
	}

	/* A button its holder wraps, as to find it, fills its wrapper. */
	.actions > :global(:not(button)) {
		display: flex;
	}

	.actions > :global(:not(button)) > :global(button) {
		flex: 1 1 auto;
	}
</style>
