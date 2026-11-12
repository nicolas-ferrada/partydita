<script lang="ts">
	// What a player accepts, wherever they accept the terms: what Partydita keeps, the terms of use
	// and the privacy notice, and what accepting confirms, the protocol's age among it. The button
	// that accepts is the screen's own, under it.
	import { CONSENT_MINIMUM_AGE } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import LegalLinks from './LegalLinks.svelte';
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
</script>

<div class="consent">
	<p>{i18n.t('consent.body')}</p>
	<LegalLinks {i18n} {openPage} />
	<p {id}>{i18n.t('consent.accepting', { age: CONSENT_MINIMUM_AGE })}</p>
</div>

<style>
	/* In quieter words than the screen's own, its links in theirs. */
	.consent {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	p {
		margin: 0;
	}
</style>
