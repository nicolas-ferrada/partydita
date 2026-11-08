<script lang="ts">
	// What a player accepts, wherever they accept the terms: what Partydita stores, the terms of use
	// and the privacy policy in the language on screen, each opening in a new tab, or outside the app
	// where the platform opens them, and what accepting confirms. The button that accepts is the
	// screen's own, under it.
	import type { I18n } from '@partydita/ui';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		id,
		openPage,
	}: {
		i18n: I18n;
		/** The id of the text that says what accepting confirms, for the button that accepts. */
		id: string;
		/** Opens the pages outside the app, where a plain link can't. */
		openPage?: OpenPage | undefined;
	} = $props();

	// On the page's own origin, the server's, which serves both in either language.
	const LINKS = [
		{ path: '/terms', name: 'consent.terms' },
		{ path: '/privacy', name: 'consent.privacy' },
	] as const;

	const open = (event: MouseEvent, page: string) => {
		if (!openPage) return;
		event.preventDefault();
		openPage(page);
	};
</script>

<div class="consent">
	<p>{i18n.t('consent.stores')}</p>
	<ul class="links">
		{#each LINKS as link (link.path)}
			{@const page = `${link.path}?lang=${i18n.locale}`}
			<li>
				<a href={page} target="_blank" rel="noopener" onclick={(event) => open(event, page)}>
					{i18n.t(link.name)}<span class="hidden"> {i18n.t('consent.newTab')}</span>
				</a>
			</li>
		{/each}
	</ul>
	<p {id}>{i18n.t('consent.accepting')}</p>
</div>

<style>
	.consent {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 0.9375rem;
	}

	p {
		margin: 0;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Finger-sized, though they read as text. */
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		border-radius: 4px;
		color: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
		-webkit-tap-highlight-color: transparent;
	}

	a:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. Safari
	   before 15.4 has no :focus-visible and skips this rule, so it keeps the ring on every focus. */
	:global(html:not([data-gamepad])) a:focus:not(:focus-visible) {
		outline: none;
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
