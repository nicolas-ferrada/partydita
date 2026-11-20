<script lang="ts">
	// The notice under the screen's bar for a signed-in player who hasn't accepted the current terms:
	// playing needs them, and its "Review", heard with its words, shows "Before you play" again.
	import { Notice, type I18n } from '@partydita/ui';

	let {
		i18n,
		onReview,
	}: {
		i18n: I18n;
		/** Shows "Before you play" again. */
		onReview: () => void;
	} = $props();
</script>

<Notice
	icon="terms"
	title={i18n.t('signIn.termsNeeded')}
	action={{ label: i18n.t('signIn.review'), onPress: onReview }}
/>
