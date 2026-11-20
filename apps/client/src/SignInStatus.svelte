<script lang="ts">
	// Where the platform signs the player in by itself, a notice says how it goes until the player is
	// in: that it's signing in, or why it stopped, with the press that signs in again. A screen
	// reader reads it as it changes, from its own status, or from the one it shows in.
	import { Notice, type I18n } from '@partydita/ui';
	import type { SignInFailure, SignInState } from './activitySignIn';

	let {
		i18n,
		state,
		onRetry,
		own = true,
	}: {
		i18n: I18n;
		/** Where the sign-in stands, short of signed in or on "Before you play". */
		state: Exclude<SignInState, { kind: 'in' | 'terms' }>;
		/** Signs in again. */
		onRetry: () => void;
		/** Whether it's a status of its own, rather than within the screen's notices, which are one. */
		own?: boolean;
	} = $props();

	type Text = SignInFailure | 'signIn.signingIn' | 'signIn.termsNeeded' | 'signIn.signedOut';
	type Press = 'failure.retry' | 'signIn.reviewTerms' | 'signIn.again';

	/** What it says, and the button that signs in again, where there's one. */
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
<Notice
	role={own ? 'status' : undefined}
	icon={shown.press ? 'help' : 'reload'}
	title={i18n.t(shown.text)}
	action={shown.press ? { label: i18n.t(shown.press), onPress: onRetry } : undefined}
/>
