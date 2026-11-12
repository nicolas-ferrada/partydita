<script lang="ts">
	// The screen while the server is in maintenance, over everything else: a veil over the whole
	// screen and, in its middle, the brand's logo, that Partydita is in maintenance, and "Try again",
	// as wide as its words, which runs the steps that met it again, once per press. It opens with the
	// focus on "Try again", for Enter, Space and a gamepad's A, keeps it there while it tries, and
	// gives it back to what had it once it goes, as a dialog does.
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import Logo from './logo/Logo.svelte';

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
		<Logo {i18n} />
		<span class="mark"><Icon name="clock" /></span>
		<h2 id="{id}-title">{i18n.t('maintenance.title')}</h2>
		<p id="{id}-body">{i18n.t('maintenance.body')}</p>
		<Button onclick={onRetry}>
			{i18n.t(trying ? 'maintenance.trying' : 'failure.retry')}
		</Button>
	</div>
</div>

<style>
	/* The whole screen, over the settings menu too, behind a veil, as a dialog's, and scrolling where
	   it's too short for what it says. */
	.maintenance {
		position: fixed;
		z-index: 7;
		inset: 0;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		overflow-y: auto;
		padding: calc(var(--ui-space-6) + env(safe-area-inset-top))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-right))
			calc(var(--ui-space-6) + env(safe-area-inset-bottom))
			calc(var(--ui-size-dialog-side) + env(safe-area-inset-left));
		background: var(--ui-veil);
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

	/* As a dialog: on the sheet's tone, its corners a dialog's, lifted, as wide as a dialog on a
	   computer at most, everything in its middle. */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
		width: min(var(--ui-size-dialog-width), 100%);
		padding: var(--ui-space-6);
		border-radius: var(--ui-radius-dialog);
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-3);
		text-align: center;
	}

	/* Its icon in a disc of the surface's tone. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-mark);
		height: var(--ui-size-mark);
		margin-top: var(--ui-space-2);
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.mark :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	h2 {
		margin: 0;
		font: var(--ui-text-heading);
	}

	p {
		margin: 0 0 var(--ui-space-2);
		font: var(--ui-text-body);
	}
</style>
