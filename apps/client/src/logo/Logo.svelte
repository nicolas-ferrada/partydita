<script lang="ts">
	// The brand's logo, where a screen names the app: the invited entry, the 2D plaza, maintenance
	// and the app that can't open; and atop a title screen's card on a computer, larger. "Partydita"
	// to screen readers. A file of its own, never a data: URL in the code, which the browser fetches
	// once and keeps. The page's splash shows a larger copy of its own.
	import type { I18n } from '@partydita/ui';
	import logo from './logo.webp?no-inline';

	let {
		i18n,
		title = false,
	}: {
		i18n: I18n;
		/** Atop a title screen's card, as the entry's: larger on a computer. */
		title?: boolean;
	} = $props();

	// Its size on screen, in CSS pixels: the file is three times it, for a screen as sharp as that.
	const HEIGHT = 30;
	const WIDTH = Math.round((HEIGHT * 339) / 90);
</script>

<img
	class={{ logo: true, title }}
	src={logo}
	alt={i18n.t('app.name')}
	width={WIDTH}
	height={HEIGHT}
	decoding="async"
/>

<style>
	/* Never wider than its place, its shape kept. */
	.logo {
		display: block;
		flex: none;
		max-width: 100%;
		height: auto;
	}

	/* Atop a title card on a computer, as tall as the theme says, its width from its shape. */
	:global([data-layout='computer']) .title {
		width: auto;
		height: var(--ui-size-title-logo);
	}
</style>
