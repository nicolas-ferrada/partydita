<script lang="ts">
	// A screen over the plaza, the screen's bar and its notices, as the account screen is: a panel
	// along the screen's top, in the plaza's ink, within a phone's narrow screen and scrolling where
	// what it holds doesn't fit, under its title and "Close". A tap outside closes it too, unless what
	// it holds says a stray tap would cost the player something, and Escape and B do, from whoever
	// drives the keys. Its frame comes with the entry, so that it opens at once, its focus with it,
	// while what it holds may come as a chunk of its own. It opens with the focus on itself, and gives
	// it back to what had it, as a dialog does. While a question over it asks the player something,
	// it's out of reach.
	import { Button, inertWhile } from '@partydita/ui';
	import { tick, type Snippet } from 'svelte';

	let {
		title,
		close,
		busy = false,
		outsideCloses = true,
		covered = false,
		onClose,
		children,
	}: {
		title: string;
		/** "Close", in the language on screen. */
		close: string;
		/** Whether what it holds is still on its way. */
		busy?: boolean;
		/** Whether a tap outside closes it: not where a stray tap would cost the player something. */
		outsideCloses?: boolean;
		/** Whether a question over it asks the player something, which keeps it out of reach. */
		covered?: boolean;
		onClose: () => void;
		children: Snippet;
	} = $props();

	const id = $props.id();

	const open = (panel: HTMLElement) => {
		const before = document.activeElement;
		panel.focus({ preventScroll: true });
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<!-- Outside the panel, a tap closes it, where it may. The keyboard and a gamepad close it with Escape
     and B, so this takes no focus. -->
<button
	type="button"
	class="outside"
	tabindex="-1"
	aria-label={close}
	onclick={() => {
		if (outsideCloses) onClose();
	}}
></button>

<div
	class="panel"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-busy={busy}
	tabindex="-1"
	{@attach inertWhile(covered)}
	{@attach open}
>
	<div class="top">
		<h2 id="{id}-title">{title}</h2>
		<Button quiet onclick={onClose}>{close}</Button>
	</div>
	{@render children()}
</div>

<style>
	.outside {
		position: fixed;
		z-index: 5;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(29 20 64 / 60%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	.panel {
		position: fixed;
		z-index: 6;
		top: calc(8px + env(safe-area-inset-top));
		right: env(safe-area-inset-right);
		left: env(safe-area-inset-left);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 20px;
		width: min(460px, calc(100% - 16px - env(safe-area-inset-left) - env(safe-area-inset-right)));
		max-height: calc(100% - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
		margin: 0 auto;
		overflow-y: auto;
		padding: 12px 16px 20px;
		border-radius: 20px;
		background: rgb(29 20 64);
		color: #fff;
		box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
		animation: drop 0.2s ease-out;
	}

	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-8px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			animation: none;
		}
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.panel:focus {
		outline: none;
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	h2 {
		margin: 0;
		font-size: 1.25rem;
	}
</style>
