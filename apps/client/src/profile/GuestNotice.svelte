<script lang="ts">
	// What playing as a guest means, on "Your profile", right under its head: a card with its icon,
	// that the player plays as a guest and why, and under it the account screen's sign-in buttons,
	// each as its provider's rules draw it, where the platform can take the page to a provider and
	// back. A sign-in keeps everything, and comes back to the account screen, as one started there
	// does. The button says so while the page leaves, and one that couldn't leave says why under
	// them, with "Try again" where that can work.
	import {
		SESSION_RENEWABLE_DAYS,
		type OAuthStart,
		type WebSignInProvider,
	} from '@partydita/protocol';
	import { FailureNote, Icon, type I18n } from '@partydita/ui';
	import { guestSignIns, SIGN_IN_START } from '../linkedAccounts';
	import type { Step } from '../maintenance';
	import ProviderButton from '../ProviderButton.svelte';
	import { createSignInPress } from '../signInPress.svelte';
	import type { Departure } from '../webSignIn';

	let {
		i18n,
		signInWith,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Sends the page to a provider and back, where the platform can: none, nothing to press. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	const providers = $derived(guestSignIns(signInWith !== undefined));
	const signIn = createSignInPress({
		signInWith: () => signInWith,
		onMaintenance: (step) => onMaintenance(step),
	});
</script>

<section class="guest" aria-labelledby="{id}-title" aria-busy={signIn.leaving !== undefined}>
	<!-- Focusable, so that Tab and a controller's d-pad, which move only between what takes the
	     focus, bring it into view as the panel scrolls, where no button follows it. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="notice reach" tabindex="0">
		<div class="title">
			<Icon name="info" />
			<h3 id="{id}-title">{i18n.t('profile.guestTitle')}</h3>
		</div>
		<p>{i18n.t('profile.guestWhy', { days: SESSION_RENEWABLE_DAYS })}</p>
	</div>
	{#if providers.length > 0}
		<div class="providers">
			{#each providers as provider (provider)}
				<ProviderButton
					{i18n}
					{provider}
					action="signIn"
					leaving={signIn.leaving === provider}
					onclick={() => void signIn.press(provider, SIGN_IN_START)}
				/>
			{/each}
		</div>
		{#if signIn.notLeft?.departure.kind === 'note'}
			<FailureNote {i18n} note={signIn.notLeft.departure} onRetry={signIn.notLeft.retry} />
		{:else if signIn.notLeft?.departure.kind === 'refused'}
			<p class="failed" role="alert">{i18n.t(signIn.notLeft.departure.text)}</p>
		{/if}
	{/if}
</section>

<svelte:window onpageshow={signIn.pageShown} />

<style>
	/* A card: its words, then the providers' buttons, each as wide as it. */
	.guest {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.notice {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-button-small);
	}

	.title {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		color: var(--ui-muted);
	}

	h3 {
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-subheading);
	}

	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* The providers' buttons one under the other. */
	.providers {
		display: grid;
		gap: var(--ui-space-2);
	}

	.failed {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
	}

	.reach:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .reach:focus:not(:focus-visible) {
		outline: none;
	}
</style>
