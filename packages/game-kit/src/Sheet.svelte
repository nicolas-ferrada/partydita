<script lang="ts">
	// A sheet that rises from the foot of the game's place over it, as the production client's: its
	// handle, then what it holds. The focus goes into it as it opens, and what it covers gives it back
	// as it closes (`returnFocus`). Back (Escape, a controller's B) and a tap above it close it, as
	// the game's own layer.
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
	>
		<span class="handle" aria-hidden="true"></span>
		<div class="content">{@render children()}</div>
	</div>
</div>

<style>
	.scrim {
		position: absolute;
		z-index: 30;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		background: rgb(0 0 0 / 54%);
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
		border-radius: 28px 28px 0 0;
		background: var(--kit-sheet);
		color: #fff;
		text-align: start;
		outline: none;
		animation: rise 250ms cubic-bezier(0.215, 0.61, 0.355, 1) backwards;
	}

	@keyframes rise {
		from {
			transform: translateY(100%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sheet {
			animation: none;
		}
	}

	/* The handle sits in a strip of its own, as Material draws it. */
	.handle {
		display: block;
		width: 32px;
		height: 4px;
		margin: 22px auto;
		border-radius: 2px;
		background: var(--kit-on-surface-variant);
		opacity: 0.4;
	}

	.content {
		padding: 0 20px 16px;
	}
</style>
