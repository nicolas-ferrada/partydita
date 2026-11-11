<script lang="ts">
	// The card that says this version doesn't have a game the room names, the game running or the one
	// picked, with the platform's way to a version that has it, in the platform's words: a reload, or
	// closing the Activity, which come back to the same room. The room goes on meanwhile. Its button
	// takes the focus as the card first comes within reach, for Enter, Space and a gamepad's A, and a
	// screen reader reads the card with it. Where the platform has no way, it only tells.
	import type { Platform } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	let {
		i18n,
		relaunch,
		reached,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for a newer one. */
		relaunch: Platform['relaunch'];
		/** Whether the card is within reach now: nothing covers it, and its place shows. */
		reached: boolean;
	} = $props();

	const id = $props.id();

	// Once per showing, so that it never takes the focus back from where the player moved it.
	let taken = false;
	// Runs again as the card comes within reach.
	const takeFocus: Attachment<HTMLElement> = (card) => {
		if (!reached || taken) return;
		taken = true;
		const button = card.querySelector('button');
		// Once what kept its place out of reach, as a cover that just went, is out of the way too.
		void tick().then(() => button?.focus());
	};

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

{#if relaunch.available}
	<section class="card" aria-labelledby="{id}-line" {@attach takeFocus}>
		<p id="{id}-line">{i18n.t(relaunch.missingGame)}</p>
		<Button onclick={leave} describedby="{id}-line">{i18n.t(relaunch.label)}</Button>
	</section>
{:else}
	<section class="card" role="status" aria-labelledby="{id}-line">
		<p id="{id}-line">{i18n.t('game.missing')}</p>
	</section>
{/if}

<style>
	/* In the plaza's ink, as the notices are, with the warm edge of the notice that a new version is
	   ready: the line, and its button under it. */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border: 2px solid #ffb27a;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		text-align: center;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	p {
		margin: 0;
		font-weight: 700;
	}
</style>
