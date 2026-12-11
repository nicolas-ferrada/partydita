<script lang="ts">
	// The table's one shape while anything it shows is on its way, laid out as the table lays out a
	// lobby (TableStage), so that what comes lands where it stood: as `shape` says (tableWait.ts), the
	// host's strip of games over the lobby, the square of the game the room will hold larger (GameStrip);
	// and the lobby's shape under it, as many in it as the room has, and over its name what the lobby
	// says there (GameShape).
	import { Skeleton } from '@partydita/ui';
	import { tileOrder } from './choice';
	import GameShape from './GameShape.svelte';
	import GameStrip from './GameStrip.svelte';
	import type { ListedGame } from './registry';
	import TableStage from './TableStage.svelte';
	import type { TableShape } from './tableWait';

	let {
		games,
		shape,
	}: {
		/** The games launched from here, whose squares the strip stands for. */
		games: readonly ListedGame[];
		/** What the shape lays out. */
		shape: TableShape;
	} = $props();
</script>

<TableStage>
	{#snippet head()}
		{#if shape.strip}
			{@const picked = shape.strip.picked}
			<GameStrip items={tileOrder(games)} picked={(game) => game === picked}>
				{#snippet tile()}
					<span class="square">
						<Skeleton surface width="var(--side)" height="var(--side)" radius="tile" />
					</span>
					<span class="name"><Skeleton text="key" width="70%" /></span>
				{/snippet}
			</GameStrip>
		{/if}
	{/snippet}
	<GameShape lobby {...shape.lobby} strip={shape.strip !== null} />
</TableStage>

<style>
	/* A game's square and its name's first line, where the strip lays them (GameStrip's --pick,
	   --side and --name-gap): the strip keeps the name's two lines. */
	.square,
	.name {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.square {
		height: var(--pick);
	}

	.name {
		margin-top: var(--name-gap);
	}
</style>
