<script lang="ts">
	// The language of the games' words as a lobby's chip, each language by its own name in itself.
	// The host's press asks the room for it (`room.set_locale`). Where the room's language never
	// changes, as a public room's, the chip shows a lock, and where the app offers the way to a public
	// room in another language (`goToLocale`), anyone's press, seated or watching, opens why and a way
	// to a room in each other language, each in its own language, as "Ir a una sala en español", and
	// where a way went nowhere, why, over them, which go again; where it doesn't, the chip of whoever
	// leads the lobby, anyone seated there, opens why alone, asking nothing, and for everyone else, the
	// chip is there to read.
	import { localeGoTo, localeName, localeTag } from '@partydita/core';
	import type { ContentLocale } from '@partydita/protocol';
	import { ICONS } from './icons';
	import type { GoToFailure, LobbySnapshot } from './lobby';
	import OptionChip from './OptionChip.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		lobby,
		onpick,
	}: {
		kit: KitTranslate;
		/**
		 * The room's lobby: the language it holds, the ones it may change to, whether it may, and the
		 * way to a room in another where it may not.
		 */
		lobby: Pick<LobbySnapshot, 'contentLocale' | 'contentLocales' | 'localeFixed' | 'goToLocale'>;
		/**
		 * The press of whoever leads the lobby on a language, the host's, or in a public room, where
		 * it shows the lock, anyone's seated there; without it, the chip is there to read.
		 */
		onpick?: ((locale: ContentLocale) => void) | undefined;
	} = $props();

	const current = $derived(lobby.contentLocale);
	// Why the last way taken went nowhere, until the next press: said in the language on screen, which
	// the way switched to.
	let failure = $state<GoToFailure>();
	// A room in each language but the room's, where its language never changes and the app offers it.
	const ways = $derived.by(() => {
		const { goToLocale } = lobby;
		if (!lobby.localeFixed || goToLocale === undefined) return [];
		return lobby.contentLocales
			.filter((locale) => locale !== current)
			.map((locale) => ({
				label: localeGoTo(locale),
				lang: localeTag(locale),
				go: async () => {
					failure = undefined;
					failure = await goToLocale(locale);
					return failure !== undefined;
				},
			}));
	});
	const locked = $derived(
		lobby.localeFixed && (onpick || ways.length > 0) ? kit('kit.gameLanguageFixed') : undefined,
	);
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
	{locked}
	{ways}
	failure={failure && kit(failure)}
/>
