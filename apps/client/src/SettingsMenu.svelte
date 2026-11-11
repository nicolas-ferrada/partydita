<script lang="ts">
	// The settings, from the gear in the screen's bar: the graphics setting's choices and the sound's
	// levels, each a group of radio buttons, which a finger, a mouse, the keyboard (Tab, the arrows,
	// Space) and a gamepad's d-pad and A all pick from. The sound is the volume the game's speaker
	// shows and sets too. Close, a tap outside, Escape and B close it. Under Close, its foot says the
	// build's version and commit, as small print. It opens with the focus on the current graphics
	// choice, and gives it back to what had it, as a dialog does. Taller than the screen, it scrolls.
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { GRAPHICS, GRAPHICS_NAMES } from './graphics';
	import type { GraphicsSetting } from './graphicsSetting.svelte';
	import { VOLUME_NAMES, VOLUMES } from './sound/volume';
	import type { VolumeSetting } from './sound/volumeSetting.svelte';

	let {
		i18n,
		graphics,
		volume,
		build,
		onClose,
	}: {
		i18n: I18n;
		graphics: GraphicsSetting;
		/** The player's volume for every sound, off included. */
		volume: VolumeSetting;
		/** What the build says it is: the app's version and the commit it was made from. */
		build: { readonly version: string; readonly commit: string };
		onClose: () => void;
	} = $props();

	const id = $props.id();

	const focusPicked = (panel: HTMLElement) => {
		const before = document.activeElement;
		panel.querySelector<HTMLInputElement>('input:checked')?.focus();
		return () => {
			// Once the screen behind is no longer inert, which it is while the menu shows.
			void tick().then(() => {
				if (before instanceof HTMLElement && before.isConnected) before.focus();
			});
		};
	};
</script>

<!-- Outside the panel, a tap closes it. The keyboard and a gamepad close it with Escape and B, so
     this takes no focus. -->
<button
	type="button"
	class="outside"
	tabindex="-1"
	aria-label={i18n.t('settings.close')}
	onclick={onClose}
></button>

<div
	class="panel"
	role="dialog"
	aria-modal="true"
	aria-labelledby="{id}-title"
	{@attach focusPicked}
>
	<h2 id="{id}-title">{i18n.t('settings.title')}</h2>
	<fieldset>
		<legend>{i18n.t('graphics.title')}</legend>
		{#each GRAPHICS as choice (choice)}
			<label>
				<input
					type="radio"
					name="{id}-graphics"
					value={choice}
					checked={graphics.current === choice}
					onchange={() => graphics.set(choice)}
				/>
				<span>{i18n.t(GRAPHICS_NAMES[choice])}</span>
			</label>
		{/each}
	</fieldset>
	<fieldset>
		<legend>{i18n.t('sound.title')}</legend>
		{#each VOLUMES as level (level)}
			<label>
				<input
					type="radio"
					name="{id}-volume"
					value={level}
					checked={volume.current === level}
					onchange={() => volume.set(level)}
				/>
				<span>{i18n.t(VOLUME_NAMES[level])}</span>
			</label>
		{/each}
	</fieldset>
	<Button quiet onclick={onClose}>{i18n.t('settings.close')}</Button>
	<p class="version">
		{i18n.t('settings.version', { version: build.version, commit: build.commit })}
	</p>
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

	/* Under the bar's end, in the plaza's ink, and within a phone's narrow screen. Taller than the
	   screen, as on a phone turned sideways, it scrolls. */
	.panel {
		position: fixed;
		z-index: 6;
		top: calc(8px + env(safe-area-inset-top));
		right: calc(8px + env(safe-area-inset-right));
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
		width: min(280px, calc(100vw - 16px - env(safe-area-inset-left) - env(safe-area-inset-right)));
		max-height: calc(100% - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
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

	h2 {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 700;
	}

	fieldset {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* Each group's name, quieter than the title over them. */
	legend {
		margin-bottom: 4px;
		padding: 0;
		color: rgb(255 255 255 / 75%);
		font-size: 0.9375rem;
		font-weight: 600;
	}

	/* Small print, for whoever reports a bug, not for play. */
	.version {
		margin: 0;
		color: rgb(255 255 255 / 70%);
		font-size: 0.75rem;
		text-align: center;
	}

	label {
		position: relative;
		display: block;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	/* The radio itself is kept for the keyboard, screen readers and a gamepad's focus, and the
	   choice drawn as a finger-sized row instead. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	span {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 16px;
		border: 2px solid transparent;
		border-radius: 999px;
	}

	input:checked + span {
		background: #5b3cc4;
		font-weight: 600;
	}

	@media (hover: hover) {
		input:not(:checked):hover + span {
			background: rgb(127 127 127 / 20%);
		}
	}

	input:focus + span {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) + span {
		outline: none;
	}
</style>
