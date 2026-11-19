<script lang="ts">
	// Streamer mode's sheet, from the chip that says it's on: "Streamer mode", its title, over its
	// settings, the mode's switch first, which takes the focus as it opens. "Close", a tap outside,
	// Escape and B close it, and the focus goes back to what had it.
	import { Sheet, type I18n } from '@partydita/ui';
	import type { ListedGame } from './gameHost/registry';
	import type { SecretGames } from './secretGames';
	import type { StreamerMode } from './streamerMode';
	import StreamerSettings from './StreamerSettings.svelte';

	let {
		i18n,
		mode,
		onTurn,
		secrets,
		games,
		onClose,
	}: {
		i18n: I18n;
		/** The device's streamer mode, which the switch shows. */
		mode: Pick<StreamerMode, 'subscribe'>;
		/** Turns it as the switch asks, or asks first. */
		onTurn: (on: boolean) => void;
		/** The games whose secrets go into the secret card, which their switches show and turn. */
		secrets: SecretGames;
		/** The games with secrets for the card, each with a switch, in this order. */
		games: readonly ListedGame[];
		onClose: () => void;
	} = $props();
</script>

<Sheet title={i18n.t('streamer.title')} close={i18n.t('streamer.close')} {onClose}>
	<StreamerSettings {i18n} {mode} {onTurn} {secrets} {games} />
</Sheet>
