<script lang="ts">
	// The account screen, over the plaza, the screen's bar and its notices: who the player is, as
	// the server says when it opens, with their avatar, nickname and level, then their nickname, a
	// row for their 3D character, the accounts they sign in with, each changed in place, and last
	// the ways out: logging out, here or everywhere, or why not, and deleting the account, which it
	// tells once done. At its foot, the terms of use and the privacy notice. The character's row opens
	// "Your character" in the sheet's place, with the avatar's choices, headed by Back, which Escape
	// and B go back with too, the focus back on the row; it tells its holder the character it shows
	// the player in, picked or saved, as that changes, and none as it goes. A change shows in the bar
	// at once, through the session it stores. While it loads it says so, and a failure says why, with
	// "Try again", or shows as the maintenance screen. It's a sheet, which opens with the focus on
	// itself and gives it back to what had it: "Close", or Back where it opened from "Your profile", a
	// tap outside, Escape and B close it, but while unlinking an account or a way out asks to confirm,
	// in a dialog over it, Escape and B cancel that instead, and the rest of the screen waits.
	import type { Session } from '@partydita/core';
	import type {
		Character,
		Me,
		OAuthStart,
		PublicUser,
		WebSignInProvider,
	} from '@partydita/protocol';
	import { Avatar, FailureNote, Row, Rows, Sheet, type I18n } from '@partydita/ui';
	import { tick, untrack, type ComponentProps, type Snippet } from 'svelte';
	import { loadMe, type Loaded } from './account';
	import AccountConfirm from './AccountConfirm.svelte';
	import { avatarOptions } from './avatarChoices';
	import AvatarPicker from './AvatarPicker.svelte';
	import { characterLine, startingCharacter } from './characterChoices';
	import CharacterFlat from './CharacterFlat.svelte';
	import CharacterPicker from './CharacterPicker.svelte';
	import LeaveAccount from './LeaveAccount.svelte';
	import LegalLinks from './LegalLinks.svelte';
	import LinkedAccounts from './LinkedAccounts.svelte';
	import type { Step } from './maintenance';
	import NicknameForm from './NicknameForm.svelte';
	import GuestBadge from './profile/GuestBadge.svelte';
	import { levelLine } from './profile/level';
	import type { OpenPage } from './siteLinks';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		session,
		entry,
		threeD,
		fromProfile = false,
		signInWith,
		signInFailure,
		pickUpAgain,
		claimBack,
		openPage,
		onTry,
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
		/** Whether it opened over "Your profile", which closing it goes back to: Back, not Close. */
		fromProfile?: boolean;
		/** Sends the page to a provider and back, where the platform can: none, nothing to link. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** Why the sign-in that came back to this screen failed, if it did. */
		signInFailure: Extract<WebSignInState, { kind: 'failed' }> | undefined;
		/** Its "Try again", where it offers one: picks up the session the sign-in left once more. */
		pickUpAgain: (() => Promise<void>) | undefined;
		/** Lets a step or a confirmation take Back (Escape, B), until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** Opens the terms outside the app, where a plain link can't. */
		openPage: OpenPage | undefined;
		/**
		 * The character "Your character" shows the player in, picked or as saved, on each change, and
		 * null as it goes.
		 */
		onTry: (character: Character | null) => void;
		onClose: () => void;
		/** The account was deleted, and the device forgot its session. */
		onDeleted: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
	} = $props();

	const id = $props.id();
	// What the server said the account is, replaced whole by each answer.
	let me = $state.raw<Me>();
	let loading = $state(false);
	let failure = $state.raw<Extract<Loaded, { kind: 'note' }>>();
	// The way out that asks to confirm, while it does, and the question a linked account asks.
	let asking = $state<ComponentProps<typeof AccountConfirm>['ask']>();
	let question = $state.raw<Snippet>();
	// Whether "Your character" shows in the sheet's place.
	let picking = $state(false);
	const options = $derived(me ? avatarOptions(me) : []);
	const character = $derived(me && startingCharacter(me.user));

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

	/** Back from "Your character" to the account, the focus on the row that opened it. */
	const leavePicking = () => {
		picking = false;
		void tick().then(() => document.getElementById(`${id}-character`)?.focus());
	};

	// "Your character" takes the focus as it shows, on its first choice picked, without scrolling its
	// preview out of a short screen, and Back from Escape and B while it shows, which goes back to
	// the account.
	const pickingShows = (shown: HTMLElement) => {
		shown.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true });
		return claimBack(leavePicking);
	};
</script>

{#snippet face()}
	<!-- The character as it's saved, drawn flat: the row's words say what it is. -->
	<span class="face" aria-hidden="true">
		{#if character}<CharacterFlat {character} />{/if}
	</span>
{/snippet}

<Sheet
	title={i18n.t(picking ? 'account.character' : 'account.title')}
	close={i18n.t('account.close')}
	back={picking
		? i18n.t('account.backToAccount')
		: fromProfile
			? i18n.t('account.backToProfile')
			: undefined}
	onBack={picking ? leavePicking : onClose}
	busy={loading}
	covered={asking !== undefined || question !== undefined}
	{onClose}
>
	{#if failure}
		<FailureNote {i18n} note={failure} onRetry={() => void load()} />
	{/if}
	{#if me && picking}
		<div class="step" {@attach pickingShows}>
			<CharacterPicker
				{i18n}
				{session}
				user={me.user}
				{threeD}
				onSaved={(user) => saved(user)}
				{onTry}
				{onMaintenance}
			>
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
			</CharacterPicker>
		</div>
	{:else if me}
		<div class="who">
			<Avatar
				id={me.user.id}
				nickname={me.user.name}
				avatar={me.user.avatar}
				size={44}
				label={i18n.t('avatar.label', { name: me.user.name })}
			/>
			<div class="about">
				<p class="name">
					<span>{me.user.name}</span>
					{#if me.user.kind === 'guest'}
						<GuestBadge {i18n} />
					{/if}
				</p>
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
		{#if character}
			<Rows>
				<Row
					id="{id}-character"
					title={i18n.t('account.character')}
					detail={characterLine(i18n, character, false)}
					mark={face}
					opens
					onclick={() => (picking = true)}
				/>
			</Rows>
		{/if}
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
	{#if !picking}
		<!-- Whatever the account's answer, so that the terms are always a press away. -->
		<LegalLinks {i18n} {openPage} centered />
	{/if}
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

	.step {
		display: flex;
		flex-direction: column;
	}

	/* The avatar beside the nickname, cut short where it doesn't fit, and the level under it. */
	.who {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.about {
		min-width: 0;
	}

	.name {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
		font: var(--ui-text-subheading);
	}

	.name span:first-child {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.level {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* The character in a disc of the raised tone, as a row's mark, from its head down. */
	.face {
		display: block;
		flex: none;
		width: 40px;
		height: 40px;
		overflow: hidden;
		border-radius: 50%;
		background: var(--ui-raised);
	}

	.face :global(svg) {
		display: block;
		width: 100%;
		height: auto;
		margin-top: 4px;
	}
</style>
