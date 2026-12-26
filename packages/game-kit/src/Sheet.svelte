<script lang="ts">
	// A sheet that rises from the foot of the game's place over it, over the veil, in the design
	// system's sheet: its handle, then what it holds. The focus goes into it as it opens, and what it
	// covers gives it back as it closes (`returnFocus`). Back (Escape, a controller's B) and a tap
	// above it close it, as the game's own layer, and on a phone's layout, a finger's swipe down too,
	// as `ui`'s sheets (`swipeDown`): one that lands anywhere in it while it shows its top, its
	// handle with it, which it follows, springing back short of closing. It swipes alone, as a sheet
	// over the table's panel does, so that a swipe on it never reaches the game under it.
	import { swipeDown } from '@partydita/ui';
	import type { Snippet } from 'svelte';

	let {
		label,
		claimBack,
		onclose,
		children,
	}: {
		/** What it holds, for screen readers. */
		label: string;
		claimBack: (onBack: () => void) => () => void;
		onclose: () => void;
		children: Snippet;
	} = $props();

	const open = (sheet: HTMLElement): (() => void) => {
		sheet.focus({ preventScroll: true });
		const giveBack = claimBack(() => onclose());
		return giveBack;
	};
</script>

<div class="scrim">
	<!-- A tap above the sheet closes it: Back does the same for the keyboard and a gamepad. -->
	<button
		type="button"
		class="beside"
		tabindex="-1"
		aria-hidden="true"
		aria-label={label}
		onclick={onclose}
	></button>
	<div
		class="sheet"
		role="dialog"
		aria-modal="true"
		aria-label={label}
		tabindex="-1"
		{@attach open}
		{@attach swipeDown({ close: () => onclose() })}
	>
		<span class="handle" aria-hidden="true"></span>
		{@render children()}
	</div>
</div>

<style>
	/* The veil, over the whole of the game's place. */
	.scrim {
		position: absolute;
		z-index: 30;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		background: var(--ui-veil);
	}

	.beside {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: default;
	}

	.sheet {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: 640px;
		max-height: calc(100% - 56px);
		overflow-y: auto;
		padding: var(--ui-space-2) var(--ui-space-4) var(--ui-space-6);
		border-radius: var(--ui-radius-sheet) var(--ui-radius-sheet) 0 0;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-sheet);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		outline: none;
		animation: rise 250ms cubic-bezier(0.215, 0.61, 0.355, 1) backwards;
		/* Back where it stands, as a swipe down that doesn't close it lets go. */
		transition: transform 0.25s ease-out;
	}

	/* On a phone turned sideways, between the app's buttons at the game's sides, which stay in use. */
	:global(html[data-sideways]) .sheet {
		max-width: min(640px, var(--kit-room, 100%));
	}

	@keyframes rise {
		from {
			transform: translateY(100%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sheet {
			animation: none;
			transition: none;
		}
	}

	.handle {
		display: block;
		width: var(--ui-size-handle-width);
		height: var(--ui-size-handle-height);
		margin: 0 auto var(--ui-space-4);
		border-radius: var(--ui-size-handle-height);
		background: var(--ui-raised);
	}
</style>
