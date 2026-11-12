<script lang="ts">
	// A tip's bubble, as a first-time tip: its words in ink on the tip's pink, pointing down at what
	// it's about, which sits right under it. Only a look: whoever shows it says when, and what it's
	// about takes it as its description, by its id.
	let {
		id,
		text,
	}: {
		/** Its id, for what it's about to name it as its description. */
		id?: string | undefined;
		text: string;
	} = $props();
</script>

<p {id} class="tip">{text}</p>

<style>
	/* Its arrow hangs under it, in the room its margin keeps, so that whatever sits under it takes
	   none of it. */
	.tip {
		position: relative;
		box-sizing: border-box;
		max-width: 16em;
		margin: 0 0 var(--ui-size-tip-arrow);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-tip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		line-height: 1.35;
		text-align: center;
		box-shadow: var(--ui-lift-1);
	}

	.tip::after {
		content: '';
		position: absolute;
		top: 100%;
		left: 50%;
		margin-left: calc(-1 * var(--ui-size-tip-arrow));
		border: var(--ui-size-tip-arrow) solid transparent;
		border-bottom: none;
		border-top-color: var(--ui-tip);
	}
</style>
