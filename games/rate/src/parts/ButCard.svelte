<script lang="ts">
	// The round's card, as the production client's: the round's line, "Your boss is a perfect 10,
	// but…", big; and with a but on screen, that but big under the line, which shows smaller and
	// fainter over it. Both are the server's, in the room's language.
	import { Panel } from '@partydita/game-kit';

	let {
		prompt,
		but = null,
	}: {
		/** The round's line. */
		prompt: string;
		/** The but on screen, or none. */
		but?: string | null;
	} = $props();
</script>

<div class="card">
	<Panel>
		<p class={{ prompt: true, over: but !== null }}>{prompt}</p>
		{#if but !== null}
			<p class="but">{but}</p>
		{/if}
	</Panel>
</div>

<style>
	/* As wide as its column, up to the production client's, and centered in a wider one. */
	.card {
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.card :global(.panel) {
		padding: 18px 16px;
	}

	/* Lines nearly as tight as the production client's, under the body's own. */
	p {
		margin: 0;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.prompt {
		font-size: 24px;
		font-weight: 800;
		line-height: 1.25;
	}

	.over {
		color: rgb(255 255 255 / 75%);
		font-size: 16px;
		line-height: 1.3;
	}

	.but {
		margin-top: 8px;
		font-size: 26px;
		font-weight: 900;
		line-height: 1.2;
	}
</style>
