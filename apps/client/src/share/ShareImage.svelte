<script lang="ts">
	// What the sheet that shares a game's result holds, a chunk of its own, fetched as it first
	// opens: the image, a game's story or the night's postcard, drawn on the device as the sheet opens,
	// as it will be saved, scaled to fit the screen, with "Getting the image ready…" in its place while
	// it's drawn; then the platform's button, the screen's main action, "Share" where the share sheet
	// takes images, "Download image" where it doesn't and "Share on Discord" in Discord on a computer,
	// and after a download, that it's done; or, where the platform can't share an image, as in
	// Discord's apps on a phone, the line that asks for a screenshot.
	// Where sharing fails, or the image can't be drawn, it asks for a screenshot too. Nothing in it
	// moves. The image goes with the app's line as its text.
	import type { Capability, ImageShare } from '@partydita/core';
	import { Button, type I18n, type Portraits } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { SharedGame } from '../gameHost/host';
	import { drawImage, pageTools } from './draw';
	import { createOffer } from './offer';
	import { planOf } from './plan';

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
		/** It was shared: the sheet closes. */
		onShared: () => void;
	} = $props();

	// Drawn once, as it opens, in the language on screen then.
	const { plan, offer } = untrack(() => {
		const line = i18n.t('shareImage.line');
		const plan = planOf(shared.result, {
			game,
			line,
			app: i18n.t('app.name'),
			locale: i18n.locale,
		});
		const offer = createOffer({
			draw: () => drawImage(plan, pageTools(document, window, portraits)),
			share: imageShare,
			address: {
				create: (png) => URL.createObjectURL(png),
				free: (url) => URL.revokeObjectURL(url),
			},
			name: `partydita-${shared.game}.png`,
			text: line,
			onShared: () => onShared(),
		});
		return { plan, offer };
	});
	$effect(() => () => offer.end());

	const offerState = fromStore(offer);
	const now = $derived(offerState.current);
	const failed = $derived(now.kind === 'failed' || (now.kind === 'shown' && now.note === 'failed'));
	// The one line that says what changes, which screen readers hear as it changes: in the image's
	// place while it's drawn, and under the image after.
	const said = $derived.by(() => {
		if (now.kind === 'drawing') return i18n.t('shareImage.drawing');
		if (failed) return i18n.t('shareImage.failed');
		if (!imageShare.available) return i18n.t('shareImage.screenshot');
		return now.kind === 'shown' && now.note === 'downloaded' ? i18n.t('shareImage.downloaded') : '';
	});
</script>

<div class="share">
	<div class="image" style:--ratio={plan.size.width / plan.size.height}>
		{#if now.kind === 'shown'}
			<img src={now.url} alt={i18n.t('shareImage.alt', { game })} />
		{/if}
	</div>
	{#if imageShare.available && now.kind === 'shown' && !failed}
		<Button wide onclick={offer.press}>{i18n.t(imageShare.label)}</Button>
	{/if}
	<p class={{ said: true, drawing: now.kind === 'drawing' }} role="status">{said}</p>
</div>

<style>
	/* The image's place, then the platform's button under it, then the line that says what changed.
	   While it's drawn, that line sits in the image's place, over it. */
	.share {
		display: grid;
		justify-items: center;
		gap: var(--ui-space-4);
	}

	/* The image's place, in its shape, its width over its height (--ratio): a phone's story or the
	   night's postcard, as large as the sheet leaves it under its handle, its title and its paddings,
	   and over the button and the line under it (--chrome), so that the button shows with it; on a
	   computer, the panel also keeps clear of the rows of the gear and Play. Never larger than it
	   reads well, nor so small, on a screen as short as a phone's turned sideways, that it doesn't:
	   the sheet scrolls there. There while it's drawn, on a card, so that nothing moves as it comes. */
	.image {
		--chrome: calc(280px + env(safe-area-inset-top) + env(safe-area-inset-bottom));
		grid-area: 1 / 1;
		/* Safari before 15.4 has no dvh, and keeps the first. */
		width: min(100%, 360px, max(160px, (100vh / var(--ui-scale) - var(--chrome)) * var(--ratio)));
		width: min(100%, 360px, max(160px, (100dvh / var(--ui-scale) - var(--chrome)) * var(--ratio)));
		aspect-ratio: var(--ratio);
		overflow: hidden;
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global(html[data-layout='computer']) .image {
		--chrome: calc(390px + env(safe-area-inset-top) + env(safe-area-inset-bottom));
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* There while it says nothing too, so that screen readers hear what it comes to say. */
	.said {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}

	.drawing {
		grid-area: 1 / 1;
		align-self: center;
		padding: 0 var(--ui-space-4);
	}
</style>
