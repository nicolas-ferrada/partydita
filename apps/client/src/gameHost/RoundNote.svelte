<script lang="ts">
	// What the app says in a round's place while the round's game isn't there, inside the screen of
	// the game that plays it: that its module loads, with the shape of a game's screen where that
	// lasts, where the round's game will be, which stays its least once it showed, the game coming in
	// once it has gone; that it failed to, with "Try again", or, where a newer build took its module
	// away, that a new version is ready, with the platform's relaunch; or, for a game this version
	// doesn't have, the card that says so, with the platform's way to a version that has it, in the
	// platform's words, as wherever the room names such a game; where the platform has no way, it only
	// tells. The room goes on meanwhile. A screen reader reads it as it shows, and the card's button
	// takes the focus as it does.
	import type { Platform, WaitLook } from '@partydita/core';
	import type { Readable } from '@partydita/game-kit';
	import { Button, Wait, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { fromStore } from 'svelte/store';
	import GameShape from './GameShape.svelte';
	import type { RoundNote } from './rounds';

	let {
		i18n,
		note,
		retry,
		show,
		relaunch,
	}: {
		i18n: I18n;
		/** What it says now, and on every change. */
		note: Readable<RoundNote>;
		/** Loads the round's game again, after it failed. */
		retry: () => void;
		/** Shows the round's game, once it came and the wait is over. */
		show: () => void;
		/** The platform's way to leave this version for the new one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const said = $derived(fromStore(note));

	// The wait's look, as it starts, unseen while the game loads, and as it changes: one wait for as
	// long as the note shows, so that a shape that showed stays its least once the game came.
	let look = $state<WaitLook>(untrack(() => (said.current === 'loading' ? 'unseen' : 'over')));

	// The round's game shows once it came and the wait's shape has gone, or at once where none showed.
	// Out of this run of the effects, since showing it takes this note away.
	$effect(() => {
		if (said.current === 'came' && look === 'over') queueMicrotask(show);
	});

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};

	const takeFocus: Attachment<HTMLElement> = (card) => {
		card.querySelector('button')?.focus();
	};
</script>

<div class="coming">
	<Wait
		waiting={said.current === 'loading'}
		label={i18n.t('game.loading')}
		onLook={(next) => (look = next)}
	>
		{#snippet shape()}
			<GameShape />
		{/snippet}
	</Wait>
</div>
<!-- Why the game isn't there, once the wait's shape has gone. -->
{#if look === 'over'}
	{#if said.current === 'failed'}
		<div class="note failed" role="alert">
			<p>{i18n.t('game.loadFailed')}</p>
			<Button onclick={retry}>{i18n.t('failure.retry')}</Button>
		</div>
	{:else if said.current === 'outdated'}
		<div class="note failed" role="alert">
			<p>{i18n.t('newVersion.title')}</p>
			{#if relaunch.available}
				<Button onclick={leave}>{i18n.t(relaunch.label)}</Button>
			{/if}
		</div>
	{:else if said.current === 'missing' && relaunch.available}
		<div class="note missing" role="status" {@attach takeFocus}>
			<p>{i18n.t(relaunch.missingGame)}</p>
			<Button onclick={leave}>{i18n.t(relaunch.label)}</Button>
		</div>
	{:else if said.current === 'missing'}
		<div class="note missing" role="status">
			<p>{i18n.t('game.missing')}</p>
		</div>
	{/if}
{/if}

<style>
	/* Where the round's game will be: over the whole of the round's place, as the game that plays the
	   rounds lays a round's game out, the shape a game's screen as tall as the place, so that the game
	   fades in where its shape stood. Nothing in it takes a press, which the card in the middle of the
	   place takes. */
	.coming {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		pointer-events: none;
	}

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
