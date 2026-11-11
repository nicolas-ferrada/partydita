<script lang="ts">
	// What the dialog that shares a game's result holds, a chunk of its own, fetched as it first
	// opens: the image, drawn on the device as the dialog opens, as it will be saved, scaled to fit
	// the screen, with "Getting the image ready…" while it's drawn; then the platform's button,
	// "Share" where the share sheet takes images and "Download image" where it doesn't, and after a
	// download, that it's done; or, where the platform can't share an image, as inside Discord, the
	// line that asks for a screenshot. Where sharing fails, or the image can't be drawn, it asks for a
	// screenshot too. Nothing in it moves. The image goes with its own line as its text.
	import type { Capability, ImageShare } from '@partydita/core';
	import { Button, type I18n, type Portraits } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { SharedGame } from '../gameHost/host';
	import { cardOf } from './card';
	import { drawStory, pageTools } from './draw';
	import { createOffer } from './offer';

	let {
		i18n,
		shared,
		game,
		imageShare,
		portraits,
		onShared,
	}: {
		i18n: I18n;
		/** The game's result, and which game it is. */
		shared: SharedGame;
		/** The game's name, in the language on screen. */
		game: string;
		/** The platform's way to share an image, or unavailable. */
		imageShare: Capability<ImageShare>;
		/** The 3D characters' portraits, which the image draws as avatars where the page rendered them. */
		portraits: Portraits | undefined;
		/** It was shared: the dialog closes. */
		onShared: () => void;
	} = $props();

	// Drawn once, as it opens, in the language on screen then.
	const offer = untrack(() => {
		const card = cardOf(shared.result, {
			game,
			line: i18n.t('shareImage.line'),
			app: i18n.t('app.name'),
		});
		return createOffer({
			draw: () => drawStory(card, pageTools(document, window, portraits)),
			share: imageShare,
			address: {
				create: (png) => URL.createObjectURL(png),
				free: (url) => URL.revokeObjectURL(url),
			},
			name: `partydita-${shared.game}.png`,
			text: card.line,
			onShared: () => onShared(),
		});
	});
	$effect(() => () => offer.end());

	const offerState = fromStore(offer);
	const now = $derived(offerState.current);
	const failed = $derived(now.kind === 'failed' || (now.kind === 'shown' && now.note === 'failed'));
	// The one line under the image, which screen readers hear as it changes.
	const said = $derived.by(() => {
		if (now.kind === 'drawing') return i18n.t('shareImage.drawing');
		if (failed) return i18n.t('shareImage.failed');
		if (!imageShare.available) return i18n.t('shareImage.screenshot');
		return now.kind === 'shown' && now.note === 'downloaded' ? i18n.t('shareImage.downloaded') : '';
	});
</script>

<div class="share">
	<div class="image">
		{#if now.kind === 'shown'}
			<img src={now.url} alt={i18n.t('shareImage.alt', { game })} />
		{/if}
	</div>
	{#if imageShare.available && now.kind === 'shown' && !failed}
		<div class="send">
			<Button onclick={offer.press}>{i18n.t(imageShare.label)}</Button>
		</div>
	{/if}
	<p class="said" role="status">{said}</p>
</div>

<style>
	.share {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
	}

	/* The image's place, a phone's story, as large as the screen leaves it under the panel's title
	   and over its button, never larger than it reads well. There while it's drawn, so that nothing
	   moves as it comes. */
	.image {
		width: min(100%, 360px, calc((100vh - 220px) * 9 / 16));
		width: min(100%, 360px, calc((100dvh - 220px) * 9 / 16));
		aspect-ratio: 9 / 16;
		overflow: hidden;
		border-radius: 12px;
		background: rgb(255 255 255 / 6%);
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.send {
		display: flex;
		justify-content: center;
	}

	/* There while it says nothing too, so that screen readers hear what it comes to say. */
	.said {
		margin: 0;
		opacity: 0.85;
		text-align: center;
	}
</style>
