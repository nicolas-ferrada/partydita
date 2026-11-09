<script lang="ts">
	// The match's podium, for now: a trophy under the match's end. Its ticket ranks the match and names
	// its winners.
	import { Icon, ICONS } from '@partydita/game-kit';
</script>

<div class="over">
	<span class="trophy"><Icon icon={ICONS.trophy} size={56} /></span>
</div>

<style>
	.over {
		display: flex;
		justify-content: center;
		padding: 16px 0;
	}

	.trophy {
		display: inline-flex;
		color: var(--kit-yellow);
	}
</style>
