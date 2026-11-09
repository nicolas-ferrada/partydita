<script lang="ts">
	// The round's card, as the production client's: its line, "Your boss is a perfect 10, but…", big
	// while everyone writes, and once a but is on the table, smaller and quieter over the but, which
	// it reads into. Both are the server's, in the room's language.
	import { Panel } from '@partydita/game-kit';

	let {
		prompt,
		but = null,
	}: {
		/** The round's line. */
		prompt: string;
		/** The but on the table, or null while there's none. */
		but?: string | null;
	} = $props();
</script>

<Panel>
	<div class="card">
		<p class={{ prompt: true, over: but !== null }}>{prompt}</p>
		{#if but !== null}
			<p class="but">{but}</p>
		{/if}
	</div>
</Panel>

<style>
	/* The production client's 18 by 16 inside, over the panel's own 14. */
	.card {
		padding: 4px 2px;
		text-align: center;
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}

	.prompt {
		font-size: 24px;
		font-weight: 800;
		line-height: 1.25;
	}

	.prompt.over {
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
