<script lang="ts">
	// What someone in the audience reads at the foot of their sheet, where a player's STOP! bar is, as
	// the production client says it: what plays of what they write. Under what the room said of their
	// last ask, if anything. With the phone's keyboard open over the page's foot, it sits right above
	// the keyboard, as the bar does.
	import type { Snippet } from 'svelte';

	let {
		text,
		note,
	}: {
		/** The game's words for what plays of the audience's sheets. */
		text: string;
		/** What the room said of the player's last ask. */
		note: Snippet;
	} = $props();
</script>

<div class="foot">
	<div class="column">
		{@render note()}
		<p class="help">{text}</p>
	</div>
</div>

<style>
	/* Lifted by as much as the phone's keyboard covers the page's foot, which the game marks. */
	.foot {
		padding: var(--ui-space-2) var(--ui-space-4) var(--ui-space-3);
		margin-bottom: var(--keyboard, 0px);
	}

	/* No wider than the production client's column, centered in a wider one. */
	.column {
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	/* In the theme's words, not its quieter ones: they lie on the sky's very foot, under the
	   bubbles. */
	.help {
		margin: 0;
		text-align: center;
	}

	/* On a computer, as far from the sides and the foot as the frame keeps the rest there. */
	:global(html[data-layout='computer']) .foot {
		padding: var(--ui-space-2) var(--ui-space-7) var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .column {
		max-width: none;
	}
</style>
