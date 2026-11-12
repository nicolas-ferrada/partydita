<script lang="ts">
	// The terms of use and the privacy notice, in the language on screen, each opening in a new tab,
	// or outside the app where the platform opens them: in the consent, and at the account screen's
	// foot.
	import type { I18n } from '@partydita/ui';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		openPage,
	}: {
		i18n: I18n;
		/** Opens the pages outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
	} = $props();

	// On the page's own origin, the server's, which serves both in either language.
	const LINKS = [
		{ path: '/terms', name: 'legal.terms' },
		{ path: '/privacy', name: 'legal.privacy' },
	] as const;

	const open = (event: MouseEvent, page: string) => {
		if (!openPage) return;
		event.preventDefault();
		openPage(page);
	};
</script>

<ul class="links">
	{#each LINKS as link (link.path)}
		{@const page = `${link.path}?lang=${i18n.locale}`}
		<li>
			<a href={page} target="_blank" rel="noopener" onclick={(event) => open(event, page)}>
				{i18n.t(link.name)}<span class="hidden"> {i18n.t('legal.newTab')}</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	/* In the words around them, as the consent's small ones. */
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--ui-space-5);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Links' words, and only links': bold, underlined, finger-sized though they read as text. */
	a {
		display: inline-flex;
		align-items: center;
		min-height: var(--ui-size-touch);
		color: var(--ui-link);
		font-weight: bold;
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		a:hover {
			color: var(--ui-text);
		}
	}

	a:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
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
