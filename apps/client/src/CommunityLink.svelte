<script lang="ts">
	// A link that leads into Discord, a mark before its words: "Join the community" on "Your profile"
	// and in the room's panel, and "Add Partydita to your server" in the room's panel. In a link's
	// look, its words in the link's tone and underlined, since that's what it is. Its mark is its
	// holder's, as a chrome icon, or else Discord's symbol. It opens through the platform where a
	// plain link can't, as from Discord's Activity, straight from the press, and in a new tab
	// otherwise.
	import type { Snippet } from 'svelte';
	import { followLink, type OpenLink } from './communityLinks';
	import { DISCORD_SYMBOL } from './marks/marks';

	// It imports nothing of `ui`: shared by the entry and the profile's chunk, an import of `ui`
	// here splits `ui` out of the entry into a chunk of its own, which grows the entry by 3 KB.
	let {
		href,
		open,
		label,
		mark,
	}: {
		/** Where it leads. */
		href: string;
		/** Opens it through the platform, where a plain link can't. */
		open: OpenLink | undefined;
		/** What it says. */
		label: string;
		/** What stands before its words, as a chrome icon: Discord's symbol without it. */
		mark?: Snippet | undefined;
	} = $props();
</script>

<a
	class="link"
	{href}
	target="_blank"
	rel="noopener"
	onclick={(event) => followLink(event, href, open)}
>
	<!-- Its words say where it leads: the mark says nothing more to a screen reader. -->
	{#if mark}
		{@render mark()}
	{:else}
		<img class="symbol" src={DISCORD_SYMBOL} alt="" />
	{/if}
	<span class="words">{label}</span>
</a>

<style>
	/* A finger's height that hugs its words, on a sheet, a card or the sky's top half, where the
	   link's tone reads at 4.5:1. */
	.link {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		width: fit-content;
		max-width: 100%;
		min-height: var(--ui-size-touch);
		border-radius: var(--ui-radius-button-small);
		color: var(--ui-link);
		font: var(--ui-text-button-small);
		text-decoration: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.words {
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
	}

	/* Discord's white symbol, 20 px wide at its own 1.32:1. */
	.symbol {
		flex: none;
		width: 20px;
		height: 15.2px;
	}

	@media (hover: hover) {
		.link:hover {
			color: var(--ui-text);
		}
	}

	.link:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) .link:focus:not(:focus-visible) {
		outline: none;
	}
</style>
