<script lang="ts">
	// A question or a note over the game's place, as the production client's dialogs: its title, what
	// it says, and its actions at its foot. It covers what holds it, the game's frame or its lobby,
	// rather than the whole page, since the plaza's strip stays over the game's place. The focus goes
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
	.scrim {
		position: absolute;
		z-index: 30;
		inset: 0;
		display: grid;
		place-items: center;
		padding: 24px;
		background: rgb(0 0 0 / 54%);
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
		max-width: 560px;
		max-height: calc(100% - 48px);
		overflow-y: auto;
		padding: 24px;
		border-radius: 28px;
		background: var(--kit-dialog);
		color: #fff;
		text-align: start;
		animation: open 150ms cubic-bezier(0.215, 0.61, 0.355, 1) backwards;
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
		margin: 0 0 16px;
		font-size: 24px;
		font-weight: 400;
		line-height: 1.33;
		letter-spacing: 0;
	}

	.body {
		color: var(--kit-on-surface-variant);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 24px;
	}
</style>
