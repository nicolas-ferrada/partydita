<script lang="ts">
	// The community's game night over Play (communityNight.ts), a bubble on the surface tone, lifted
	// as what floats over the plaza is: the trophy and the night's name in the primary, as the room's
	// night is marked; under them, before it starts, its date and time in the player's own words and
	// time zone, and from its start, "Now" on the primary's pill in their place; what it is, muted; a
	// round close at its top's end; and "Join", a link in a raised pill with Discord's symbol before
	// its word, since it leads to Discord, which opens the community's invite through the platform
	// where a plain link can't, straight from the press, and in a new tab otherwise. Its close and its
	// use both say the player is done with it. Screen readers read it where it stands, before the bar,
	// its close and "Join" named, "Join" with the bubble's words as what it's about.
	import { Chip, Icon, type I18n } from '@partydita/ui';
	import { nightWhen, type NightBubble } from './communityNight';
	import { followLink, type OpenLink } from './communityLinks';
	import DiscordSymbol from './marks/DiscordSymbol.svelte';

	let {
		i18n,
		bubble,
		invite,
		open,
		onDone,
	}: {
		i18n: Pick<I18n, 'locale' | 't'>;
		/** The night, and the phase the bubble says. */
		bubble: NightBubble;
		/** The community's invite. */
		invite: string;
		/** Opens the invite through the platform, where a plain link can't. */
		open: OpenLink | undefined;
		/** The player closed it, or used it. */
		onDone: () => void;
	} = $props();

	const id = $props.id();
	// Its words anew only as the night or the language changes.
	const at = $derived(bubble.at);
	const when = $derived(nightWhen(i18n.locale, at));
</script>

<section class="night" aria-labelledby="{id}-name">
	<p class="words" id="{id}-words">
		<span class="name" id="{id}-name"><Icon name="trophy" small />{i18n.t('bar.night')}</span>
		<span class="when">
			{#if bubble.phase === 'now'}
				<Chip text={i18n.t('bar.nightNow')} primary inline />
			{:else}
				{when}
			{/if}
		</span>
		<span class="line">{i18n.t('bar.nightLine')}</span>
	</p>
	<button type="button" class="close" aria-label={i18n.t('bar.nightClose')} onclick={onDone}>
		<Icon name="close" small />
	</button>
	<a
		class="join"
		href={invite}
		target="_blank"
		rel="noopener"
		aria-describedby="{id}-words"
		onclick={(event) => {
			followLink(event, invite, open);
			onDone();
		}}
	>
		<DiscordSymbol small />
		<span>{i18n.t('bar.join')}</span>
	</a>
</section>

<style>
	/* Its words beside the close, and "Join" under them, a step over Play, as the tip's arrow keeps the
	   tip. On a phone, within the bar's middle, clear of Emotes and "Hit it!" over its ends, as the
	   way to a public room's game is. It takes presses where what holds it lets them through. */
	.night {
		box-sizing: border-box;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--ui-space-2);
		max-width: calc(100% - 2 * (var(--ui-size-round) + var(--ui-space-2)));
		margin: 0 0 var(--ui-size-tip-arrow);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-tip);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		pointer-events: auto;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		margin: 0;
		padding-top: var(--ui-space-1);
	}

	.name {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		color: var(--ui-primary);
		font: var(--ui-text-label);
	}

	.name :global(svg) {
		flex: none;
	}

	.when {
		font: var(--ui-text-chip);
	}

	.line {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-wrap: balance;
	}

	/* A small disc of the raised tone, as the tip's, with a finger's target around it, past the
	   bubble's edge. */
	.close {
		position: relative;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: var(--ui-size-chip);
		height: var(--ui-size-chip);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
		cursor: pointer;
		/* No double-tap zoom, so a tap closes it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* A link, since it leads out of the app, in a raised pill as tall as the close, its target a
	   finger's height. */
	.join {
		position: relative;
		box-sizing: border-box;
		display: flex;
		grid-column: 1 / -1;
		align-items: center;
		justify-self: start;
		gap: var(--ui-space-2);
		min-height: var(--ui-size-chip);
		padding: 0 var(--ui-space-4) 0 var(--ui-space-3);
		border-radius: var(--ui-radius-float);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-label);
		text-decoration: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.close::before,
	.join::before {
		content: '';
		position: absolute;
		inset: calc((var(--ui-size-chip) - var(--ui-size-touch)) / 2);
	}

	.join::before {
		inset-inline: 0;
	}

	@media (hover: hover) {
		.close:hover,
		.join:hover {
			filter: brightness(1.12);
		}
	}

	.close:active,
	.join:active {
		transform: scale(0.95);
	}

	.close:focus,
	.join:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .close:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .join:focus:not(:focus-visible) {
		outline: none;
	}

	/* On a computer, at Play's right edge, where nothing stands beside it. */
	:global(html[data-layout='computer']) .night {
		max-width: 20rem;
	}
</style>
