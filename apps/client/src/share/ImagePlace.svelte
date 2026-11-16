<script lang="ts">
	// The place of a shared image, in its shape, for the image and for the shape that waits for it, so
	// that the two take the same place: a game's story or the night's postcard, as large as the sheet
	// leaves it under its handle, its title and its paddings, and over the button and the line under
	// it (--chrome), so that the button shows with it; on a computer, the panel also keeps clear of the
	// rows of the gear and Play. Never larger than it reads well, nor so small, on a screen as short as
	// a phone's turned sideways, that it doesn't: the sheet scrolls there.
	import type { Snippet } from 'svelte';
	import type { ImageSize } from './sizes';

	let { size, children }: { size: ImageSize; children: Snippet } = $props();
</script>

<div class="image" style:--ratio={size.width / size.height}>{@render children()}</div>

<style>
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
</style>
