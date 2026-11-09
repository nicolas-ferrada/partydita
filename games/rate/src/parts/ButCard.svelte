<script lang="ts">
	// The round's card, as the production client's: the round's line, "Your boss is a perfect 10,
	// but…", big while everyone writes, and over a but, smaller and dimmer, with the but under it,
	// big and heavy, while it's guessed and revealed. Both as the server sends them, in the room's
	// language.
	import { Panel } from '@partydita/game-kit';

	let {
		prompt,
		but = null,
	}: {
		/** The round's line. */
		prompt: string;
		/** The but under it, or null for the line alone. */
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
	/* The production client's card has 18 px over and under its words, and 16 at their sides: the
	   panel's own 14, and this. */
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
	}

	.over {
		color: rgb(255 255 255 / 75%);
		font-size: 16px;
	}

	.but {
		margin-top: 8px;
		font-size: 26px;
		font-weight: 900;
	}
</style>
