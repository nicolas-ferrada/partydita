<script lang="ts">
	// A member's level after their name, as the production client draws it: small and muted on a
	// faint pill, never competing with the name. Its words come from whoever draws it, so that a
	// game's lobby, which has only game-kit's texts, draws the same chip as the app: the short ones
	// it shows, and the full ones screen readers hear in their place.
	let {
		text,
		label,
	}: {
		/** What it shows, as "Lv 7". */
		text: string;
		/** What screen readers hear instead, as "Level 7". */
		label: string;
	} = $props();
</script>

<span class="chip"><span aria-hidden="true">{text}</span><span class="label">{label}</span></span>

<style>
	/* The production client's: 12px, bold and muted, on white at 12%, 7px by 2px around the words.
	   No taller than a 16px name's line, so that it never makes a row grow. Its muted is lighter than
	   the production client's, which comes short of 4.5:1 on a member's pill in the room's panel. */
	.chip {
		position: relative;
		display: inline-block;
		flex: none;
		padding: 2px 7px;
		border-radius: 10px;
		background: rgb(255 255 255 / 12%);
		color: #e0dbf2;
		font-size: 12px;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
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
