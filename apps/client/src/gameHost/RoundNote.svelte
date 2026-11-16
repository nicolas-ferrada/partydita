<script lang="ts">
	// What the app says in a round's place while the round's game isn't there, inside the screen of the
	// game that plays it: that its module loads, with the shape of a game's screen where that lasts,
	// that it failed to, with "Try again", or, for a game this version doesn't have, the card that
	// says so, with the platform's way to a version that has it, in the platform's words, as wherever
	// the room names such a game; where the platform has no way, it only tells. The room goes on
	// meanwhile. A screen reader reads it as it shows, and the card's button takes the focus as it
	// does.
	import type { Platform } from '@partydita/core';
	import type { Readable } from '@partydita/game-kit';
	import { Button, Wait, type I18n } from '@partydita/ui';
	import type { Attachment } from 'svelte/attachments';
	import { fromStore } from 'svelte/store';
	import GameShape from './GameShape.svelte';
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

	const takeFocus: Attachment<HTMLElement> = (card) => {
		card.querySelector('button')?.focus();
	};
</script>

{#if said.current === 'loading'}
	<Wait waiting label={i18n.t('game.loading')}>
		{#snippet shape()}
			<GameShape />
		{/snippet}
	</Wait>
{:else if said.current === 'failed'}
	<div class="note failed" role="alert">
		<p>{i18n.t('game.loadFailed')}</p>
		<Button onclick={retry}>{i18n.t('failure.retry')}</Button>
	</div>
{:else if relaunch.available}
	<div class="note missing" role="status" {@attach takeFocus}>
		<p>{i18n.t(relaunch.missingGame)}</p>
		<Button onclick={leave}>{i18n.t(relaunch.label)}</Button>
	</div>
{:else}
	<div class="note missing" role="status">
		<p>{i18n.t('game.missing')}</p>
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
