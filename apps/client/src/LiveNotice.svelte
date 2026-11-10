<script lang="ts">
	// The notice under the screen's bar that the room is live: who streams, and that what the player
	// writes may show on their stream, with "Got it", which puts it away. It never takes the focus:
	// Tab and the d-pad reach its button as any other's.
	import { Button, type I18n } from '@partydita/ui';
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

<section class="notice">
	<p>{liveNoteText(i18n.t, names)}</p>
	<div class="dismiss">
		<Button onclick={onDismiss}>{i18n.t('live.gotIt')}</Button>
	</div>
</section>

<style>
	/* In the plaza's ink, as the other notices, with the LIVE chip's pink for its edge: the text and
	   its button on one line where they fit, and the button at the end of its own where they don't. */
	.notice {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 16px;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border: 2px solid #ff5da2;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	p {
		flex: 1 1 16em;
		margin: 0;
		font-weight: 600;
	}

	.dismiss {
		margin-inline-start: auto;
	}
</style>
