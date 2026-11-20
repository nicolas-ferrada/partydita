<script lang="ts">
	// What a player accepts, wherever they accept the terms, in one line next to the button that
	// accepts them, which it names: that pressing it confirms the protocol's age and accepts the terms
	// of use and the privacy notice, each a link within the line. The button is the screen's own, and
	// the line describes it.
	import type { I18n } from '@partydita/ui';
	import { consentLine } from './consentLine';
	import LegalLink from './LegalLink.svelte';
	import type { OpenPage } from './siteLinks';

	let {
		i18n,
		id,
		action,
		openPage,
		centered = false,
	}: {
		i18n: I18n;
		/** The line's id, for the button that accepts, which it describes. */
		id: string;
		/** The label of the button that accepts, as it shows. */
		action: string;
		/** Opens the pages outside the app, where a plain link can't. */
		openPage?: OpenPage | undefined;
		/** In the middle of what holds it, as under a button as wide as it. */
		centered?: boolean;
	} = $props();

	const parts = $derived(consentLine(i18n, action));
</script>

<p class={{ consent: true, centered }} {id}>
	{#each parts as part, i (i)}{#if 'link' in part}<LegalLink
				{i18n}
				page={part.link}
				{openPage}
				inline
			/>{:else}{part.text}{/if}{/each}
</p>

<style>
	/* In quieter words than the screen's own, its links in theirs. */
	.consent {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.centered {
		text-align: center;
	}
</style>
