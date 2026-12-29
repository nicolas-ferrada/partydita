<script lang="ts">
	// A guest's link as a QR code, dark on its light square, as wide as its place.
	import { qrSquares } from '../qrCode';

	let { link, label }: { link: string; label: string } = $props();

	const squares = $derived(qrSquares(link));
</script>

<svg
	viewBox="0 0 {squares.size} {squares.size}"
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
>
	<rect width="100%" height="100%" />
	<path d={squares.path} />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1;
		border-radius: 6%;
	}

	rect {
		fill: var(--ui-qr-light);
	}

	path {
		fill: var(--ui-qr-dark);
	}
</style>
