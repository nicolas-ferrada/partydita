<script lang="ts">
	// The account screen, over the plaza, the screen's bar and its notices: who the player is, as
	// the server says when it opens, with their avatar, nickname and level, then their nickname, their
	// 3D character, their avatar and the accounts they sign in with, each changed in place, and last
	// the ways out: logging out, here or everywhere, or why not, and deleting the account, which it
	// tells once done. At its foot, the terms of use and the privacy notice. A change shows in the
	// bar at once, through the session it stores. While it loads it says so, and a failure says why,
	// with "Try again", or shows as the maintenance screen. It's a sheet, which opens with the focus
	// on itself and gives it back to what had it: "Close", a tap outside, Escape and B close it, but
	// while unlinking an account or a way out asks to confirm, in a dialog over it, Escape and B cancel
	// that instead, and the rest of the screen waits.
	import type { Session } from '@partydita/core';
	import type { Me, OAuthStart, PublicUser, WebSignInProvider } from '@partydita/protocol';
	import { Avatar, FailureNote, Sheet, type I18n } from '@partydita/ui';
	import { untrack, type ComponentProps, type Snippet } from 'svelte';
	import { loadMe, type Loaded } from './account';
	import AccountConfirm from './AccountConfirm.svelte';
	import { avatarOptions } from './avatarChoices';
	import AvatarPicker from './AvatarPicker.svelte';
	import CharacterPicker from './CharacterPicker.svelte';
	import LeaveAccount from './LeaveAccount.svelte';
	import LegalLinks from './LegalLinks.svelte';
	import LinkedAccounts from './LinkedAccounts.svelte';
	import type { Step } from './maintenance';
	import NicknameForm from './NicknameForm.svelte';
	import { levelLine } from './profile/level';
	import type { OpenPage } from './siteLinks';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		session,
		entry,
		threeD,
		signInWith,
		signInFailure,
		pickUpAgain,
		claimBack,
		openPage,
		onClose,
		onDeleted,
		onMaintenance,
	}: {
		i18n: I18n;
		/**
		 * The signed-in player's session, which every change sends and keeps anew, and logging out
		 * forgets.
		 */
		session: Pick<Session, 'send' | 'replaceWith' | 'logOut'>;
		/** Whether the platform has an entry, where a player with no session signs in. */
		entry: boolean;
		/** Whether the character's preview may draw in 3D: not with the plaza off or fallen back to 2D. */
		threeD: boolean;
		/** Sends the page to a provider and back, where the platform can: none, nothing to link. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** Why the sign-in that came back to this screen failed, if it did. */
		signInFailure: Extract<WebSignInState, { kind: 'failed' }> | undefined;
		/** Its "Try again", where it offers one: picks up the session the sign-in left once more. */
		pickUpAgain: (() => Promise<void>) | undefined;
		/** Lets a confirmation take Back (Escape, B) from the screen, until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		onClose: () => void;
		/** The account was deleted, and the device forgot its session. */
		onDeleted: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	// What the server said the account is, replaced whole by each answer.
	let me = $state.raw<Me>();
	let loading = $state(false);
	let failure = $state.raw<Extract<Loaded, { kind: 'note' }>>();
	// The way out that asks to confirm, while it does, and the question a linked account asks.
	let asking = $state<ComponentProps<typeof AccountConfirm>['ask']>();
	let question = $state.raw<Snippet>();
	const options = $derived(me ? avatarOptions(me) : []);

	/** Loads the account, keeping what shows meanwhile: the maintenance screen's "Try again" repeats it. */
	const load = async (): Promise<void> => {
		if (loading) return;
		loading = true;
		failure = undefined;
		const loaded = await loadMe(session);
		loading = false;
		if (loaded.kind === 'loaded') me = loaded.me;
		else if (loaded.kind === 'maintenance') onMaintenance(load);
		else if (loaded.kind === 'note') failure = loaded;
		// Signed out: the screen closes.
	};

	/** A change the server saved: the player as it answered them, and the avatar's choice. */
	const saved = (user: PublicUser, choice?: string) => {
		if (!me) return;
		me = { ...me, user, avatar: choice === undefined ? me.avatar : { ...me.avatar, choice } };
	};

	// As it opens. Untracked, so that what the load changes never loads it again.
	$effect(() => untrack(() => void load()));
</script>

<Sheet
	title={i18n.t('account.title')}
	close={i18n.t('account.close')}
	busy={loading}
	covered={asking !== undefined || question !== undefined}
	{onClose}
>
	{#if failure}
		<FailureNote {i18n} note={failure} onRetry={() => void load()} />
	{/if}
	{#if me}
		<div class="who">
			<Avatar
				id={me.user.id}
				nickname={me.user.name}
				avatar={me.user.avatar}
				size={64}
				label={i18n.t('avatar.label', { name: me.user.name })}
			/>
			<div>
				<p class="name">{me.user.name}</p>
				<p class="level">{levelLine(i18n, me.user.level)}</p>
			</div>
		</div>
		<NicknameForm
			{i18n}
			{session}
			current={me.user.name}
			onSaved={(user) => saved(user)}
			{onMaintenance}
		/>
		<CharacterPicker
			{i18n}
			{session}
			user={me.user}
			{threeD}
			onSaved={(user) => saved(user)}
			{onMaintenance}
		/>
		<AvatarPicker
			{i18n}
			{session}
			playerId={me.user.id}
			nickname={me.user.name}
			{options}
			marked={me.avatar.choice}
			onSaved={saved}
			{onMaintenance}
		/>
		<LinkedAccounts
			{i18n}
			{session}
			{me}
			{signInWith}
			{signInFailure}
			{pickUpAgain}
			{claimBack}
			showQuestion={(asked) => (question = asked)}
			onAccountsChanged={() => void load()}
			{onMaintenance}
		/>
		<LeaveAccount
			{i18n}
			{session}
			kind={me.user.kind}
			{entry}
			onAsk={(ending) => (asking = ending)}
		/>
	{:else if !failure}
		<p role="status">{i18n.t('account.loading')}</p>
	{/if}
	<!-- Whatever the account's answer, so that the terms are always a press away. -->
	<LegalLinks {i18n} {openPage} />
</Sheet>

{#if asking}
	<AccountConfirm
		{i18n}
		{session}
		ask={asking}
		{claimBack}
		onCancel={() => (asking = undefined)}
		{onDeleted}
		{onMaintenance}
	/>
{/if}

{@render question?.()}

<style>
	p {
		margin: 0;
	}

	.who {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.who > div {
		min-width: 0;
	}

	.name {
		overflow: hidden;
		font: var(--ui-text-heading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.level {
		color: var(--ui-muted);
	}
</style>
