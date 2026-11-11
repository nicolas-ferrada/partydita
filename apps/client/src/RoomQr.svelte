<script lang="ts">
	// The room's link as a QR code, which a phone's camera opens, in the frame the screen's panels
	// open in, titled "Scan it with your phone's camera", with "Close": the code dark on light, with
	// its quiet zone, and the room's code under it. A tap outside, Escape and B close it too, and the
	// focus goes back to what had it. The frame comes with the entry, so that it opens at once, its
	// focus with it; the encoder is a chunk of its own, fetched as it first opens, and meanwhile the
	// code's place stays blank. Where it couldn't come, it says the device couldn't connect, with
	// "Try again", which fetches it again. The code is drawn on the device: nothing else is asked
	// of the network.
	import { FailureNote, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	// Its type alone: its code is a chunk of its own.
	import type { qrSquares as QrSquaresOf } from './qrCode';
	import ScreenPanel from './ScreenPanel.svelte';

	let {
		i18n,
		code,
		link,
		onClose,
	}: {
		i18n: I18n;
		/** The room's code, under its QR code. */
		code: string;
		/** The room's link, which the QR code carries. */
		link: string;
		onClose: () => void;
	} = $props();

	let encode = $state.raw<typeof QrSquaresOf>();
	let failed = $state(false);
	let fetching = false;
	const fetchEncoder = (): void => {
		if (fetching || encode !== undefined) return;
		fetching = true;
		failed = false;
		import('./qrCode').then(
			(module) => {
				fetching = false;
				encode = module.qrSquares;
			},
			() => {
				fetching = false;
				failed = true;
			},
		);
	};
	$effect(() => untrack(fetchEncoder));
	const squares = $derived(encode?.(link));
</script>

<ScreenPanel
	title={i18n.t('room.qrTitle')}
	close={i18n.t('room.qrClose')}
	busy={squares === undefined && !failed}
	{onClose}
>
	{#if failed}
		<FailureNote
			{i18n}
			note={{ kind: 'note', text: 'failure.offline', retry: true }}
			onRetry={fetchEncoder}
		/>
	{:else}
		<!-- The light square first, quiet zone and all, and the dark modules over it once the encoder
		     is there. Crisp edges, so that no seam shows between a row's modules and the next's. -->
		<svg
			class="qr"
			viewBox="0 0 {squares?.size ?? 1} {squares?.size ?? 1}"
			role="img"
			aria-label={link}
			shape-rendering="crispEdges"
		>
			<rect width="100%" height="100%" fill="#fff" />
			{#if squares}
				<path d={squares.path} fill="#000" />
			{/if}
		</svg>
	{/if}
	<p class="code">{code}</p>
</ScreenPanel>

<style>
	/* At least 200 px wide where the screen allows it, and no wider than a phone's camera needs. As
	   tall as wide on a screen too short for the dialog, which scrolls instead. */
	.qr {
		display: block;
		flex: none;
		align-self: center;
		width: min(240px, 100%);
		height: auto;
		aspect-ratio: 1;
		border-radius: 8px;
	}

	/* The room's code, big and set apart letter by letter, as the room's panel shows it, centered
	   with the space after its last letter on its other side too. */
	.code {
		margin: 0;
		text-indent: 0.15em;
		font:
			700 1.375rem ui-monospace,
			'SFMono-Regular',
			Menlo,
			Consolas,
			monospace;
		letter-spacing: 0.15em;
		text-align: center;
	}
</style>
