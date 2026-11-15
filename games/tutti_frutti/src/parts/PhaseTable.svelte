<script lang="ts">
	// The table's row in a phase (`table.ts`), game-kit's, with the game's points and, in the
	// players' categories, how many are done in their words: on a computer, under the header, with
	// the phase's room under it; on a phone, the who's-done row where the phase has one, and
	// nothing anywhere else.
	import { TableRow } from '@partydita/game-kit';
	import type { Play } from '../play';
	import type { PhaseTable } from '../table';

	let { shown, play }: { shown: PhaseTable; play: Play } = $props();

	const words = $derived(
		shown.counted
			? play.t('category.progress', {
					done: shown.table.count.ready,
					total: shown.table.count.total,
				})
			: undefined,
	);
</script>

<div class={{ table: true, phone: shown.phone }}>
	<TableRow kit={play.kit} chips={shown.table.chips} {words} points={play.points} />
</div>

<style>
	/* A phone shows it only where the phase has its who's-done row. */
	:global(html:not([data-layout='computer'])) .table:not(.phone) {
		display: none;
	}

	:global(html[data-layout='computer']) .table {
		margin-bottom: var(--ui-space-4);
	}
</style>
