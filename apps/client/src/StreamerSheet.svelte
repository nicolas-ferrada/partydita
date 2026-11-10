<script lang="ts">
	// The camera's sheet, under the bar's end: one switch, "Streamer mode", which a finger, a mouse,
	// the keyboard (Space, Enter) and a gamepad's A turn on and off, and one line of help under it.
	// The device keeps the choice. "Close", a tap outside, Escape and B close it. It opens with the
	// focus on the switch, and gives it back to what had it, as a dialog does.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { StreamerMode } from './streamerMode';

	let {
		i18n,
		mode,
		onClose,
	}: {
		i18n: I18n;
		/** The device's streamer mode, which the switch shows and turns. */
		mode: StreamerMode;
		onClose: () => void;
	} = $props();

	const id = $props.id();
	const modeState = $derived(fromStore(mode));
	const on = $derived(modeState.current);

	const focusSwitch = (panel: HTMLElement) => {
		const before = document.activeElement;
		panel.querySelector<HTMLElement>('[role="switch"]')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while the sheet shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<!-- Outside the sheet, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
     this takes no focus. -->
<button
	type="button"
	class="outside"
	tabindex="-1"
	aria-label={i18n.t('streamer.close')}
	onclick={onClose}
></button>

<div
	class="panel"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	{@attach focusSwitch}
>
	<button
		type="button"
		class="switch"
		role="switch"
		aria-checked={on}
		aria-describedby="{id}-line"
		onclick={() => mode.set(!on)}
	>
		<span id="{id}-title" class="label">{i18n.t('streamer.title')}</span>
		<span class="track" aria-hidden="true"><span class="knob"></span></span>
	</button>
	<p id="{id}-line" class="line">{i18n.t('streamer.hint')}</p>
	<Button quiet onclick={onClose}>{i18n.t('streamer.close')}</Button>
</div>

<style>
	.outside {
		position: fixed;
		z-index: 5;
		inset: 0;
		padding: 0;
		border: 0;
		background: rgb(0 0 0 / 30%);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	/* Under the bar's end, in the plaza's ink, and within a phone's narrow screen, as the graphics
	   menu. */
	.panel {
		position: fixed;
		z-index: 6;
		top: 8px;
		right: 8px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
		width: min(320px, calc(100vw - 16px));
		max-height: calc(100% - 16px);
		overflow-y: auto;
		padding: 12px;
		border-radius: 16px;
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

	/* The whole row is the switch, finger-sized, its name at the start and the track at the end. */
	.switch {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		padding: 4px 8px 4px 16px;
		border: 0;
		border-radius: 12px;
		background: rgb(255 255 255 / 8%);
		color: inherit;
		font: inherit;
		font-size: 1.0625rem;
		font-weight: 700;
		text-align: start;
		cursor: pointer;
		/* No double-tap zoom, so a tap turns it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.switch:hover {
			background: rgb(255 255 255 / 16%);
		}
	}

	.switch:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .switch:focus:not(:focus-visible) {
		outline: none;
	}

	/* Off: a hollow track, the knob at its start. On: the camera's pink, the knob in the plaza's ink
	   at its end. */
	.track {
		position: relative;
		flex: none;
		box-sizing: border-box;
		width: 52px;
		height: 32px;
		border: 2px solid rgb(255 255 255 / 70%);
		border-radius: 999px;
		transition: background-color 0.15s ease-out;
	}

	.knob {
		position: absolute;
		top: 4px;
		left: 4px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: rgb(255 255 255 / 70%);
		transition: transform 0.15s ease-out;
	}

	.switch[aria-checked='true'] .track {
		border-color: #ff5da2;
		background: #ff5da2;
	}

	.switch[aria-checked='true'] .knob {
		background: rgb(29 20 64);
		transform: translateX(20px);
	}

	@media (prefers-reduced-motion: reduce) {
		.track,
		.knob {
			transition: none;
		}
	}

	.line {
		margin: 0 4px;
		font-size: 0.875rem;
		opacity: 0.8;
	}
</style>
