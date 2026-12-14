<script lang="ts">
	// The pause where the stay in a room stopped and won't open the room again by itself
	// (roomPause.ts), over everything but the maintenance screen and the platform's error: a veil
	// over the room as it last was, still behind it, and in its middle, a card that says why, under a
	// title where another tab or device took the room, with the press that opens the room again, as
	// wide as the card and busy while it does, and "Leave" under it where it goes anywhere. It opens
	// with the focus on that press, for Enter, Space and a gamepad's A, keeps it while it tries, and
	// gives it back to what had it once it goes. Escape and B leave it there: it's where the stay
	// stands, not a notice to put away.
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import type { Paused } from './roomPause';

	let {
		i18n,
		paused,
		onAgain,
		onLeave,
	}: {
		i18n: I18n;
		paused: Paused;
		/** "Play here" or "Try again". */
		onAgain: () => void;
		/** "Leave", where the pause has one. */
		onLeave: () => void;
	} = $props();

	const id = $props.id();
	const stop = $derived(paused.stop);

	const focusAgain = (layer: HTMLElement) => {
		const before = document.activeElement;
		layer.querySelector('button')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while this shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<div
	class="pause"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby="{id}-{stop.title ? 'title' : 'text'}"
	aria-describedby={stop.title ? `${id}-text` : undefined}
	aria-busy={paused.trying}
	{@attach focusAgain}
>
	<div class="card">
		<span class="mark"><Icon name={stop.title ? 'devices' : 'info'} /></span>
		{#if stop.title}
			<h2 id="{id}-title">{i18n.t(stop.title)}</h2>
		{/if}
		<p id="{id}-text">{i18n.t(stop.text)}</p>
		<Button wide busy={paused.trying} onclick={onAgain}>
			{i18n.t(paused.trying ? 'room.joining' : stop.again)}
		</Button>
		{#if paused.exit}
			<Button wide variant="secondary" icon="leave" onclick={onLeave}>
				{i18n.t('room.leave')}
			</Button>
		{/if}
	</div>
</div>

<style>
	/* The whole screen, under the maintenance screen, behind a veil, as a dialog's, which dims the
	   room behind it, and scrolling where it's too short for what it says. */
	.pause {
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
		.pause {
			animation: none;
		}
	}

	/* As a dialog: on the sheet's tone, its corners a dialog's, lifted, as wide as a dialog on a
	   computer at most, everything in its middle, its buttons one under the other, so that a narrow
	   window keeps their words whole. */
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
