<script lang="ts">
	// The terms of use and the privacy notice, in the language on screen, each opening in a new tab,
	// or outside the app where the platform opens them, as links look: in the consent, at the
	// account screen's foot, and centered at the settings' foot, a dot between them.
	import type { I18n } from '@partydita/ui';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		openPage,
		centered = false,
	}: {
		i18n: I18n;
		/** Opens the pages outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** In the middle of what holds them, a dot between them, as at the settings' foot. */
		centered?: boolean;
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

<ul class={{ links: true, centered }}>
	{#each LINKS as link, i (link.path)}
		{@const page = `${link.path}?lang=${i18n.locale}`}
		<li>
			{#if centered && i > 0}
				<span class="dot" aria-hidden="true">·</span>
			{/if}
			<a href={page} target="_blank" rel="noopener" onclick={(event) => open(event, page)}>
				{i18n.t(link.name)}<span class="hidden"> {i18n.t('legal.newTab')}</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--ui-space-5);
		margin: 0;
		padding: 0;
		font: var(--ui-text-label);
		list-style: none;
	}

	.centered {
		justify-content: center;
		gap: 0 var(--ui-space-2);
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.dot {
		color: var(--ui-muted);
	}

	/* A link's words, finger-sized, though they read as text. */
	a {
		display: inline-flex;
		align-items: center;
		min-height: var(--ui-size-touch);
		border-radius: var(--ui-radius-button-small);
		color: var(--ui-link);
		text-decoration: underline;
		text-underline-offset: var(--ui-size-underline);
		-webkit-tap-highlight-color: transparent;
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
