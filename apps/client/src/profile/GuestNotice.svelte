<script lang="ts">
	// What playing as a guest means, on "Your profile", before the numbers, as the production client
	// tells it: in a box ringed in yellow, with its icon, that the player plays as a guest and why,
	// and under it the account screen's sign-in buttons, each as its provider's rules draw it, where
	// the platform can take the page to a provider and back. A sign-in keeps everything, and comes back to the account screen, as one
	// started there does. The button says so while the page leaves, and one that couldn't leave says
	// why under them, with "Try again" where that can work.
	import { PALETTE, rgbOf } from '@partydita/game-kit/palette';
	import {
		SESSION_RENEWABLE_DAYS,
		type OAuthStart,
		type WebSignInProvider,
	} from '@partydita/protocol';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { guestSignIns, SIGN_IN_START } from '../linkedAccounts';
	import type { Step } from '../maintenance';
	import ProviderButton from '../ProviderButton.svelte';
	import type { Departure } from '../webSignIn';
	import { INFO_ICON } from './profileIcons';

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
	// The provider the page is leaving for, until it's gone, and why the last press couldn't leave.
	let leaving = $state<WebSignInProvider>();
	let notLeft = $state.raw<{
		readonly provider: WebSignInProvider;
		readonly departure: Exclude<Departure, { kind: 'leaving' | 'maintenance' }>;
	}>();

	const leaveFor = async (provider: WebSignInProvider): Promise<void> => {
		if (!signInWith || leaving) return;
		leaving = provider;
		notLeft = undefined;
		const departure = await signInWith(provider, SIGN_IN_START);
		// On its way: the buttons wait until the page is gone.
		if (departure.kind === 'leaving') return;
		leaving = undefined;
		if (departure.kind === 'maintenance') onMaintenance(() => leaveFor(provider));
		else notLeft = { provider, departure };
	};

	// The browser may keep the page as it was and show it again as the player comes back from the
	// provider without signing in: its buttons work again.
	const onPageShow = (event: PageTransitionEvent) => {
		if (event.persisted) leaving = undefined;
	};
</script>

<section
	class="guest"
	aria-labelledby="{id}-title"
	aria-busy={leaving !== undefined}
	style:--guest-yellow={PALETTE.yellow}
	style:--guest-yellow-rgb={rgbOf(PALETTE.yellow)}
>
	<!-- Focusable, so that Tab and a controller's d-pad, which move only between what takes the
	     focus, bring it into view as the panel scrolls, where no button follows it. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="notice reach" tabindex="0">
		<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
			<path d={INFO_ICON} />
		</svg>
		<div>
			<h3 id="{id}-title">{i18n.t('profile.guestTitle')}</h3>
			<p>{i18n.t('profile.guestWhy', { days: SESSION_RENEWABLE_DAYS })}</p>
		</div>
	</div>
	{#if providers.length > 0}
		<div class="providers">
			{#each providers as provider (provider)}
				<ProviderButton
					{i18n}
					{provider}
					action="signIn"
					leaving={leaving === provider}
					onclick={() => void leaveFor(provider)}
				/>
			{/each}
		</div>
		{#if notLeft?.departure.kind === 'note'}
			{@const { provider } = notLeft}
			<FailureNote {i18n} note={notLeft.departure} onRetry={() => void leaveFor(provider)} />
		{:else if notLeft?.departure.kind === 'refused'}
			<p class="failed" role="alert">{i18n.t(notLeft.departure.text)}</p>
		{/if}
	{/if}
</section>

<svelte:window onpageshow={onPageShow} />

<style>
	.guest {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	/* The production client's: 12 px inside a box ringed in yellow at 60%, on yellow at 10%, its
	   corners rounded 14 px; the icon, 20 px, in yellow, 10 px from the words; the title, 700, in
	   yellow, 4 px over why, 13 px. */
	.notice {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border: 1px solid rgb(var(--guest-yellow-rgb) / 60%);
		border-radius: 14px;
		background: rgb(var(--guest-yellow-rgb) / 10%);
	}

	svg {
		flex: none;
		fill: var(--guest-yellow);
	}

	h3 {
		margin: 0 0 4px;
		color: var(--guest-yellow);
		font-size: 0.875rem;
		font-weight: 700;
	}

	p {
		margin: 0;
		font-size: 0.8125rem;
	}

	/* The providers' buttons one under the other, each as wide as the panel. */
	.providers {
		display: grid;
		gap: 8px;
	}

	.failed {
		color: #ffc2c2;
		font-weight: 600;
	}

	.reach:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .reach:focus:not(:focus-visible) {
		outline: none;
	}
</style>
