<script lang="ts">
	// The shape of the table while its room comes, laid out as the table lays out a lobby (TableStage),
	// so that what comes lands where it stood: for the host, the strip of games over the lobby, the
	// recommended game's square larger, as the room will pick it (GameStrip); the lobby's shape under
	// it (GameShape).
	import { Skeleton } from '@partydita/ui';
	import { recommendedOf, tileOrder } from './choice';
	import GameShape from './GameShape.svelte';
	import GameStrip from './GameStrip.svelte';
	import type { ListedGame } from './registry';
	import TableStage from './TableStage.svelte';

	let {
		games,
		hosting,
	}: {
		/** The games launched from here, whose squares the strip stands for. */
		games: readonly ListedGame[];
		/** Whether the player will host the room, as one who creates it does. */
		hosting: boolean;
	} = $props();

	const recommended = $derived(recommendedOf(games));
</script>

<TableStage>
	{#snippet head()}
		{#if hosting}
			<GameStrip items={tileOrder(games)} picked={(game) => game === recommended}>
				{#snippet tile()}
					<Skeleton surface height="100%" radius="tile" />
				{/snippet}
			</GameStrip>
		{/if}
	{/snippet}
	<GameShape lobby />
</TableStage>
