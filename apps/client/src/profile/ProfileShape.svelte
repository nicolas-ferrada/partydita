<script lang="ts">
	// The shape of "Your profile" while its code comes (ProfileView.svelte, ProfileHead.svelte): the
	// head, its avatar beside the name, the level, the XP bar and its line; the achievements' row and
	// the character's, side by side on a computer and one under the other on a phone; the community's
	// row; "Edit your account"; and the games, a heading over a group of rows. As the code comes, the
	// profile draws its own in the same places while its numbers come.
	import { Skeleton, SkeletonRows } from '@partydita/ui';
	import HeadShape from './HeadShape.svelte';
</script>

<div class="view">
	<div class="head">
		<Skeleton round width="64px" />
		<div class="about">
			<Skeleton text="heading" width="55%" />
			<HeadShape />
		</div>
	</div>
	<div class="pair">
		<Skeleton surface height="var(--ui-size-row)" radius="group" />
		<Skeleton surface height="var(--ui-size-row)" radius="group" />
	</div>
	<Skeleton surface height="var(--ui-size-row)" radius="group" />
	<Skeleton width="10em" height="var(--ui-size-control-small)" radius="buttonSmall" />
	<div class="part">
		<Skeleton text="subheading" width="30%" />
		<SkeletonRows count={3} />
	</div>
</div>

<style>
	/* As the profile lays itself out. */
	.view {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.head {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-4);
	}

	.about {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-1);
		min-width: 0;
	}

	.pair {
		display: grid;
		gap: var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .pair {
		grid-template-columns: 1fr 1fr;
	}

	.part {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}
</style>
