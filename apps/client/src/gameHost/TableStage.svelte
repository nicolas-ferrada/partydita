<script lang="ts">
	// The table's place for a lobby, laid out for the lobby and for its shape while the table's room
	// comes, so that the two take the same places: as wide as a game's column, which the page widens
	// where it gives a game more room (game-kit's --kit-column), what heads it, as the host's strip,
	// over the lobby, which takes the rest of the place's height, down to the screen's foot, where
	// its Start sits however short the lobby is (LobbyStage.svelte).
	import type { Snippet } from 'svelte';

	let { head, children }: { head?: Snippet | undefined; children?: Snippet | undefined } = $props();
</script>

<div class="lobby-stage">
	{@render head?.()}
	<div class="column">{@render children?.()}</div>
</div>

<style>
	.lobby-stage {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
	}

	/* The lobby takes the whole column the place took: the page's column may be a share of the place
	   it's read in, which the lobby, inside the place, would take again of a narrower one. */
	.column {
		--kit-column: 100%;
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
	}
</style>
