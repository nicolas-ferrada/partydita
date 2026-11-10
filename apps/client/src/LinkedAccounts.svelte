<script lang="ts">
	// The accounts a player signs in with, on the account screen. A guest has none, and signs in
	// with a provider, which keeps everything. An account lists each linked one, beside its
	// provider's own mark, links a provider it doesn't have, and unlinks one while another stays,
	// once the player confirms what that means: for Discord, that its Activity would create a new
	// account. "Cancel", Escape and B cancel that confirmation, and only it, but not while the
	// unlinking is on its way. Linking and signing in, each the provider's own button, send the
	// whole page to the provider, and come back to this screen. Where the page can't leave,
	// the linked accounts are only listed. Why a press couldn't, or why the sign-in that came back
	// failed, shows under them, with "Try again" where picking up its session may still work.
	import type { Failure, Session } from '@partydita/core';
	import type { Me, OAuthStart, Provider, WebSignInProvider } from '@partydita/protocol';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import { unlink, type Unlinked } from './account';
	import { accountsOffer, LINK_START, SIGN_IN_START } from './linkedAccounts';
	import type { Step } from './maintenance';
	import { ROW_MARKS } from './marks/marks';
	import ProviderButton from './ProviderButton.svelte';
	import { PROVIDER_NAMES } from './providers';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		session,
		me,
		signInWith,
		signInFailure,
		pickUpAgain,
		claimBack,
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
	// The provider the page is leaving for, until it's gone.
	let leaving = $state<WebSignInProvider>();
	// What the last press came to, when it says something: why the page couldn't leave, why an
	// account wasn't unlinked, or which one was.
	let said = $state.raw<
		| {
				readonly kind: 'notLeft';
				readonly retry: () => void;
				readonly departure: Exclude<Departure, { kind: 'leaving' | 'maintenance' }>;
		  }
		| {
				readonly kind: 'notUnlinked';
				readonly retry: () => void;
				readonly unlinked: Extract<Unlinked, { kind: 'refused' | 'note' }>;
		  }
		| { readonly kind: 'unlinked'; readonly provider: Provider }
	>();
	let section = $state<HTMLElement>();
	// Why picking up the session that came back failed, where that offers "Try again".
	const notPickedUp = $derived<Extract<Failure, { kind: 'note' }> | undefined>(
		signInFailure?.retry ? { kind: 'note', text: signInFailure.text, retry: true } : undefined,
	);

	const providerName = (provider: Provider): string => i18n.t(PROVIDER_NAMES[provider]);

	const leaveFor = async (provider: WebSignInProvider, start: OAuthStart): Promise<void> => {
		if (!signInWith || leaving || unlinking) return;
		leaving = provider;
		said = undefined;
		const departure = await signInWith(provider, start);
		// On its way: the buttons wait until the page is gone.
		if (departure.kind === 'leaving') return;
		leaving = undefined;
		const retry = () => void leaveFor(provider, start);
		if (departure.kind === 'maintenance') onMaintenance(retry);
		else said = { kind: 'notLeft', retry, departure };
	};

	const ask = (provider: Provider) => {
		if (leaving || unlinking) return;
		said = undefined;
		confirming = provider;
	};

	const cancel = (provider: Provider) => {
		if (unlinking) return;
		confirming = undefined;
		// Back to the button that asked, which shows again.
		void tick().then(() =>
			section?.querySelector<HTMLElement>(`[data-unlink="${provider}"] button`)?.focus(),
		);
	};

	const confirm = async (provider: Provider): Promise<void> => {
		if (unlinking) return;
		unlinking = true;
		said = undefined;
		const answer = await unlink(session, provider);
		unlinking = false;
		const retry = () => void confirm(provider);
		if (answer.kind === 'unlinked') {
			confirming = undefined;
			said = { kind: 'unlinked', provider };
			// The confirmation is gone: the focus stays in the list rather than leave the screen.
			section?.focus();
			onAccountsChanged();
		} else if (answer.kind === 'maintenance') onMaintenance(retry);
		else if (answer.kind === 'refused' || answer.kind === 'note') {
			confirming = undefined;
			said = { kind: 'notUnlinked', retry, unlinked: answer };
			section?.focus();
			// The list may be out of date: the account had changed elsewhere.
			if (answer.kind === 'refused') onAccountsChanged();
		}
		// Signed out: the screen closes.
	};

	// Asking to confirm: the focus goes to "Cancel", so that a press meant for something else never
	// unlinks, and Back cancels the confirmation rather than close the screen, until it's gone.
	const asking = (provider: Provider) => (confirmation: HTMLElement) => {
		confirmation.querySelector<HTMLElement>('.cancel button')?.focus();
		return claimBack(() => cancel(provider));
	};

	// The browser may keep the page as it was and show it again as the player comes back from the
	// provider without signing in: its buttons work again.
	const onPageShow = (event: PageTransitionEvent) => {
		if (event.persisted) leaving = undefined;
	};
</script>

<section
	class="accounts"
	aria-labelledby="{id}-title"
	aria-busy={leaving !== undefined || unlinking}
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
						leaving={leaving === provider}
						onclick={() => void leaveFor(provider, SIGN_IN_START)}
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
						{#if row.unlink && confirming !== row.provider}
							<span data-unlink={row.provider}>
								<Button quiet onclick={() => ask(row.provider)}>
									{i18n.t('account.unlink', { provider: providerName(row.provider) })}
								</Button>
							</span>
						{/if}
					</div>
					{#if row.unlink && confirming === row.provider}
						{@const provider = row.provider}
						<div
							class="confirm"
							role="group"
							aria-labelledby="{id}-confirm"
							{@attach asking(provider)}
						>
							<p id="{id}-confirm">
								{i18n.t('account.unlinkConfirm', { provider: providerName(provider) })}
								{#if provider === 'discord'}
									{i18n.t('account.unlinkDiscord')}
								{/if}
							</p>
							<div class="buttons">
								<Button describedby="{id}-confirm" onclick={() => void confirm(provider)}>
									{unlinking
										? i18n.t('account.unlinking')
										: i18n.t('account.unlink', { provider: providerName(provider) })}
								</Button>
								<span class="cancel">
									<Button quiet onclick={() => cancel(provider)}>{i18n.t('account.cancel')}</Button>
								</span>
							</div>
						</div>
					{/if}
				</li>
			{/each}
			{#each offer.link as provider (provider)}
				<li class="link">
					<ProviderButton
						{i18n}
						{provider}
						action="link"
						leaving={leaving === provider}
						onclick={() => void leaveFor(provider, LINK_START)}
					/>
				</li>
			{/each}
		</ul>
	{/if}
	{#if said?.kind === 'notLeft' && said.departure.kind === 'note'}
		<FailureNote {i18n} note={said.departure} onRetry={said.retry} />
	{:else if said?.kind === 'notLeft' && said.departure.kind === 'refused'}
		<p class="failed" role="alert">{i18n.t(said.departure.text)}</p>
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

<svelte:window onpageshow={onPageShow} />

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

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	/* The providers' buttons one under the other, each as wide as the screen. */
	.providers {
		display: grid;
		gap: 8px;
	}

	.confirm {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.failed {
		color: #ffc2c2;
		font-weight: 600;
	}
</style>
