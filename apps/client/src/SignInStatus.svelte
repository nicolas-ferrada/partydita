<script lang="ts">
	// Where the platform signs the player in by itself, the screen's bar says how it goes until the
	// player is in: that it's signing in, or why it stopped, with the press that signs in again. A
	// screen reader reads it as it changes.
	import { Button, type I18n } from '@partydita/ui';
	import type { SignInFailure, SignInState } from './activitySignIn';

	let {
		i18n,
		state,
		onRetry,
	}: {
		i18n: I18n;
		/** Where the sign-in stands, short of signed in or on "Before you play". */
		state: Exclude<SignInState, { kind: 'in' | 'terms' }>;
		/** Signs in again. */
		onRetry: () => void;
	} = $props();

	type Text = SignInFailure | 'signIn.signingIn' | 'signIn.termsNeeded' | 'signIn.signedOut';
	type Press = 'failure.retry' | 'signIn.reviewTerms' | 'signIn.again';

	/** What the bar says, and the button that signs in again, where there's one. */
	const shown: { readonly text: Text; readonly press?: Press } = $derived.by(() => {
		switch (state.kind) {
			case 'signingIn':
				return { text: 'signIn.signingIn' };
			case 'failed':
				return { text: state.text, press: 'failure.retry' };
			case 'notNow':
				return { text: 'signIn.termsNeeded', press: 'signIn.reviewTerms' };
			case 'out':
				return { text: 'signIn.signedOut', press: 'signIn.again' };
		}
	});
</script>

<!-- There before what it says changes, so that a screen reader reads each change. -->
<div class="status" role="status">
	<p>{i18n.t(shown.text)}</p>
	{#if shown.press}
		<Button quiet onclick={onRetry}>{i18n.t(shown.press)}</Button>
	{/if}
</div>

<style>
	/* On one line beside its button where it fits, and the button under the text where it doesn't. */
	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 12px;
	}

	p {
		margin: 0;
	}
</style>
