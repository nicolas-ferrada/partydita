<script lang="ts">
	// The shape of the room's panel while its code comes (RoomPanel.svelte): "Invite", the room's QR
	// code beside it, then "In the room" over a group of rows, each with a member's avatar, their
	// name and how they are, and their level's chip at its end, and the way to the community.
	import { Skeleton, SkeletonRows } from '@partydita/ui';
</script>

<div class="panel">
	<div class="invite">
		<div class="wide">
			<Skeleton height="var(--ui-size-control)" radius="button" />
		</div>
		<Skeleton round width="var(--ui-size-round)" />
	</div>
	<div class="people">
		<div class="heading">
			<Skeleton text="subheading" width="35%" />
		</div>
		<SkeletonRows count={3} face={40} end />
	</div>
	<div class="link">
		<Skeleton round width="var(--ui-size-icon)" />
		<Skeleton text="body" width="12em" />
	</div>
</div>

<style>
	/* As the panel lays itself out. */
	.panel,
	.people {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.people {
		gap: var(--ui-space-3);
	}

	.invite {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.wide {
		flex: 1;
	}

	.link {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-touch);
	}

	.heading {
		display: flex;
		align-items: center;
		min-height: var(--ui-size-control-small);
	}
</style>
