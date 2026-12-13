<script lang="ts">
	// The card that offers a player in a public room in another language a room in the language on
	// screen, bigger than a notice, among the notices: a globe in its disc beside the question, "Go to
	// a room in Spanish?", and under them "Stay" and "Go", side by side as a move's question has them,
	// "Go" busy while a room is looked for, with why none came under them. It never takes the focus:
	// Tab and the d-pad reach its buttons as any other. On a phone, as wide as the screen leaves it; on
	// a computer, in the middle, as wide as a notice.
	import { Button, Icon, type I18n } from '@partydita/ui';
	import type { LanguageState } from './publicLanguage';

	let {
		i18n,
		card,
		onGo,
		onStay,
	}: {
		i18n: I18n;
		/** Where the card stands, while it shows. */
		card: Exclude<LanguageState, { readonly kind: 'hidden' }>;
		/** "Go": looks for a room in the language on screen, and goes. */
		onGo: () => void;
		/** "Stay": puts the card away. */
		onStay: () => void;
	} = $props();

	const id = $props.id();
</script>

<section class="language" aria-labelledby="{id}-title">
	<div class="head">
		<span class="mark"><Icon name="globe" /></span>
		<h2 id="{id}-title">{i18n.t('room.languageAsk')}</h2>
	</div>
	<div class="buttons">
		<Button variant="secondary" onclick={onStay}>{i18n.t('room.stay')}</Button>
		<Button busy={card.kind === 'finding'} onclick={onGo}>{i18n.t('room.go')}</Button>
	</div>
	{#if card.kind === 'failed'}
		<p class="failure" role="alert">{i18n.t(card.failure)}</p>
	{/if}
</section>

<style>
	/* On the sheet's tone, lifted over what it shows over, as a notice is, one piece under the
	   other. */
	.language {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		margin: var(--ui-space-2) auto 0;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-2);
	}

	:global([data-layout='computer']) .language {
		max-width: var(--ui-size-notice-width);
	}

	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-notice-mark);
		height: var(--ui-size-notice-mark);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	/* Side by side, each as wide as they share, where they fit, and one under the other where they
	   don't. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.buttons > :global(*) {
		flex: 1 1 auto;
	}

	.failure {
		margin: 0;
		font: var(--ui-text-small);
	}

	/* On a screen too short for the whole card, as zoomed in on a computer, it's one row where it
	   fits: the globe, the question, "Stay" and "Go"; where they don't fit, the buttons go under the
	   rest. The page's root says how short it lays out, as a media query can't where the interface
	   draws bigger than the screen's own size. */
	:global(html[data-short~='700']) .language {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-short~='700']) .head {
		flex: 1 1 10em;
	}

	:global(html[data-short~='700']) .buttons {
		flex: 1 1 auto;
	}

	:global(html[data-short~='700']) .failure {
		flex-basis: 100%;
	}
</style>
