<script lang="ts">
	// An invitation to the community at a moment of the room, as the production client's card:
	// Discord's symbol, what the community is for there, a close, and "Join the community" in
	// Discord's Blurple, which opens the community's invite through the platform where a plain link
	// can't, straight from the press, and in a new tab otherwise. Its close and its use both say the
	// player is done with it. On a short screen, one row: the symbol, the button and the close.
	import type { I18n } from '@partydita/ui';
	import type { CommunityCard } from './communityCards';
	import { followLink, type OpenLink } from './communityLinks';
	import { DISCORD_SYMBOL } from './marks/marks';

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
		<img class="mark" src={DISCORD_SYMBOL} alt="" />
		<div class="words">
			<h3 id="{id}-title">{i18n.t(texts.title)}</h3>
			<p>{i18n.t(texts.body)}</p>
		</div>
		<button type="button" class="close" aria-label={i18n.t('community.close')} onclick={onDone}>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M6 6l12 12M18 6L6 18" />
			</svg>
		</button>
	</div>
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
		{i18n.t('community.join')}
	</a>
</section>

<style>
	/* The production client's card, on the panel: white at 10%, Discord's symbol 26 px wide, the
	   title 17 px and 700 over its muted 13 px line, the close at the end of the line, and the way
	   in under them, as wide as the card. */
	.invitation {
		margin-top: 8px;
		padding: 10px 8px 12px 14px;
		border-radius: 16px;
		background: rgb(255 255 255 / 10%);
	}

	.head {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}

	.mark {
		flex: none;
		width: 26px;
		height: 19.7px;
		margin-top: 6px;
	}

	.words {
		flex: 1;
		min-width: 0;
		padding-top: 2px;
	}

	h3 {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
	}

	/* Quieter than the title, as the panel's own lines under a name: the production client's muted
	   lilac reads too faint on the card, over the panel's ink. */
	p {
		margin: 2px 0 0;
		color: rgb(255 255 255 / 80%);
		font-size: 0.8125rem;
	}

	.close {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		margin: -6px 0 -6px -8px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: #b9aedc;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.close svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
	}

	/* Discord's Blurple, as on Discord's sign-in button: the card leads there. */
	.join {
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		min-height: 44px;
		margin: 10px 6px 0 0;
		padding: 0 20px;
		border-radius: 999px;
		background: #5865f2;
		color: #fff;
		font-weight: 600;
		text-align: center;
		text-decoration: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.close:hover {
			background: rgb(255 255 255 / 22%);
		}

		.join:hover {
			background: #6c77f4;
		}
	}

	.join:active {
		transform: scale(0.97);
	}

	.close:focus,
	.join:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .close:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .join:focus:not(:focus-visible) {
		outline: none;
	}

	/* On a screen too short for the whole card, which would end the room's panel past three quarters
	   of it, as on a small phone, the panel leaves the plaza in view, as with the Daily Trivia's row:
	   the card is one row, Discord's symbol, "Join the community", which says where it leads, and the
	   close. Its title and its line stay for screen readers: beside them, the button has no room in
	   a phone's row, and under them, the panel still ends past three quarters of a 320×568 screen.
	   The button takes what's left, its words over two lines where they need them, and the close goes
	   under it only where even the button's longest word doesn't fit beside the symbol, as zoomed in
	   on a phone. */
	@media (max-height: 700px) {
		.invitation {
			position: relative;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: flex-end;
			gap: 6px 10px;
			padding: 6px 0 6px 14px;
		}

		.head {
			display: contents;
		}

		.mark {
			margin-top: 0;
		}

		.words {
			position: absolute;
			width: 1px;
			height: 1px;
			padding: 0;
			overflow: hidden;
			clip: rect(0 0 0 0);
			white-space: nowrap;
		}

		.join {
			flex: 1 1 0;
			margin: 0;
			padding: 0 8px;
			line-height: 1.2;
		}

		/* At the row's end, where a close is looked for, its glyph clear of the button by its own
		   room. Tab still meets it before the button, as on the whole card. */
		.close {
			order: 1;
			margin: 0 0 0 -10px;
		}
	}
</style>
