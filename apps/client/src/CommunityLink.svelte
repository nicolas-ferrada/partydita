<script lang="ts">
	// A quiet line that leads into Discord, its symbol before its words, as the production client's:
	// "Join the community" on "Your profile", and "Add Partydita to your server" in the room's panel.
	// It opens through the platform where a plain link can't, as from Discord's Activity, straight
	// from the press, and in a new tab otherwise.
	import { followLink, type OpenLink } from './communityLinks';
	import { DISCORD_SYMBOL } from './marks/marks';

	let {
		href,
		open,
		label,
	}: {
		/** Where it leads. */
		href: string;
		/** Opens it through the platform, where a plain link can't. */
		open: OpenLink | undefined;
		/** What it says. */
		label: string;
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
	<img class="mark" src={DISCORD_SYMBOL} alt="" />
	<span>{label}</span>
</a>

<style>
	/* The production client's quiet line: muted words, 600, after Discord's white symbol, 20 px wide
	   at its own 1.32:1, on a finger-sized line that hugs its words. */
	.link {
		display: flex;
		align-items: center;
		gap: 8px;
		width: fit-content;
		max-width: 100%;
		min-height: 44px;
		border-radius: 4px;
		color: #b9aedc;
		font-weight: 600;
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.link:hover {
			color: #fff;
		}
	}

	.mark {
		flex: none;
		width: 20px;
		height: 15.2px;
	}

	.link:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) .link:focus:not(:focus-visible) {
		outline: none;
	}
</style>
