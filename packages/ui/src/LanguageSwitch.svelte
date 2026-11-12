<script lang="ts">
	// The language switch: a choice among the app's languages, each named in its own so that a player
	// finds theirs whatever the current one is. A pick switches the app at once. Small, as on the
	// entry, each shows its short name, and screen readers hear it in full.
	import { LOCALES, localeName, localeShortName } from '@partydita/core';
	import type { I18n } from './i18n.svelte';
	import Segmented from './Segmented.svelte';

	let {
		i18n,
		small = false,
	}: {
		i18n: I18n;
		/** Each language by its short name, as in a corner of the entry. */
		small?: boolean;
	} = $props();
</script>

<Segmented
	choices={LOCALES}
	current={i18n.locale}
	name={small ? localeShortName : localeName}
	spoken={small ? localeName : undefined}
	lang={(locale) => locale}
	label={i18n.t('language.label')}
	onchange={(locale) => i18n.setLocale(locale)}
/>
