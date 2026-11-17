<script lang="ts">
	// The shape of "Your profile" while it comes, its code and the profile alike, laid out as the
	// profile will be (ProfileView.svelte, ProfileHead.svelte, GuestNotice.svelte) as far as the
	// session says (`profileShape`): the head, its avatar beside the name, the level, the XP bar and
	// its line; the achievements' row and the character's, side by side on a computer and one under
	// the other on a phone; for a guest, the card that says what playing as a guest means, with the
	// ways to sign in, then "Edit your account" and the community's row; for an account, the
	// community's row, with the line under its title where the rank shows, then "Edit your account";
	// and the games, a heading over a group of rows. The profile then fades in where it stood.
	import { Skeleton, SkeletonRows } from '@partydita/ui';
	import HeadShape from './HeadShape.svelte';
	import type { ProfileShapeOf } from './profileWait';

	let { shape }: { shape: ProfileShapeOf } = $props();
</script>

{#snippet community()}
	<!-- A row of a group: Discord's mark before its title, and the line under it where it has one. -->
	<div class="row">
		<Skeleton round width="var(--ui-size-icon)" />
		<div class="words">
			<Skeleton text="option" width="55%" />
			{#if shape.communityHint}
				<Skeleton text="small" />
				<Skeleton text="small" width="60%" />
			{/if}
		</div>
	</div>
{/snippet}

{#snippet edit()}
	<Skeleton width="10em" height="var(--ui-size-control-small)" radius="buttonSmall" />
{/snippet}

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
	{#if shape.guest}
		<div class="guest">
			<div class="notice">
				<div class="title">
					<Skeleton round width="var(--ui-size-icon)" />
					<Skeleton text="subheading" width="55%" />
				</div>
				<div>
					<Skeleton text="small" />
					<Skeleton text="small" width="90%" />
					<Skeleton text="small" />
					<Skeleton text="small" width="50%" />
				</div>
			</div>
			{#if shape.signIns > 0}
				<div class="providers">
					{#each { length: shape.signIns }, index (index)}
						<Skeleton height="var(--ui-size-touch)" radius="button" />
					{/each}
				</div>
			{/if}
		</div>
		{@render edit()}
		{@render community()}
	{:else}
		{@render community()}
		{@render edit()}
	{/if}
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

	/* As a group of rows lays out its one row (Rows.svelte, Row.svelte). */
	.row {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	/* As the guest's card lays out its words over the providers' buttons. */
	.guest {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.notice {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.title {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.providers {
		display: grid;
		gap: var(--ui-space-2);
	}

	.part {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}
</style>
