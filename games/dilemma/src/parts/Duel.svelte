<script lang="ts">
	// The dilemma's two halves, as the production client's duel, taking the rest of the phase's
	// height: one over the other, or side by side, the first on the left, as the layout says, and the
	// "or" disc on the seam over both, which takes no tap. It measures its own height, and its halves
	// are compact where each would be lower than the production client's short half, the disc then
	// smaller. Each half is its phase's, drawn knowing whether it's compact.
	import type { DilemmaSide } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { compactOf, discSize, DUEL_GAP } from '../duel';

	let {
		sideBySide,
		or,
		half,
	}: {
		sideBySide: boolean;
		/** The disc's word. */
		or: string;
		/** The half of a side, compact or not. */
		half: Snippet<[side: DilemmaSide, compact: boolean]>;
	} = $props();

	let height = $state<number>();
	const compact = $derived(compactOf(height, sideBySide));
	const disc = $derived(discSize(sideBySide, compact));
</script>

<div class={{ duel: true, side: sideBySide }} style:gap="{DUEL_GAP}px" bind:clientHeight={height}>
	<div class="cell">{@render half(0, compact)}</div>
	<div class="cell">{@render half(1, compact)}</div>
	<span class={{ or: true, compact }} style:--disc="{disc}px" aria-hidden="true">{or}</span>
</div>

<style>
	.duel {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	.side {
		flex-direction: row;
	}

	/* Each half's place, the same for both, which what it holds fills. */
	.cell {
		display: grid;
		flex: 1 1 0;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		min-width: 0;
		min-height: 0;
	}

	/* The production client's disc: ink, ringed in white, its word in white at a share of its size. */
	.or {
		position: absolute;
		top: 50%;
		left: 50%;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: var(--disc);
		height: var(--disc);
		border: 5px solid #fff;
		border-radius: 50%;
		background: var(--kit-ink);
		color: #fff;
		font-size: calc(var(--disc) * 0.42);
		font-weight: 900;
		line-height: 1;
		pointer-events: none;
		transform: translate(-50%, -50%);
	}

	.or.compact {
		border-width: 3px;
	}
</style>
