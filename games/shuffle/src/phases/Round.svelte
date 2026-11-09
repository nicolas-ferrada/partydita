<script lang="ts">
	// A round's place, under the banner, for now: the round's game, by its name. Its ticket plays the
	// round's game there, with its own screen.
	let {
		game,
	}: {
		/** The round's game, by name. */
		game: string;
	} = $props();
</script>

<div class="round">
	<p>{game}</p>
</div>

<style>
	.round {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		height: 100%;
		padding: 24px;
		text-align: center;
	}

	p {
		margin: 0;
		color: var(--kit-muted);
		font-size: 17px;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
</style>
