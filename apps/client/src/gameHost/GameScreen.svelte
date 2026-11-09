<script lang="ts">
	// A game's screen at its table: the way back to the plaza, the button that opens the volume of its
	// sounds and, while the plaza draws, the switch that hides it, with a note when the plaza hid
	// itself for being too slow, over the stage the host
	// mounts the game in, which takes the rest of the screen, under the strip or without one. While
	// the game's module loads, it says so, and one that failed to load says why, with "Try again". It
	// stays on the page, hidden while the game isn't what the player looks at, so that the game stays
	// mounted while they're elsewhere.
	import { Button, type I18n } from '@partydita/ui';
	import type { GameHost, HostState } from './host';

	let {
		i18n,
		host,
		state,
		shown,
		canHide,
		plazaHidden,
		tooSlow = false,
		muted,
		soundOpen,
		onBack,
		onTogglePlaza,
		onSound,
	}: {
		i18n: I18n;
		/** Mounts the game in the stage, and loads it again on "Try again". */
		host: Pick<GameHost, 'attach' | 'retry'>;
		/** What the host shows now. */
		state: HostState;
		/** Whether the player looks at the game's table, where the game shows. */
		shown: boolean;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		/** Whether the player turned the sound off, which the button shows. */
		muted: boolean;
		/** Whether the sound menu is open. */
		soundOpen: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
		/** Opens the sound menu. */
		onSound: () => void;
	} = $props();
</script>

<div class="screen" hidden={!shown}>
	<div class="actions">
		<Button quiet onclick={onBack}>{i18n.t('table.back')}</Button>
		<div class="end">
			<button
				type="button"
				class="sound"
				aria-label={i18n.t('sound.title')}
				aria-haspopup="dialog"
				aria-expanded={soundOpen}
				onclick={onSound}
			>
				<!-- A speaker, with its waves, or crossed out while the sound is off. -->
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path class="speaker" d="M3 9h4l5-4v14l-5-4H3z" />
					{#if muted}
						<path d="M16 9l5 6M21 9l-5 6" />
					{:else}
						<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
					{/if}
				</svg>
			</button>
			{#if canHide}
				<Button quiet onclick={onTogglePlaza}>
					{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
				</Button>
			{/if}
		</div>
	</div>
	{#if canHide && plazaHidden && tooSlow}
		<p class="note" role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	{#if state.kind === 'loading'}
		<p class="note" role="status">{i18n.t('game.loading')}</p>
	{:else if state.kind === 'failed'}
		<div class="note failed" role="alert">
			<p>{i18n.t('game.loadFailed')}</p>
			<Button onclick={host.retry}>{i18n.t('failure.retry')}</Button>
		</div>
	{/if}
	<div class="stage" {@attach host.attach}></div>
</div>

<style>
	/* As tall as what the strip leaves, or the whole screen without one: its actions along the top,
	   and the game under them, taking the rest. */
	.screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	.screen[hidden] {
		display: none;
	}

	/* In line with the game's column where the page sets its width (game-kit's --kit-column), as a
	   table centered on a wide screen does. */
	.actions {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		max-width: var(--kit-column, none);
		margin: 0 auto;
		padding: 8px 12px;
	}

	.end {
		display: flex;
		gap: 8px;
		margin-inline-start: auto;
	}

	/* A speaker in a ring, finger-sized, as the bar's gear is. */
	.sound {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 2px solid currentColor;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.sound svg {
		width: 24px;
		height: 24px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.sound .speaker {
		fill: currentColor;
	}

	@media (hover: hover) {
		.sound:hover {
			background: rgb(127 127 127 / 20%);
		}
	}

	.sound:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .sound:focus:not(:focus-visible) {
		outline: none;
	}

	.note {
		margin: 0;
		padding: 8px 16px;
		text-align: center;
		opacity: 0.8;
	}

	.failed {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		opacity: 1;
	}

	.failed p {
		margin: 0;
	}

	/* The game draws in its own element, which fills the stage, and scrolls there where it's longer. */
	.stage {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: auto;
	}

	.stage > :global(.game) {
		flex: 1;
		min-height: 0;
	}
</style>
