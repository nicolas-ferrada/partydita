<script lang="ts">
	// The language switch: a choice among the app's languages, each named in its own so that a player
	// finds theirs whatever the current one is. A pick switches the app at once.
	import { LOCALES, localeName } from '@partydita/core';
	import type { I18n } from './i18n.svelte';
	import Segmented from './Segmented.svelte';

	let { i18n }: { i18n: I18n } = $props();
</script>

<Segmented
	choices={LOCALES}
	current={i18n.locale}
	name={localeName}
	lang={(locale) => locale}
	label={i18n.t('language.label')}
	onchange={(locale) => i18n.setLocale(locale)}
/>
