<script lang="ts">
	// The brand's logo, where a screen names the app: the first screen, the invited entry, the 2D
	// plaza, maintenance and the app that can't open. "Partydita" to screen readers. A file of its own,
	// never a data: URL in the code, which the browser fetches once and keeps. The page's splash
	// shows a larger copy of its own.
	import type { I18n } from '@partydita/ui';
	import logo from './logo.webp?no-inline';

	let { i18n }: { i18n: I18n } = $props();

	// Its size on screen, in CSS pixels: the file is three times it, for a screen as sharp as that.
	const HEIGHT = 30;
	const WIDTH = Math.round((HEIGHT * 339) / 90);
</script>

<img
	class="logo"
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
</style>
