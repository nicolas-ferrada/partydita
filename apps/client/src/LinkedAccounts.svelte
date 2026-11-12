<script lang="ts">
	// The accounts a player signs in with, on the account screen. A guest has none, and signs in
	// with a provider, which keeps everything. An account lists each linked one, beside its
	// provider's own mark, links a provider it doesn't have, and unlinks one while another stays,
	// once the player confirms what that means, in a dialog the screen shows over itself: for
	// Discord, that its Activity would create a new account. "Cancel", a tap outside, Escape and B
	// cancel that confirmation, and only it, but not while the unlinking is on its way. Linking and
	// signing in, each the provider's own button, send the whole page to the provider, and come back
	// to this screen. Where the page can't leave, the linked accounts are only listed. Why a press
	// couldn't, or why the sign-in that came back failed, shows under them, with "Try again" where
	// picking up its session may still work.
	import type { Failure, Session } from '@partydita/core';
	import type { Me, OAuthStart, Provider, WebSignInProvider } from '@partydita/protocol';
	import { Button, Dialog, FailureNote, type I18n } from '@partydita/ui';
	import { tick, type Snippet } from 'svelte';
	import { unlink, type Unlinked } from './account';
	import { accountsOffer, LINK_START, SIGN_IN_START } from './linkedAccounts';
	import type { Step } from './maintenance';
	import { ROW_MARKS } from './marks/marks';
	import ProviderButton from './ProviderButton.svelte';
	import { PROVIDER_NAMES } from './providers';
	import { createSignInPress } from './signInPress.svelte';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		session,
		me,
		signInWith,
		signInFailure,
		pickUpAgain,
		claimBack,
		showQuestion,
		onAccountsChanged,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Keeps the session an unlinking answers. */
		session: Pick<Session, 'replaceWith'>;
		me: Me;
		/** Sends the page to a provider and back, where the platform can: none, nothing to press. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** Why the sign-in that came back failed, if it did, and whether it offers "Try again". */
		signInFailure: Extract<WebSignInState, { kind: 'failed' }> | undefined;
		/** That "Try again": picks up the session the sign-in left once more. */
		pickUpAgain: (() => Promise<void>) | undefined;
		/** Takes Back (Escape, B) while it asks to confirm, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/**
		 * Shows a question over the screen, outside it, which keeps the screen out of reach while it
		 * asks: none once it's answered.
		 */
		showQuestion: (question: Snippet | undefined) => void;
		/** The linked accounts changed, or may have: one was unlinked, or the list was out of date. */
		onAccountsChanged: () => void;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	const offer = $derived(accountsOffer(me, signInWith !== undefined));
	// The linked account the player is asked to confirm unlinking, and whether it's being unlinked.
	let confirming = $state<Provider>();
	let unlinking = $state(false);
	// What the last unlinking came to: why the account wasn't unlinked, or which one was.
	let said = $state.raw<
		| {
				readonly kind: 'notUnlinked';
				readonly retry: () => void;
				readonly unlinked: Extract<Unlinked, { kind: 'refused' | 'note' }>;
		  }
		| { readonly kind: 'unlinked'; readonly provider: Provider }
	>();
	// The providers' buttons, which wait while an account is being unlinked. Only the last press or
	// unlinking says what it came to.
	const signIn = createSignInPress({
		signInWith: () => signInWith,
		busy: () => unlinking,
		onPress: () => (said = undefined),
		onMaintenance: (step) => onMaintenance(step),
	});
	let section = $state<HTMLElement>();
	// Why picking up the session that came back failed, where that offers "Try again".
	const notPickedUp = $derived<Extract<Failure, { kind: 'note' }> | undefined>(
		signInFailure?.retry ? { kind: 'note', text: signInFailure.text, retry: true } : undefined,
	);

	const providerName = (provider: Provider): string => i18n.t(PROVIDER_NAMES[provider]);

	// Nothing more is said of the last press or unlinking.
	const quiet = () => {
		said = undefined;
		signIn.forget();
	};

	// The linked account unlinked last, whose button goes at once, before the list shows it gone.
	let gone = $state<Provider>();

	const ask = (provider: Provider) => {
		if (signIn.leaving || unlinking) return;
		quiet();
		confirming = provider;
		showQuestion(confirmation);
	};

	// The question goes, and the dialog gives the focus back to the button that asked.
	const cancel = () => {
		if (unlinking) return;
		confirming = undefined;
		showQuestion(undefined);
	};

	const confirm = async (provider: Provider): Promise<void> => {
		if (unlinking) return;
		unlinking = true;
		quiet();
		const answer = await unlink(session, provider);
		unlinking = false;
		const retry = () => void confirm(provider);
		if (answer.kind === 'unlinked') {
			confirming = undefined;
			gone = provider;
			showQuestion(undefined);
			said = { kind: 'unlinked', provider };
			// The button that asked is gone with the question: the focus stays in the list rather than
			// leave the screen, once the screen is within reach again.
			void tick().then(() => section?.focus());
			onAccountsChanged();
		} else if (answer.kind === 'maintenance') onMaintenance(retry);
		else if (answer.kind === 'refused' || answer.kind === 'note') {
			confirming = undefined;
			showQuestion(undefined);
			said = { kind: 'notUnlinked', retry, unlinked: answer };
			// The list may be out of date: the account had changed elsewhere.
			if (answer.kind === 'refused') onAccountsChanged();
		}
		// Signed out: the screen closes.
	};

	// Asking to confirm: the focus goes to "Cancel", so that a press meant for something else never
	// unlinks, and Back cancels the confirmation rather than close the screen, until it's gone.
	const asking = (safe: HTMLElement) => {
		safe.querySelector<HTMLElement>('button')?.focus();
		return claimBack(cancel);
	};
</script>

{#snippet confirmation()}
	{#if confirming}
		{@const provider = confirming}
		{@const name = providerName(provider)}
		<Dialog
			title={i18n.t('account.unlinkTitle', { provider: name })}
			describedby="{id}-confirm"
			close={i18n.t('account.cancel')}
			asks
			busy={unlinking}
			onClose={cancel}
		>
			<p id="{id}-confirm">
				{i18n.t('account.unlinkConfirm')}
				{#if provider === 'discord'}
					{i18n.t('account.unlinkDiscord')}
				{/if}
			</p>
			{#snippet actions()}
				<Button describedby="{id}-confirm" busy={unlinking} onclick={() => void confirm(provider)}>
					{unlinking ? i18n.t('account.unlinking') : i18n.t('account.unlink', { provider: name })}
				</Button>
				<span {@attach asking}>
					<Button variant="secondary" onclick={cancel}>{i18n.t('account.cancel')}</Button>
				</span>
			{/snippet}
		</Dialog>
	{/if}
{/snippet}

<section
	class="accounts"
	aria-labelledby="{id}-title"
	aria-busy={signIn.leaving !== undefined || unlinking}
	tabindex="-1"
	bind:this={section}
>
	<h3 id="{id}-title">{i18n.t('account.accounts')}</h3>
	{#if offer.kind === 'guest'}
		<p>{i18n.t('account.guest')}</p>
		{#if offer.signIn.length > 0}
			<p>{i18n.t('account.guestSignIn')}</p>
			<div class="providers">
				{#each offer.signIn as provider (provider)}
					<ProviderButton
						{i18n}
						{provider}
						action="signIn"
						leaving={signIn.leaving === provider}
						onclick={() => void signIn.press(provider, SIGN_IN_START)}
					/>
				{/each}
			</div>
		{/if}
	{:else}
		<ul>
			{#each offer.linked as row (row.provider)}
				{@const mark = ROW_MARKS[row.provider]}
				<li>
					<div class="row">
						<span class="who">
							<!-- The provider's own mark: its name beside it says it to a screen reader. -->
							{#if mark?.round}
								<span class="mark round"><img src={mark.src} alt="" /></span>
							{:else if mark}
								<img class="mark" src={mark.src} alt="" />
							{/if}
							<span class="provider">
								<strong>{providerName(row.provider)}</strong>
								<span class="linked">{i18n.t('account.linked')}</span>
							</span>
						</span>
						{#if row.unlink && gone !== row.provider}
							<Button quiet haspopup="dialog" onclick={() => ask(row.provider)}>
								{i18n.t('account.unlink', { provider: providerName(row.provider) })}
							</Button>
						{/if}
					</div>
				</li>
			{/each}
			{#each offer.link as provider (provider)}
				<li class="link">
					<ProviderButton
						{i18n}
						{provider}
						action="link"
						leaving={signIn.leaving === provider}
						onclick={() => void signIn.press(provider, LINK_START)}
					/>
				</li>
			{/each}
		</ul>
	{/if}
	{#if signIn.notLeft?.departure.kind === 'note'}
		<FailureNote {i18n} note={signIn.notLeft.departure} onRetry={signIn.notLeft.retry} />
	{:else if signIn.notLeft?.departure.kind === 'refused'}
		<p class="failed" role="alert">{i18n.t(signIn.notLeft.departure.text)}</p>
	{:else if said?.kind === 'notUnlinked' && said.unlinked.kind === 'note'}
		<FailureNote {i18n} note={said.unlinked} onRetry={said.retry} />
	{:else if said?.kind === 'notUnlinked' && said.unlinked.kind === 'refused'}
		<p class="failed" role="alert">{i18n.t(said.unlinked.text)}</p>
	{:else if said?.kind === 'unlinked'}
		<p role="status">{i18n.t('account.unlinked', { provider: providerName(said.provider) })}</p>
	{:else if notPickedUp}
		<FailureNote {i18n} note={notPickedUp} onRetry={() => void pickUpAgain?.()} />
	{:else if signInFailure}
		<p class="failed" role="alert">{i18n.t(signInFailure.text)}</p>
	{/if}
</section>

<svelte:window onpageshow={signIn.pageShown} />

<style>
	.accounts {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	/* It takes the focus only so that it doesn't leave the screen: no ring. */
	.accounts:focus {
		outline: none;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
	}

	p {
		margin: 0;
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 8px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 8%);
	}

	/* The provider and its button on one line where they fit, and the button under it where they
	   don't. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 44px;
	}

	/* A provider still to link is its own button, under the linked ones, on no box of its own. */
	li.link {
		padding: 0;
		background: none;
	}

	.who {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	/* Google's icon button at 24 px, and Discord's symbol as wide, at its own 1.32:1. */
	.mark {
		flex: none;
		width: 24px;
		height: 24px;
		object-fit: contain;
	}

	/* Google's icon-only button as its guidelines' download draws it at 40 px: a white circle in a
	   1 px #747775 ring inside its edge, and the G, 20 px, centered: at 24 px, the G is 12. */
	.round {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid #747775;
		border-radius: 50%;
		background: #fff;
	}

	.round img {
		width: 12px;
		height: 12px;
	}

	.provider {
		display: flex;
		flex-direction: column;
	}

	.linked {
		font-size: 0.875rem;
		opacity: 0.8;
	}

	/* The providers' buttons one under the other, each as wide as the screen. */
	.providers {
		display: grid;
		gap: 8px;
	}

	.failed {
		color: #ffc2c2;
		font-weight: 600;
	}
</style>
