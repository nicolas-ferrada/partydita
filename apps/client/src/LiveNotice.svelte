<script lang="ts">
	// The notice under the screen's bar that the room is live: who streams, and that what the player
	// writes may show on their stream, with "Got it", which puts it away. It never takes the focus:
	// Tab and the d-pad reach its button as any other's.
	import { Notice, type I18n } from '@partydita/ui';
	import { liveNoteText } from './liveNote';

	let {
		i18n,
		names,
		onDismiss,
	}: {
		i18n: I18n;
		/** Who streams, as the room's view names them. */
		names: readonly string[];
		/** "Got it". */
		onDismiss: () => void;
	} = $props();
</script>

<Notice
	icon="camera"
	title={liveNoteText(i18n.t, names)}
	action={{ label: i18n.t('live.gotIt'), onPress: onDismiss }}
/>
