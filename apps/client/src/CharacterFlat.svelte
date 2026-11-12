<script lang="ts">
	// A character drawn flat, from the front, where the 3D one can't be: the same body, accessory and
	// colors as the plaza draws, in its ink, from the plaza's own colors for each name. It's only a
	// picture: whoever shows it names it.
	import { ACCENT_COLORS, BODY_COLORS, INK } from '@partydita/plaza/characters';
	import type { Character } from '@partydita/protocol';

	let { character }: { character: Character } = $props();

	const body = $derived(BODY_COLORS[character.body]);
	const accent = $derived(ACCENT_COLORS[character.accent]);
	// The plaza's own white, as on the eyes and their light.
	const WHITE = ACCENT_COLORS.white;
	// The plaza's own pink, yellow and mint, as on the cheeks, a hat's band, a flower's heart and a
	// crown's gems.
	const { pink: PINK, yellow: YELLOW, mint: MINT } = BODY_COLORS;
	const GEMS = [
		{ x: 48, color: PINK },
		{ x: 60, color: YELLOW },
		{ x: 72, color: MINT },
	] as const;
</script>

<!-- In the avatar's own proportions, standing on the bottom edge, 120 units to each of its own. -->
<svg viewBox="0 0 120 136" aria-hidden="true" stroke={INK} stroke-linejoin="round">
	<!-- The feet, in a shade of the body, and the arms, behind it. -->
	{#each [44.4, 75.6] as x (x)}
		<ellipse cx={x} cy="126" rx="12" ry="7" fill={body} stroke-width="2.5" />
		<ellipse cx={x} cy="126" rx="12" ry="7" fill={INK} fill-opacity="0.28" stroke="none" />
	{/each}
	{#each [-1, 1] as side (side)}
		<ellipse
			cx={60 + side * 37}
			cy="94"
			rx="7"
			ry="13"
			fill={body}
			stroke-width="2.5"
			transform="rotate({side * -24} {60 + side * 37} 94)"
		/>
	{/each}
	<path
		d="M60 124.4C80 124.4 97.4 112 97.4 90.8C97.4 66 82 42.6 60 42.6C38 42.6 22.6 66 22.6 90.8C22.6 112 40 124.4 60 124.4Z"
		fill={body}
		stroke-width="3"
	/>
	{#if character.accessory === 'scarf'}
		<rect
			x="69.6"
			y="103"
			width="12"
			height="28"
			rx="3"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(-11 75.6 117)"
		/>
		<rect x="23" y="97" width="74" height="14" rx="7" fill={accent} stroke-width="2.5" />
	{/if}
	<!-- The face: the eyes' whites and pupils, with a glint, the cheeks and a smile. -->
	{#each [46.2, 73.8] as x (x)}
		<ellipse cx={x} cy="76.4" rx="11" ry="13" fill={WHITE} stroke-width="2.5" />
		<circle cx={x} cy="77.6" r="7" fill={INK} stroke="none" />
		<circle cx={x - 2.4} cy="73" r="2.4" fill={WHITE} stroke="none" />
		<ellipse
			cx={x < 60 ? 34.2 : 85.8}
			cy="92"
			rx="6.5"
			ry="3.8"
			fill={PINK}
			fill-opacity="0.55"
			stroke="none"
		/>
	{/each}
	<path d="M53.8 89Q60 96 66.2 89" fill="none" stroke-width="2.6" stroke-linecap="round" />

	{#if character.accessory === 'beanie'}
		<path d="M27.4 62A32.6 34.3 0 0 1 92.6 62Z" fill={accent} stroke-width="2.5" />
		<rect x="26.5" y="55" width="67" height="12" rx="6" fill={accent} stroke-width="2.5" />
		<rect
			x="26.5"
			y="55"
			width="67"
			height="12"
			rx="6"
			fill={INK}
			fill-opacity="0.15"
			stroke="none"
		/>
		<circle cx="60" cy="27" r="9" fill={accent} stroke-width="2.5" />
		<circle cx="60" cy="27" r="9" fill={WHITE} fill-opacity="0.4" stroke="none" />
	{:else if character.accessory === 'cap'}
		<path d="M27.6 62A32.4 32.4 0 0 1 92.4 62Z" fill={accent} stroke-width="2.5" />
		<ellipse cx="60" cy="63" rx="26" ry="6" fill={accent} stroke-width="2.5" />
		<ellipse cx="60" cy="63" rx="26" ry="6" fill={INK} fill-opacity="0.12" stroke="none" />
		<circle cx="60" cy="29.6" r="3.6" fill={accent} stroke-width="2" />
	{:else if character.accessory === 'tophat'}
		<g transform="rotate(-8 60 128)">
			<rect x="36.5" y="10.4" width="47" height="42" rx="2" fill={accent} stroke-width="2.5" />
			<rect x="35.4" y="41" width="49.2" height="8.4" fill={PINK} stroke-width="2" />
			<rect x="24" y="50.6" width="72" height="5" rx="2.5" fill={accent} stroke-width="2.5" />
			<rect
				x="24"
				y="50.6"
				width="72"
				height="5"
				rx="2.5"
				fill={INK}
				fill-opacity="0.1"
				stroke="none"
			/>
		</g>
	{:else if character.accessory === 'straw'}
		<ellipse cx="60" cy="54" rx="52.8" ry="7" fill={accent} stroke-width="2.5" />
		<path d="M34.8 54A25.2 26.5 0 0 1 85.2 54Z" fill={accent} stroke-width="2.5" />
		<path d="M34.8 54A25.2 26.5 0 0 1 85.2 54Z" fill={WHITE} fill-opacity="0.08" stroke="none" />
		<rect x="35.2" y="45.4" width="49.6" height="6.4" fill={PINK} stroke-width="2" />
	{:else if character.accessory === 'headphones'}
		<path
			d="M22.2 74A37.8 37.8 0 0 1 97.8 74"
			fill="none"
			stroke-width="10"
			stroke-linecap="round"
		/>
		<path
			d="M22.2 74A37.8 37.8 0 0 1 97.8 74"
			fill="none"
			stroke={accent}
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		{#each [21.6, 98.4] as x (x)}
			<rect x={x - 6} y="62.6" width="12" height="23" rx="5" fill={accent} stroke-width="2.5" />
		{/each}
	{:else if character.accessory === 'bow'}
		<ellipse
			cx="70.8"
			cy="48.8"
			rx="12"
			ry="7.8"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(-28.6 70.8 48.8)"
		/>
		<ellipse
			cx="88.8"
			cy="53.6"
			rx="12"
			ry="7.8"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(28.6 88.8 53.6)"
		/>
		<circle cx="79.8" cy="51.2" r="4.8" fill={accent} stroke-width="2" />
		<circle cx="79.8" cy="51.2" r="4.8" fill={INK} fill-opacity="0.12" stroke="none" />
	{:else if character.accessory === 'flower'}
		{#each [0, 1, 2, 3, 4] as i (i)}
			<circle
				cx={37.2 + Math.cos((i / 5) * Math.PI * 2) * 6.6}
				cy={56 - Math.sin((i / 5) * Math.PI * 2) * 6.6}
				r="5.4"
				fill={accent}
				stroke-width="2"
			/>
		{/each}
		<circle cx="37.2" cy="56" r="4.2" fill={YELLOW} stroke-width="2" />
	{:else if character.accessory === 'glasses'}
		{#each [46.2, 73.8] as x (x)}
			<circle cx={x} cy="76.4" r="13.5" fill="none" stroke-width="6" />
			<circle cx={x} cy="76.4" r="13.5" fill="none" stroke={accent} stroke-width="3" />
		{/each}
		<path d="M59.4 75.4H60.6" fill="none" stroke-width="6" />
		<path d="M58.5 75.4H61.5" fill="none" stroke={accent} stroke-width="3" />
	{:else if character.accessory === 'crown'}
		<path
			d="M41.4 45.8L39.6 30.2L46 18L52.5 30.2L60 16L67.5 30.2L74 18L80.4 30.2L78.6 45.8Z"
			fill={accent}
			stroke-width="2.5"
		/>
		{#each GEMS as gem (gem.x)}
			<circle cx={gem.x} cy="38" r="2.8" fill={gem.color} stroke-width="1.5" />
		{/each}
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
</style>
