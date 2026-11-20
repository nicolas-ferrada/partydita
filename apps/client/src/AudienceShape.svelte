<script lang="ts">
	// The shape of the host's list of the room's audience while its code comes (AudienceList.svelte):
	// the door option's row and what it means under it, then who asked to play and the audience's
	// top, each a heading over a group of rows, with their avatar, their name and the host's choices
	// at its end.
	import { Skeleton, SkeletonRows } from '@partydita/ui';
</script>

<div class="list">
	<div class="part">
		<Skeleton surface height="var(--ui-size-row)" radius="group" />
		<div class="means">
			<Skeleton text="small" width="90%" />
			<Skeleton text="small" width="40%" />
		</div>
	</div>
	<div class="part">
		<Skeleton text="subheading" width="35%" />
		<SkeletonRows count={1} face={40} lines={1} end />
	</div>
	<div class="part">
		<Skeleton text="subheading" width="35%" />
		<SkeletonRows count={2} face={40} end />
	</div>
</div>

<style>
	/* As the list lays itself out. */
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	.part {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.means {
		padding: 0 var(--ui-space-4);
	}
</style>
