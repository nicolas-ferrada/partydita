<script lang="ts">
	// The notice under the screen's bar while the room reconnects by itself: no button, since there's
	// nothing for the player to do but wait, and the room's panel stays as it was meanwhile.
	import { Notice, type I18n } from '@partydita/ui';

	let { i18n }: { i18n: I18n } = $props();
</script>

<Notice icon="reload" title={i18n.t('room.reconnecting')} />
