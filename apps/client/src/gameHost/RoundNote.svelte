<script lang="ts">
	// What the app says in a round's place while the round's game isn't there, inside the screen of the
	// game that plays it: that its module loads, that it failed to, with "Try again", or, for a game
	// this version doesn't have, the card that says so in the production client's words, with the
	// platform's way to the new version where it has one. The room goes on meanwhile. A screen reader
	// reads it as it shows.
	import type { Platform } from '@partydita/core';
	import type { Readable } from '@partydita/game-kit';
	import { Button, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import type { RoundNote } from './rounds';

	let {
		i18n,
		note,
		retry,
		relaunch,
	}: {
		i18n: I18n;
		/** What it says now, and on every change. */
		note: Readable<RoundNote>;
		/** Loads the round's game again, after it failed. */
		retry: () => void;
		/** The platform's way to leave this version for the new one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const said = $derived(fromStore(note));

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

{#if said.current === 'loading'}
	<p class="note" role="status">{i18n.t('game.loading')}</p>
{:else if said.current === 'failed'}
	<div class="note failed" role="alert">
		<p>{i18n.t('game.loadFailed')}</p>
		<Button onclick={retry}>{i18n.t('failure.retry')}</Button>
	</div>
{:else}
	<div class="note missing" role="status">
		<p>{i18n.t('game.roundMissing')}</p>
		{#if relaunch.available}
			<Button onclick={leave}>{i18n.t(relaunch.label)}</Button>
		{/if}
	</div>
{/if}

<style>
	/* In the middle of the round's place, as the game's screen says it of a whole game. */
	.note {
		box-sizing: border-box;
		margin: 0;
		padding: 8px 16px;
		text-align: center;
		opacity: 0.8;
	}

	.failed,
	.missing {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		opacity: 1;
	}

	.note p {
		margin: 0;
	}

	/* The production client's card: its words heavy, with room around them. */
	.missing {
		padding: 24px;
		font-size: 17px;
		font-weight: 700;
	}
</style>
