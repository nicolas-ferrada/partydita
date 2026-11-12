<script lang="ts">
	// A link to one of the site's legal pages, in the language on screen, which opens in a new tab,
	// or outside the app where the platform opens it: finger-sized in a list, as at the account
	// screen's and the settings' feet, or inline in the consent's line, in its words. Screen readers
	// hear that it opens a new tab as its description, so that the line it sits in, which describes
	// the button that accepts, reads as its words alone.
	import type { I18n } from '@partydita/ui';
	import { LEGAL_PAGE, type LegalPage } from './legalPages';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		page,
		openPage,
		inline = false,
	}: {
		i18n: I18n;
		page: LegalPage;
		/** Opens the page outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** Within a line of words, in their size, rather than finger-sized. */
		inline?: boolean;
	} = $props();

	const id = $props.id();
	const address = $derived(`${LEGAL_PAGE[page].path}?lang=${i18n.locale}`);

	const open = (event: MouseEvent) => {
		if (!openPage) return;
		event.preventDefault();
		openPage(address);
	};
</script>

<a
	class={{ inline }}
	href={address}
	target="_blank"
	rel="noopener"
	aria-describedby="{id}-tab"
	onclick={open}>{i18n.t(LEGAL_PAGE[page].name)}</a
><span id="{id}-tab" hidden>{i18n.t('legal.newTab')}</span>

<style>
	a {
		border-radius: var(--ui-radius-button-small);
		color: var(--ui-link);
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
		-webkit-tap-highlight-color: transparent;
	}

	/* A link's words, finger-sized, though they read as text. */
	a:not(.inline) {
		display: inline-flex;
		align-items: center;
		min-height: var(--ui-size-touch);
	}

	/* In the line's words, set apart by their weight as well as their color and underline, and whole
	   on one of its lines, so that nothing of another line's words or links comes between its two
	   halves. */
	.inline {
		font-weight: 700;
		white-space: nowrap;
	}

	/* Under a mouse, which nothing depends on, the words turn to the text's color, as a link's do. */
	@media (hover: hover) {
		a:hover {
			color: var(--ui-text);
		}
	}

	a:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) a:focus:not(:focus-visible) {
		outline: none;
	}
</style>
