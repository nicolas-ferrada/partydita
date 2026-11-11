<script lang="ts">
	// The production client's look for whatever a game draws inside it: its palette, which each piece
	// reads as a custom property, its type, Roboto, which the app ships and the page declares, with
	// the system's font only while it comes or for a character it lacks, and the width a card, a lone
	// button or a field keeps of its own, the production client's column's (--kit-piece), centered
	// where the page gives the column more room. It takes no room of its own.
	import type { Snippet } from 'svelte';
	import { COLUMN_WIDTH } from './column';
	import { PALETTE, rgbOf } from './palette';

	let { children }: { children: Snippet } = $props();
</script>

<div
	class="theme"
	style:--kit-top={PALETTE.top}
	style:--kit-bottom={PALETTE.bottom}
	style:--kit-pink={PALETTE.pink}
	style:--kit-pink-words={PALETTE.pinkWords}
	style:--kit-yellow={PALETTE.yellow}
	style:--kit-mint={PALETTE.mint}
	style:--kit-coral={PALETTE.coral}
	style:--kit-red={PALETTE.red}
	style:--kit-sky={PALETTE.sky}
	style:--kit-lilac={PALETTE.lilac}
	style:--kit-orange={PALETTE.orange}
	style:--kit-ink={PALETTE.ink}
	style:--kit-muted={PALETTE.muted}
	style:--kit-note={PALETTE.note}
	style:--kit-picked={PALETTE.picked}
	style:--kit-on-picked={PALETTE.onPicked}
	style:--kit-on-surface={PALETTE.onSurface}
	style:--kit-on-surface-variant={PALETTE.onSurfaceVariant}
	style:--kit-error={PALETTE.error}
	style:--kit-outline={PALETTE.outline}
	style:--kit-outline-variant={PALETTE.outlineVariant}
	style:--kit-on-pink={PALETTE.onPink}
	style:--kit-sheet={PALETTE.sheet}
	style:--kit-menu={PALETTE.menu}
	style:--kit-dialog={PALETTE.dialog}
	style:--kit-track={PALETTE.track}
	style:--kit-top-rgb={rgbOf(PALETTE.top)}
	style:--kit-bottom-rgb={rgbOf(PALETTE.bottom)}
	style:--kit-pink-rgb={rgbOf(PALETTE.pink)}
	style:--kit-yellow-rgb={rgbOf(PALETTE.yellow)}
	style:--kit-ink-rgb={rgbOf(PALETTE.ink)}
	style:--kit-on-surface-rgb={rgbOf(PALETTE.onSurface)}
	style:--kit-piece="{COLUMN_WIDTH}px"
>
	{@render children()}
</div>

<style>
	/* Its custom properties and its type pass on to what it holds, whose boxes are laid out as if it
	   weren't there. The production client's text is 14px, a little spaced. */
	.theme {
		display: contents;
		color: #fff;
		font-family:
			Roboto,
			system-ui,
			-apple-system,
			'Segoe UI',
			sans-serif;
		font-size: 14px;
		line-height: 1.43;
		letter-spacing: 0.25px;
	}
</style>
