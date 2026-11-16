<script lang="ts">
	// The shape of a group of rows on its way (Rows.svelte, Row.svelte), as a list of people or of
	// games: the group on the surface tone, with a thin raised line between its rows, each a row's
	// height at least, with an avatar's disc where the rows start with one, its words, a title over a
	// quieter line or a title alone, each row's a little longer or shorter than the one before, as
	// names are, and something at its end where the rows have it, as a level's chip. Screen readers
	// skip it, as every piece of a shape.
	import Skeleton from './Skeleton.svelte';

	let {
		count,
		face,
		lines = 2,
		end = false,
	}: {
		/** How many rows. */
		count: number;
		/** An avatar's disc at each row's start, this many CSS pixels across. */
		face?: number | undefined;
		/** A title over a quieter line, or a title alone. */
		lines?: 1 | 2;
		/** Something at each row's end, as a level's chip. */
		end?: boolean;
	} = $props();

	// Each row's title's width, in turn.
	const WIDTHS = ['62%', '46%', '70%', '54%'];
	const rows = $derived(
		Array.from({ length: count }, (_, row) => WIDTHS[row % WIDTHS.length] ?? '100%'),
	);
</script>

<div class="rows" aria-hidden="true">
	{#each rows as width, row (row)}
		<div class="row">
			{#if face}
				<Skeleton round width="{face}px" />
			{/if}
			<div class="words">
				<Skeleton text="option" {width} />
				{#if lines === 2}
					<Skeleton text="small" width="36%" />
				{/if}
			</div>
			{#if end}
				<Skeleton
					width="calc(2.5 * var(--ui-size-chip))"
					height="var(--ui-size-chip)"
					radius="chip"
				/>
			{/if}
		</div>
	{/each}
</div>

<style>
	.rows {
		display: flex;
		flex-direction: column;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.row {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
	}

	.row:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
</style>
