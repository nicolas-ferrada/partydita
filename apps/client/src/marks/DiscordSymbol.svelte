<script lang="ts">
	// Discord's symbol before words that lead into Discord, as the community's links: its own white
	// file, as Discord's sign-in button draws it, never recolored, which is the words' color on the
	// secondary look and in a group of rows. As wide as a chrome icon, or a small one, at its own
	// 1.32:1. The words beside it say where it leads, so screen readers skip it.
	import { DISCORD_SYMBOL } from './marks';

	// It imports nothing of `ui`, as the link to the community it stands in doesn't.
	let {
		small = false,
	}: {
		/** As wide as a small chrome icon, as beside a link's words. */
		small?: boolean;
	} = $props();
</script>

<img class={{ symbol: true, small }} src={DISCORD_SYMBOL} alt="" />

<style>
	.symbol {
		display: block;
		flex: none;
		width: var(--ui-size-icon);
		height: var(--ui-size-icon);
		object-fit: contain;
	}

	.small {
		width: var(--ui-size-icon-small);
		height: var(--ui-size-icon-small);
	}
</style>
