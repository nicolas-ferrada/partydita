<script lang="ts">
	// The standings, for now: the round just played, by its number and its game. Its ticket ranks the
	// match under it.
	let {
		title,
	}: {
		/** "Round 2: Trivia". */
		title: string;
	} = $props();
</script>

<h3 class="title">{title}</h3>

<style>
	.title {
		margin: 8px 0 0;
		font-size: 22px;
		font-weight: 900;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
	}
</style>
