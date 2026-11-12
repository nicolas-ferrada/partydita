<script lang="ts">
	// The round's letter, as the header shows it at the start of its row of points: big and dark on
	// the game's yellow, as tall as the row's round buttons. Screen readers hear it as what it is.
	let { letter, label }: { letter: string; label: string } = $props();
</script>

<span class="box" role="img" aria-label={label}>{letter}</span>

<style>
	.box {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: var(--ui-radius-field);
		background: var(--kit-yellow);
		color: var(--ui-ink);
		font: var(--ui-text-title);
		line-height: 1;
	}
</style>
