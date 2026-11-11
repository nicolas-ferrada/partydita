<script lang="ts">
	// The entry, where a player with no session signs in, over the plaza that loads behind it. Opened
	// from a room's link, it says which room they were invited to, over the rest. Its nickname comes
	// already written, one of the client's suggestions in the language on screen
	// until the player types, and the field says and keeps its limit. Under the terms, "Accept and
	// play" creates a guest with that nickname in the same press: nothing is sent before it. A
	// nickname the server refuses says why under the field, which takes the focus back; any other
	// failure shows under the button, or as the maintenance screen. Where the platform signs in with
	// a provider by redirect, a button for each, under it, as that provider's rules draw it, sends
	// the whole page there, and says so while it goes. Why one couldn't, or why the sign-in that came back failed, shows under them,
	// with "Try again" where picking up its session may still work. Where the page goes on to the
	// account screen once the player is in, a line over the buttons says so, and their sign-in comes
	// back to it. After the player deleted their account, a line under the heading says it's done.
	// It opens with the focus on the field, and fits the part of the screen a phone's keyboard
	// leaves, keeping the button in view while the player types.
	import type { Failure, Session } from '@partydita/core';
	import { PALETTE } from '@partydita/game-kit/palette';
	import {
		NICKNAME_MAX_LENGTH,
		WEB_SIGN_IN_PROVIDERS,
		type OAuthStart,
		type WebSignInProvider,
	} from '@partydita/protocol';
	import { Button, FailureNote, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import Consent from './Consent.svelte';
	import { enterAsGuest, type GuestEntry, type Refusal } from './guest';
	import { SIGN_IN_START } from './linkedAccounts';
	import type { Step } from './maintenance';
	import { suggestNickname } from './nicknames';
	import ProviderButton from './ProviderButton.svelte';
	import { createSignInPress } from './signInPress.svelte';
	import type { OpenPage } from './siteLinks';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		session,
		invited,
		openPage,
		top,
		signInWith,
		signInFailure,
		pickUpAgain,
		toAccount = false,
		deleted = false,
		onMaintenance,
		onOutdated,
	}: {
		i18n: I18n;
		/** Keeps the guest's session once the server answers it. */
		session: Pick<Session, 'replaceWith'>;
		/** The code of the room the page's link invites the player to, if any. */
		invited: string | undefined;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/** How much of its top, in pixels, the screen's bar and notices cover. */
		top: number;
		/**
		 * Signs in with a provider by redirect, with what `start` asks for besides, where the platform
		 * can: none, no buttons.
		 */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** Why the sign-in that came back failed, if it did, and whether it offers "Try again". */
		signInFailure: Extract<WebSignInState, { kind: 'failed' }> | undefined;
		/** That "Try again": picks up the session the sign-in left once more. */
		pickUpAgain: (() => Promise<void>) | undefined;
		/** Whether the page goes on to the account screen once the player is in. */
		toAccount?: boolean;
		/** Whether the player just deleted their account. */
		deleted?: boolean;
		/** A press met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server says this version is out of date, which the new-version notice then says too. */
		onOutdated: () => void;
	} = $props();

	const id = $props.id();
	// Once per showing, so that switching the language swaps it for the same one in the other.
	const suggestion = suggestNickname();
	// Once the player types, the field is theirs: the suggestion never comes back.
	let typed = $state<string>();
	const nickname = $derived(typed ?? i18n.t(suggestion));
	let busy = $state(false);
	let refused = $state<Refusal>();
	let failure = $state.raw<Exclude<GuestEntry, { kind: 'in' | 'maintenance' | 'refused' }>>();
	let field = $state<HTMLInputElement>();
	let accept = $state<HTMLElement>();
	// The part of the screen a phone's keyboard leaves, while the page isn't zoomed in.
	let visible = $state.raw<{ top: number; height: number }>();

	// The providers' buttons, which wait while the guest's entry is on its way.
	const signIn = createSignInPress({
		signInWith: () => signInWith,
		busy: () => busy,
		onMaintenance: (step) => onMaintenance(step),
	});
	// The text under the providers' buttons, but a failure with "Try again": why the last press
	// couldn't send the page, or else why the sign-in that came back failed.
	const providerFailure = $derived(
		signIn.notLeft === undefined
			? signInFailure?.text
			: signIn.notLeft.departure.kind === 'refused'
				? signIn.notLeft.departure.text
				: undefined,
	);
	// Why picking up the session that came back failed, where that offers "Try again", while no
	// press has said anything since.
	const notPickedUp = $derived<Extract<Failure, { kind: 'note' }> | undefined>(
		signIn.notLeft === undefined && signInFailure?.retry
			? { kind: 'note', text: signInFailure.text, retry: true }
			: undefined,
	);

	const enter = async (): Promise<void> => {
		if (busy || signIn.leaving) return;
		busy = true;
		refused = undefined;
		failure = undefined;
		const entered = await enterAsGuest(session, nickname);
		busy = false;
		if (entered.kind === 'maintenance') onMaintenance(enter);
		else if (entered.kind === 'refused') {
			refused = entered.text;
			field?.focus();
			field?.select();
		} else if (entered.kind !== 'in') {
			failure = entered;
			if (entered.kind === 'outdated') onOutdated();
		}
	};

	const retryPickUp = (): void => {
		if (busy || signIn.leaving) return;
		void pickUpAgain?.();
	};

	// A phone's keyboard covers the bottom of the screen without resizing the page. The entry fits
	// what's left, and while the player types, it scrolls the button into it, under the field.
	const fitVisible = () => {
		const viewport = window.visualViewport;
		if (!viewport) return;
		const fit = () => {
			visible =
				viewport.scale > 1 ? undefined : { top: viewport.offsetTop, height: viewport.height };
		};
		const refit = () => {
			fit();
			// Once the entry has its new height.
			void tick().then(() => {
				if (document.activeElement === field) accept?.scrollIntoView({ block: 'nearest' });
			});
		};
		// Measured first in the frame the entry first shows in, which lays the page out anyway:
		// measured as it mounts, it would hold the page's first task to lay it all out there.
		const first = requestAnimationFrame(fit);
		viewport.addEventListener('resize', refit);
		viewport.addEventListener('scroll', fit);
		return () => {
			cancelAnimationFrame(first);
			viewport.removeEventListener('resize', refit);
			viewport.removeEventListener('scroll', fit);
		};
	};

	// Focused in the frame the entry first shows in, as its place is measured (above).
	const focusOnShow = (input: HTMLInputElement) => {
		const frame = requestAnimationFrame(() => {
			input.focus({ preventScroll: true });
			input.select();
		});
		return () => cancelAnimationFrame(frame);
	};

	const onKey = (event: KeyboardEvent) => {
		// Done with the nickname: the focus goes to the button, whose own press accepts.
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		accept?.querySelector('button')?.focus();
	};
</script>

<section
	class="entry"
	style:top={visible ? `${visible.top}px` : undefined}
	style:height={visible ? `${visible.height}px` : undefined}
	style:padding-top="{top}px"
	style:scroll-padding-top="{top}px"
	aria-labelledby="{id}-title"
	aria-describedby={invited === undefined ? undefined : `${id}-invited`}
	{@attach fitVisible}
>
	<div class="card" aria-busy={busy}>
		<!-- The plaza's sign, dimmed behind: the page's own heading already names it to screen readers. -->
		<p class="sign" aria-hidden="true">{i18n.t('app.name')}</p>
		{#if invited !== undefined}
			<p id="{id}-invited" class="invited">{i18n.t('entry.invited', { code: invited })}</p>
		{/if}
		<h2 id="{id}-title">{i18n.t('entry.title')}</h2>
		{#if deleted}
			<p class="deleted" role="status" style:--mint={PALETTE.mint}>{i18n.t('entry.deleted')}</p>
		{/if}
		<Consent {i18n} id="{id}-accepting" {openPage} />
		<div class="nickname">
			<label for="{id}-nickname">{i18n.t('entry.nickname')}</label>
			<input
				bind:this={field}
				id="{id}-nickname"
				type="text"
				value={nickname}
				maxlength={NICKNAME_MAX_LENGTH}
				autocomplete="nickname"
				autocapitalize="words"
				spellcheck="false"
				enterkeyhint="done"
				aria-invalid={refused !== undefined}
				aria-describedby={refused ? `${id}-limit ${id}-refused` : `${id}-limit`}
				oninput={(event) => {
					typed = event.currentTarget.value;
					refused = undefined;
				}}
				onkeydown={onKey}
				{@attach focusOnShow}
			/>
			<p id="{id}-limit" class="limit">
				{i18n.t('entry.nicknameLimit', { max: NICKNAME_MAX_LENGTH })}
			</p>
			{#if refused}
				<p id="{id}-refused" class="refused">{i18n.t(refused)}</p>
			{/if}
		</div>
		<div class="accept" bind:this={accept}>
			<Button big describedby="{id}-accepting" onclick={() => void enter()}>
				{i18n.t(busy ? 'entry.entering' : 'entry.accept')}
			</Button>
		</div>
		{#if failure?.kind === 'note'}
			<FailureNote {i18n} note={failure} onRetry={() => void enter()} />
		{:else if failure?.kind === 'outdated'}
			<p class="outdated" role="alert">{i18n.t('entry.outdated')}</p>
		{/if}
		{#if signInWith}
			<p class="or">{i18n.t('entry.or')}</p>
			{#if toAccount}
				<p class="to-account">{i18n.t('entry.toAccount')}</p>
			{/if}
			<div class="providers" aria-busy={signIn.leaving !== undefined}>
				{#each WEB_SIGN_IN_PROVIDERS as provider (provider)}
					<ProviderButton
						{i18n}
						{provider}
						action="continue"
						leaving={signIn.leaving === provider}
						onclick={() => void signIn.press(provider, toAccount ? SIGN_IN_START : undefined)}
					/>
				{/each}
			</div>
			{#if signIn.notLeft?.departure.kind === 'note'}
				<FailureNote {i18n} note={signIn.notLeft.departure} onRetry={signIn.notLeft.retry} />
			{:else if notPickedUp}
				<FailureNote {i18n} note={notPickedUp} onRetry={retryPickUp} />
			{:else if providerFailure}
				<p class="failed" role="alert">{i18n.t(providerFailure)}</p>
			{/if}
		{/if}
	</div>
</section>

<svelte:window onpageshow={signIn.pageShown} />

<style>
	/* Over the plaza, 3D or 2D, in its ink, which lets it show through; under the screen's bar and
	   its notices. The card sits in the middle where it fits, and scrolls from the top where it
	   doesn't. */
	.entry {
		position: fixed;
		z-index: 1;
		top: 0;
		right: 0;
		left: 0;
		box-sizing: border-box;
		display: flex;
		height: 100%;
		overflow-y: auto;
		padding-right: calc(16px + env(safe-area-inset-right));
		padding-bottom: calc(16px + env(safe-area-inset-bottom));
		padding-left: calc(16px + env(safe-area-inset-left));
		background: rgb(29 20 64 / 80%);
		color: #fff;
	}

	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: min(420px, 100%);
		margin: auto;
		padding: 20px 16px;
		border-radius: 24px;
		background: rgb(29 20 64);
		box-shadow: 0 8px 24px rgb(0 0 0 / 40%);
	}

	/* The logo's colors, from pink to yellow, as on the 2D plaza's sign. */
	.sign {
		background: linear-gradient(100deg, #fa2384, #fc685e 35%, #fda347 65%, #fdea5f);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		font-size: 2.5rem;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	/* Which room the link invites the player to, between the sign and the title: bold, a size under
	   the title. */
	.invited {
		font-size: 1.125rem;
		font-weight: 800;
		line-height: 1.3;
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.2;
	}

	p {
		margin: 0;
	}

	.nickname {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	label {
		font-weight: 600;
	}

	/* At least 16px of text, or Safari zooms the page in on the field's focus. */
	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 48px;
		padding: 0 14px;
		border: 2px solid rgb(255 255 255 / 60%);
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font: inherit;
		font-size: 1.125rem;
	}

	input[aria-invalid='true'] {
		border-color: #ff9b9b;
	}

	input:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	.limit {
		font-size: 0.875rem;
		opacity: 0.8;
	}

	/* Scrolled into view with some room under it, over a phone's keyboard. */
	.accept {
		scroll-margin-bottom: 12px;
	}

	.refused,
	.outdated,
	.failed {
		color: #ffc2c2;
		font-weight: 600;
	}

	.outdated,
	.failed {
		text-align: center;
	}

	/* Something that went well, in the palette's mint. */
	.deleted {
		color: var(--mint);
		font-weight: 700;
	}

	.to-account {
		text-align: center;
	}

	/* A word between two rules: the other way in. */
	.or {
		display: flex;
		align-items: center;
		gap: 12px;
		opacity: 0.8;
	}

	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: 1px solid currentColor;
	}

	/* One under the other, each as wide as the card. */
	.providers {
		display: grid;
		gap: 8px;
	}
</style>
