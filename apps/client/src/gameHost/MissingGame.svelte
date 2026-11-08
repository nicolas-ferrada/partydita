<script lang="ts">
	// The card that says the game running in the room isn't in this version of the app: the room goes
	// on, and the player in it. A screen reader reads it as it shows.
	import type { I18n } from '@partydita/ui';

	let { i18n }: { i18n: I18n } = $props();

	const id = $props.id();
</script>

<section class="card" role="status" aria-labelledby="{id}-title">
	<h2 id="{id}-title">{i18n.t('game.missing')}</h2>
	<p>{i18n.t('game.missingBody')}</p>
</section>

<style>
	/* In the plaza's ink, under the room's panel, as the notices are. */
	.card {
		box-sizing: border-box;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	h2 {
		margin: 0 0 4px;
		font-size: 1rem;
	}

	p {
		margin: 0;
		font-size: 0.875rem;
		opacity: 0.85;
	}
</style>
