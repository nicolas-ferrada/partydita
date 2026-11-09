<script lang="ts">
	// A game's header with the player's points in its row, as every game lays it out, for the tests
	// alone: never imported by a game.
	import Header from './Header.svelte';
	import ScoreChip from './ScoreChip.svelte';
	import type { KitTranslate } from './texts';

	let { kit, total }: { kit: KitTranslate; total: number | null } = $props();
</script>

<Header {kit} title="Hand 2/5" deadline={null} clock={{ now: () => 0 }}>
	{#snippet score()}
		<ScoreChip {kit} {total} onopen={() => {}} />
	{/snippet}
</Header>
