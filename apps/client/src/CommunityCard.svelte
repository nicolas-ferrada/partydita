<script lang="ts">
	// An invitation to the community at a moment of the room, a card: a conversation's icon in a disc
	// beside its title, a round close, what the community is for, and "Join the community", a link in
	// a secondary button's look with Discord's symbol before its words, since it leads to Discord,
	// which opens the community's invite through the platform where a plain link can't, straight
	// from the press, and in a new tab otherwise. Its close and its use both say the player is done
	// with it. On a short screen, one row: the icon, the link and the close.
	import { Icon, IconButton, type I18n } from '@partydita/ui';
	import type { CommunityCard } from './communityCards';
	import { followLink, type OpenLink } from './communityLinks';
	import DiscordSymbol from './marks/DiscordSymbol.svelte';

	let {
		i18n,
		card,
		invite,
		open,
		onDone,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Which moment it's for. */
		card: CommunityCard;
		/** The community's invite. */
		invite: string;
		/** Opens the invite through the platform, where a plain link can't. */
		open: OpenLink | undefined;
		/** The player closed it, or used it. */
		onDone: () => void;
	} = $props();

	const TEXTS = {
		night: { title: 'community.nightTitle', body: 'community.nightBody' },
		waiting: { title: 'community.waitingTitle', body: 'community.waitingBody' },
	} as const;

	const id = $props.id();
	const texts = $derived(TEXTS[card]);
</script>

<section class="invitation" aria-labelledby="{id}-title">
	<div class="head">
		<span class="mark"><Icon name="message" /></span>
		<h3 id="{id}-title" class={{ night: card === 'night' }}>{i18n.t(texts.title)}</h3>
		<IconButton icon="close" label={i18n.t('community.close')} onclick={onDone} />
	</div>
	<p>{i18n.t(texts.body)}</p>
	<a
		class="join"
		href={invite}
		target="_blank"
		rel="noopener"
		onclick={(event) => {
			followLink(event, invite, open);
			onDone();
		}}
	>
		<DiscordSymbol />
		<span>{i18n.t('community.join')}</span>
	</a>
</section>

<style>
	/* A card on the panel, one piece under the other. */
	.invitation {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	/* The icon and the title, and the close at the line's end. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	/* In a disc of the raised tone, as a notice's icon. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	h3 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* After the night's game, a question, and bigger. */
	h3.night {
		font: var(--ui-text-heading);
	}

	p {
		margin: 0;
		font: var(--ui-text-body);
	}

	/* A link, since it leads out of the app, in a secondary button's look, as wide as the card: the
	   raised fill and the text's words, never a link's peach on a fill. */
	.join {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		min-height: var(--ui-size-control);
		padding: 0 var(--ui-space-5);
		border-radius: var(--ui-radius-button);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-button);
		text-align: center;
		text-decoration: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.join:hover {
			filter: brightness(1.08);
		}
	}

	.join:active {
		transform: scale(0.97);
	}

	.join:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .join:focus:not(:focus-visible) {
		outline: none;
	}

	/* On a screen too short for the whole card, which would end the room's panel past three quarters
	   of it, as on a small phone, the card is one row, as the Daily Trivia's: the icon, "Join the
	   community", which says where it leads, and the close. Its title and its line stay for screen
	   readers. The link takes what's left, its words over two lines where they need them, and the
	   close goes under it only where even the link's longest word doesn't fit beside the icon, as
	   zoomed in on a phone. Tab still meets the close before the link, as on the whole card. The
	   page's root says how short it lays out, as a media query can't where the interface draws
	   bigger than the screen's own size. */
	:global(html[data-short~='700']) .invitation {
		position: relative;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-2) var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-4);
	}

	:global(html[data-short~='700']) .head {
		display: contents;
	}

	:global(html[data-short~='700']) h3,
	:global(html[data-short~='700']) p {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	:global(html[data-short~='700']) .join {
		flex: 1 1 0;
		min-height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-2);
		line-height: 1.2;
	}

	/* At the row's end, where a close is looked for. */
	:global(html[data-short~='700']) .head > :global(button) {
		order: 1;
	}
</style>
