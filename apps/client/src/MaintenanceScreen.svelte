<script lang="ts">
	// The screen while the server is in maintenance, over everything else: that Partydita is in
	// maintenance, and "Try again", which runs the steps that met it again, once per press. It opens
	// with the focus on "Try again", for Enter, Space and a gamepad's A, keeps it there while it
	// tries, and gives it back to what had it once it goes, as a dialog does.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';

	let {
		i18n,
		trying,
		onRetry,
	}: {
		i18n: I18n;
		/** Whether "Try again" is running the steps again, which a press then waits for. */
		trying: boolean;
		onRetry: () => void;
	} = $props();

	const id = $props.id();

	const focusRetry = (screen: HTMLElement) => {
		const before = document.activeElement;
		screen.querySelector('button')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div
	class="maintenance"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-body"
	aria-busy={trying}
	{@attach focusRetry}
>
	<div class="card">
		<h2 id="{id}-title">{i18n.t('maintenance.title')}</h2>
		<p id="{id}-body">{i18n.t('maintenance.body')}</p>
		<Button big onclick={onRetry}>
			{i18n.t(trying ? 'maintenance.trying' : 'failure.retry')}
		</Button>
	</div>
</div>

<style>
	/* The whole screen, over the graphics menu too, in the plaza's ink whatever the theme. */
	.maintenance {
		position: fixed;
		z-index: 7;
		inset: 0;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		overflow-y: auto;
		padding: calc(24px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(24px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
		background: rgb(29 20 64 / 94%);
		color: #fff;
		text-align: center;
		animation: fade 0.2s ease-out;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.maintenance {
			animation: none;
		}
	}

	.card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		width: min(400px, 100%);
	}

	h2 {
		margin: 0;
		font-size: 1.75rem;
	}

	p {
		margin: 0 0 8px;
	}
</style>
