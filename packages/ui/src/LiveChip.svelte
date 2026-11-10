<script lang="ts">
	// That someone streams, as the production client marks it: its word in capitals, small and heavy,
	// in the dark ink on pink. Its words come from whoever draws it: the short one it shows, and the
	// full ones screen readers hear in its place, which say who or what is live.
	let {
		text,
		label,
	}: {
		/** What it shows, as "Live", which it draws in capitals. */
		text: string;
		/** What screen readers hear instead, as "Luna is live". */
		label: string;
	} = $props();
</script>

<span class="chip"
	><span class="word" aria-hidden="true">{text}</span><span class="label">{label}</span></span
>

<style>
	/* The production client's: 11px and as heavy as the font goes, spaced half a pixel, in the ink
	   on pink, 7px by 2px around the words. No taller than a 16px name's line, so that it never makes
	   a row grow. */
	.chip {
		position: relative;
		display: inline-block;
		flex: none;
		padding: 2px 7px;
		border-radius: 8px;
		background: #ff5da2;
		color: #1d1440;
		font-size: 11px;
		font-weight: 900;
		letter-spacing: 0.5px;
		line-height: 1.2;
		white-space: nowrap;
	}

	/* Only the word it shows: the words screen readers hear stay as they're written. */
	.word {
		text-transform: uppercase;
	}

	/* For screen readers only. */
	.label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
