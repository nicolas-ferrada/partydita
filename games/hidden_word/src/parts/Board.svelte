<script lang="ts">
	// The word on its board, as the production client's: its words in a centered wrap, none ever
	// broken, its tiles as big as the longest word lets them be. A hidden tile is empty and raised over
	// a line in the theme's edge, an uncovered one shows its letter over a line in the mint of what's
	// found, beating once as it shows, and a letter the player types while risking the word sits in its
	// tile drawn as a field. A separator, as a hyphen, shows with no tile. Drawn whole, as in the word's
	// result, every letter beats at once.
	import { Pop } from '@partydita/game-kit';
	import { boardWords, TILE_GAP, tileSize } from '../board';

	let {
		board,
		round,
		typed = [],
	}: {
		board: readonly (string | null)[];
		/** The word's number: a new word's letters beat as they show. */
		round: number;
		/** The letters typed into the hidden tiles while the word is risked, in order. */
		typed?: readonly string[];
	} = $props();

	/** The board's width once it's laid out; until then, the production client's guess. */
	let width = $state<number>();
	const size = $derived(tileSize(width ?? 360, board));
	const words = $derived(boardWords(board, typed));
</script>

<div class="board" bind:clientWidth={width} style:--tile="{size}px" style:--gap="{TILE_GAP}px">
	{#each words as word, at (at)}
		<span class="word">
			{#each word as cell (cell.index)}
				{#if cell.kind === 'separator'}
					<span class="cell separator">{cell.text}</span>
				{:else}
					<span class={['cell', 'tile', cell.kind]}>
						{#if cell.kind === 'shown'}
							<Pop trigger="r{round}-{cell.index}" to={1.3}>{cell.text}</Pop>
						{:else}
							{cell.text}
						{/if}
					</span>
				{/if}
			{/each}
		</span>
	{/each}
</div>

<style>
	/* Its words in a centered wrap, each a row that never breaks. */
	.board {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--ui-space-3) calc(var(--tile) * 0.7);
	}

	.word {
		display: flex;
		gap: var(--gap);
	}

	.cell {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		height: calc(var(--tile) * 1.2);
		font-size: calc(var(--tile) * 0.62);
		font-weight: 900;
		line-height: 1;
	}

	/* Its lines drawn inside it, so that its letter keeps the tile's middle. */
	.tile {
		width: var(--tile);
		border-radius: calc(var(--tile) * 0.18);
	}

	.hidden {
		background: var(--ui-raised);
		box-shadow: inset 0 -3px 0 var(--ui-border);
	}

	.shown {
		background: var(--ui-surface);
		box-shadow: inset 0 -3px 0 var(--ui-success);
	}

	/* As a field: sunk, inside its edge. */
	.typed {
		background: var(--ui-sunken);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
	}

	.separator {
		width: calc(var(--tile) * 0.5);
	}
</style>
