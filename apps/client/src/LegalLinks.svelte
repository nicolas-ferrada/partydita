<script lang="ts">
	// The terms of use and the privacy notice, each a link in the language on screen, as a list: at
	// the account screen's foot, and centered at the settings' foot, a dot between them.
	import type { I18n } from '@partydita/ui';
	import LegalLink from './LegalLink.svelte';
	import { LEGAL_PAGES } from './legalPages';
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
</script>

<ul class={{ links: true, centered }}>
	{#each LEGAL_PAGES as page, i (page)}
		<li>
			{#if centered && i > 0}
				<span class="dot" aria-hidden="true">·</span>
			{/if}
			<LegalLink {i18n} {page} {openPage} />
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
</style>
