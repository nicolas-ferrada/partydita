<script lang="ts">
	// The language of the games' words as a lobby's chip, each language by its own name in itself.
	// The host's press asks the room for it (`room.set_locale`). Where the room's language never
	// changes, as a public room's, the host's chip shows a lock, and a press says so, asking nothing;
	// for everyone else, the chip is there to read.
	import { localeName, localeTag } from '@partydita/core';
	import type { ContentLocale } from '@partydita/protocol';
	import { ICONS } from './icons';
	import type { LobbySnapshot } from './lobby';
	import OptionChip from './OptionChip.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		lobby,
		onpick,
	}: {
		kit: KitTranslate;
		/** The room's lobby: the language it holds, the ones it may change to, and whether it may. */
		lobby: Pick<LobbySnapshot, 'contentLocale' | 'contentLocales' | 'localeFixed'>;
		/** The host's press on a language; without it, the chip is there to read. */
		onpick?: ((locale: ContentLocale) => void) | undefined;
	} = $props();

	const current = $derived(lobby.contentLocale);
</script>

<OptionChip
	icon={ICONS.translate}
	label={kit('kit.gameLanguage')}
	value={localeName(current)}
	choices={lobby.contentLocales}
	{current}
	name={localeName}
	lang={localeTag}
	onpick={lobby.localeFixed ? undefined : onpick}
	locked={lobby.localeFixed && onpick ? kit('kit.gameLanguageFixed') : undefined}
/>
