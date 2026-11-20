<script lang="ts">
	// The Shop's shape while it's on its way, laid out as the Shop lays itself out (`ShopFrame`): its
	// preview beside its words, its tabs, the colors' choices, and its foot. With the entry, so that
	// the frame that opens the Shop over the gestures' sheet has it while the Shop's code comes.
	import { Skeleton } from '@partydita/ui';
	import ShopFrame from './ShopFrame.svelte';
</script>

<div class="shaped">
	<ShopFrame>
		{#snippet top()}
			<div class="head">
				<Skeleton
					width="var(--shop-preview-width)"
					height="var(--shop-preview-height)"
					radius="card"
				/>
				<div class="about">
					<Skeleton text="heading" width="60%" />
					<Skeleton text="label" width="40%" />
				</div>
			</div>
		{/snippet}
		{#snippet tabs()}
			<Skeleton
				surface
				height="calc(var(--ui-size-control-small) + 2 * var(--ui-space-1))"
				radius="segmented"
			/>
		{/snippet}
		{#snippet list()}
			<div class="group">
				<Skeleton text="subheading" width="40%" />
				<div class="discs">
					{#each { length: 13 }, disc (disc)}
						<Skeleton round width="var(--ui-size-touch)" />
					{/each}
				</div>
			</div>
		{/snippet}
		{#snippet foot()}
			<div class="foot">
				<Skeleton text="body" width="50%" />
				<Skeleton height="var(--shop-button)" radius="button" />
			</div>
		{/snippet}
	</ShopFrame>
</div>

<style>
	/* As tall as the sheet leaves it, as the Shop that takes its place is. */
	.shaped {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
	}

	.head {
		display: flex;
		flex-direction: var(--shop-top);
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-4);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.discs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.foot {
		display: flex;
		flex-direction: var(--shop-foot);
		gap: var(--ui-space-2) var(--ui-space-4);
	}
</style>
