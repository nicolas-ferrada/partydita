<script lang="ts">
	// The note under the screen's bar for a signed-in player who hasn't accepted the current terms:
	// playing needs them, and its button shows "Before you play" again.
	import { Button, type I18n } from '@partydita/ui';

	let {
		i18n,
		onReview,
	}: {
		i18n: I18n;
		/** Shows "Before you play" again. */
		onReview: () => void;
	} = $props();
</script>

<section class="notice">
	<p>{i18n.t('signIn.termsNeeded')}</p>
	<Button onclick={onReview}>{i18n.t('signIn.reviewTerms')}</Button>
</section>

<style>
	/* In the plaza's ink, with its warm horizon's edge, as the other notices: the text and its
	   button on one line where they fit. */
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
		border: 2px solid #ffb27a;
		border-radius: 12px;
		background: rgb(29 20 64 / 90%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	p {
		margin: 0;
		font-weight: 600;
	}
</style>
