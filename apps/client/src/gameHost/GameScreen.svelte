<script lang="ts">
	// A game's screen at its table: the way back to the plaza and, while the plaza draws, the switch
	// that hides it, with a note when the plaza hid itself for being too slow, over the stage the host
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
		onBack,
		onTogglePlaza,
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
		onBack: () => void;
		onTogglePlaza: () => void;
	} = $props();
</script>

<div class="screen" hidden={!shown}>
	<div class="actions">
		<Button quiet onclick={onBack}>{i18n.t('table.back')}</Button>
		{#if canHide}
			<Button quiet onclick={onTogglePlaza}>
				{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
			</Button>
		{/if}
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

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px;
		padding: 8px 12px;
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
