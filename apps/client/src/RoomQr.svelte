<script lang="ts">
	// The room's link as a QR code, which a phone's camera opens, in a sheet titled "Scan it with
	// your phone's camera", with "Close": the code dark on its light square, the theme's one light
	// surface, with its quiet zone, and the room's code under it, big and set apart. A tap outside,
	// Escape and B close it too, and the focus goes back to what had it. The frame comes with the
	// entry, so that it opens at once, its focus with it; the encoder is a chunk of its own, fetched
	// as it first opens, and meanwhile the code's place stays blank. Where it couldn't come, it says
	// the device couldn't connect, with "Try again", which fetches it again, or, where a newer build
	// took it away, that a new version is ready, with the platform's relaunch. The code is drawn on
	// the device: nothing else is asked of the network.
	import type { Platform, VersionCheck } from '@partydita/core';
	import { ChunkFailureNote, Sheet, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	// Its types alone: its code is a chunk of its own.
	import type * as QrCode from './qrCode';
	import { createChunk } from './version/chunk.svelte';

	let {
		i18n,
		code,
		link,
		version,
		relaunch,
		onClose,
	}: {
		i18n: I18n;
		/** The room's code, under its QR code. */
		code: string;
		/** The room's link, which the QR code carries. */
		link: string;
		/** Asked where the encoder didn't come, whether a newer build took it away. */
		version: VersionCheck;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
		onClose: () => void;
	} = $props();

	const encoder = untrack(() =>
		createChunk((): Promise<typeof QrCode> => import('./qrCode'), version),
	);
	$effect(() => void untrack(encoder.fetch));
	const failed = $derived(encoder.failed);
	const squares = $derived(encoder.module?.qrSquares(link));
</script>

<Sheet
	title={i18n.t('room.qrTitle')}
	close={i18n.t('room.qrClose')}
	busy={squares === undefined && failed === undefined}
	{onClose}
>
	{#if failed}
		<ChunkFailureNote {i18n} {failed} {relaunch} onRetry={encoder.fetch} />
	{:else}
		<!-- The light square first, quiet zone and all, and the dark modules over it once the encoder
		     is there: never light on dark, which many cameras can't read. Crisp edges, so that no
		     seam shows between a row's modules and the next's. -->
		<svg
			class="qr"
			viewBox="0 0 {squares?.size ?? 1} {squares?.size ?? 1}"
			role="img"
			aria-label={link}
			shape-rendering="crispEdges"
		>
			<rect class="light" width="100%" height="100%" />
			{#if squares}
				<path class="dark" d={squares.path} />
			{/if}
		</svg>
	{/if}
	<p class="code">{code}</p>
</Sheet>

<style>
	/* At least 200 px wide where the screen allows it, and no wider than a phone's camera needs. As
	   tall as wide on a screen too short for the sheet, which scrolls instead. A card's corners,
	   which cut only into the quiet zone. */
	.qr {
		display: block;
		flex: none;
		align-self: center;
		width: min(240px, 100%);
		height: auto;
		aspect-ratio: 1;
		border-radius: var(--ui-radius-card);
	}

	.light {
		fill: var(--ui-qr-light);
	}

	.dark {
		fill: var(--ui-qr-dark);
	}

	/* The room's code, big and set apart letter by letter, as Friends' head shows it, centered with
	   the space after its last letter on its other side too. */
	.code {
		margin: 0;
		text-indent: 0.15em;
		font: var(--ui-text-title);
		letter-spacing: 0.15em;
		text-align: center;
	}
</style>
