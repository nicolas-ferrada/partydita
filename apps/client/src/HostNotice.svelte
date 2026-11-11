<script lang="ts">
	// The notice that the room has a new host, for the few seconds it shows: what it says, and no
	// button, since it goes by itself. Screen readers hear it from the page's own status, once,
	// wherever it shows, so this copy is for the eyes alone.
	let { text }: { text: string } = $props();
</script>

<p class="notice" aria-hidden="true">{text}</p>

<style>
	/* A pill in the plaza's ink, as the quiet note's, only as wide as what it says, in the notices'
	   weight. Solid, so that what's under it never weakens its words: over a game's screen, it's on
	   the game's own colors. */
	.notice {
		box-sizing: border-box;
		width: fit-content;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 8px 16px;
		border-radius: 999px;
		background: rgb(29 20 64);
		color: #fff;
		font-weight: 600;
		text-align: center;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}
</style>
