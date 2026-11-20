<script lang="ts">
	// The shape of the profile's head's numbers on their way (ProfileHead.svelte): the level's line,
	// the XP bar and the line under it.
	import { Skeleton } from '@partydita/ui';
</script>

<Skeleton text="subheading" width="35%" />
<div class="xp">
	<Skeleton height="var(--ui-size-progress)" radius="key" />
	<div class="line">
		<Skeleton text="small" width="70%" />
	</div>
</div>

<style>
	/* As the XP bar keeps from the level, and its line from the bar. */
	.xp {
		margin-top: var(--ui-space-1);
	}

	.line {
		margin-top: var(--ui-space-1);
	}
</style>
