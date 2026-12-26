<script lang="ts">
	// A question or a note over the game's place, in the design system's dialog: a sheet's box,
	// centered over the veil, with its title, what it says, and its actions sharing its foot. It and
	// its veil cover what holds it, the game's frame or its lobby, rather than the whole page, since
	// the plaza's strip stays over the game's place. The focus goes
	// to its first action as it opens, and what it covers gives it back as it closes (`returnFocus`).
	// Back (Escape, a controller's B) and a tap beside it close it, as the game's own layer, rather
	// than take the player away from the table.
	import type { Snippet } from 'svelte';

	let {
		title,
		claimBack,
		onclose,
		children,
		actions,
		top,
	}: {
		/** Its title, where it has one: a question alone says it all. */
		title?: string;
		/**
		 * Takes Back while it shows, where the place it shows in lets it. Returns the function that
		 * gives it up.
		 */
		claimBack?: ((onBack: () => void) => () => void) | undefined;
		/** Closes it, as Back and a tap beside it do. */
		onclose: () => void;
		children: Snippet;
		actions: Snippet;
		/**
		 * Where the box sits from the top of what holds it, in CSS pixels, as by what opened it in a
		 * long lobby, rather than in its middle.
		 */
		top?: number | undefined;
	} = $props();

	const id = $props.id();

	const open = (box: HTMLElement): (() => void) => {
		// Placed by what opened it in a long place, it scrolls into sight there; in the middle of a
		// game's frame, it's in sight already.
		if (top !== undefined) box.scrollIntoView({ block: 'nearest' });
		box.querySelector<HTMLElement>('.actions button')?.focus({ preventScroll: top === undefined });
		const giveBack = claimBack?.(() => onclose());
		return () => giveBack?.();
	};
</script>

<div
	class={{ scrim: true, at: top !== undefined }}
	style:--top={top === undefined ? undefined : `${top}px`}
>
	<!-- A tap beside the box closes it: Back does the same for the keyboard and a gamepad. -->
	<button
		type="button"
		class="beside"
		tabindex="-1"
		aria-hidden="true"
		aria-label={title ?? ''}
		onclick={onclose}
	></button>
	<div
		class="box"
		role="dialog"
		aria-modal="true"
		aria-labelledby={title === undefined ? `${id}-body` : `${id}-title`}
		aria-describedby={title === undefined ? undefined : `${id}-body`}
		{@attach open}
	>
		{#if title !== undefined}
			<h2 id="{id}-title" class="title">{title}</h2>
		{/if}
		<div id="{id}-body" class="body">{@render children()}</div>
		<div class="actions">{@render actions()}</div>
	</div>
</div>

<style>
	/* The veil, over the whole of the game's place. */
	.scrim {
		position: absolute;
		z-index: 30;
		inset: 0;
		display: grid;
		place-items: center;
		padding: var(--ui-size-dialog-side);
		background: var(--ui-veil);
	}

	.scrim.at {
		place-items: start center;
	}

	.at .box {
		margin-top: var(--top);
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

	.box {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--ui-size-dialog-width);
		max-height: calc(100% - 2 * var(--ui-size-dialog-side));
		overflow-y: auto;
		padding: var(--ui-space-6);
		border-radius: var(--ui-radius-dialog);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-3);
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		animation: open 150ms cubic-bezier(0.215, 0.61, 0.355, 1) backwards;
	}

	/* On a phone turned sideways, between the app's buttons at the game's sides, which stay in use. */
	:global(html[data-sideways]) .box {
		max-width: min(var(--ui-size-dialog-width), var(--kit-room, 100%));
	}

	@keyframes open {
		from {
			opacity: 0;
			transform: scale(0.95);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.box {
			animation: none;
		}
	}

	.title {
		margin: 0 0 var(--ui-space-3);
		font: var(--ui-text-heading);
	}

	.body {
		color: var(--ui-muted);
	}

	/* Its actions share its foot in equal parts, the first at the start, and stack when their least
	   widths don't fit side by side, as on a phone zoomed to 200%. */
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
		margin-top: var(--ui-space-6);
	}
	.actions > :global(*) {
		flex: 1 1 0;
	}
</style>
