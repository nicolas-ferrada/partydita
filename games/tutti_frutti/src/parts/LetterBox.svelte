<script lang="ts">
	// The round's letter, as the production client's header shows it before the phase's title: big
	// and dark on a yellow square.
	let { letter }: { letter: string } = $props();
</script>

<span class="box">{letter}</span>

<style>
	.box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		border-radius: 14px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-size: 32px;
		font-weight: 900;
		line-height: 1;
	}
</style>
