<script lang="ts">
	// The quiet note under the screen's bar while the room reconnects by itself: no button, since
	// there's nothing for the player to do but wait, and the room's panel stays as it was meanwhile.
	import type { I18n } from '@partydita/ui';

	let { i18n }: { i18n: I18n } = $props();
</script>

<p class="notice">{i18n.t('room.reconnecting')}</p>

<style>
	/* Quieter than the other notices: a small pill in the plaza's ink, with no edge, only as wide as
	   what it says. */
	.notice {
		box-sizing: border-box;
		width: fit-content;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 6px 14px;
		border-radius: 999px;
		background: rgb(29 20 64 / 85%);
		color: #fff;
		font-size: 0.875rem;
		text-align: center;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}
</style>
