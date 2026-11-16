<script lang="ts">
	// The language of the games' words as a lobby's chip, each language by its own name in itself.
	// The host's press asks the room for it (`room.set_locale`); for everyone else, the chip is there
	// to read.
	import { localeName } from '@partydita/core';
	import { CONTENT_LOCALES, type ContentLocale } from '@partydita/protocol';
	import { ICONS } from './icons';
	import OptionChip from './OptionChip.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		current,
		onpick,
	}: {
		kit: KitTranslate;
		/** The language the room holds. */
		current: ContentLocale;
		/** The host's press on a language; without it, the chip is there to read. */
		onpick?: ((locale: ContentLocale) => void) | undefined;
	} = $props();
</script>

<OptionChip
	icon={ICONS.translate}
	label={kit('kit.gameLanguage')}
	value={localeName(current)}
	choices={CONTENT_LOCALES}
	{current}
	name={localeName}
	lang={(locale) => locale}
	{onpick}
/>
