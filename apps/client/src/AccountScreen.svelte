<script lang="ts">
	// The account screen, over the plaza, the screen's bar and its notices: who the player is, as
	// the server says when it opens, with their avatar, nickname and level, then their nickname, their
	// avatar's choices, the accounts they sign in with, each changed in place, and last the ways out:
	// logging out, here or everywhere, or why not, and deleting the account, which it tells once done.
	// At its foot, the terms of use and the privacy notice. Their character is the Shop's, in "Your
	// profile". A change shows in the bar at once, through the session it stores. While it loads it
	// says so, and shows its shape where that lasts, where the account then fades in; and a failure
	// says why, with "Try again", or shows as the maintenance screen. What shows the account but who
	// the player is comes as a chunk of its own, asked for as it opens, while the account loads: the
	// same shape stands for both, and its failure says it couldn't connect, with "Try again", or,
	// where a newer build took it away, that a new version is ready, with the platform's relaunch.
	// It's a sheet, which opens with the focus on itself and gives it back to what had it: "Close", or
	// Back where it opened from "Your profile", a tap outside, Escape and B close it, but while
	// unlinking an account or a way out asks to confirm, in a dialog over it, Escape and B cancel that
	// instead, and the rest of the screen waits.
	import type { Platform, Session, VersionCheck } from '@partydita/core';
	import type { Me, OAuthStart, PublicUser, WebSignInProvider } from '@partydita/protocol';
	import {
		Avatar,
		ChunkFailureNote,
		FailureNote,
		Sheet,
		Skeleton,
		SkeletonRows,
		Wait,
		type I18n,
		type WithLaterTexts,
	} from '@partydita/ui';
	import { untrack, type ComponentProps, type Snippet } from 'svelte';
	import { loadMe, type Loaded } from './account';
	import type AccountConfirm from './AccountConfirm.svelte';
	import type * as AccountParts from './accountParts';
	import LegalLinks from './LegalLinks.svelte';
	import type { Step } from './maintenance';
	import GuestBadge from './profile/GuestBadge.svelte';
	import { levelLine } from './profile/level';
	import type { OpenPage } from './siteLinks';
	import { createChunk } from './version/chunk.svelte';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		withLaterTexts,
		session,
		entry,
		fromProfile = false,
		signInWith,
		signInFailure,
		pickUpAgain,
		claimBack,
		openPage,
		version,
		relaunch,
		onClose,
		onDeleted,
		onMaintenance,
	}: {
		i18n: I18n;
		/** Makes its parts' fetch wait for the texts that come after the first screen too. */
		withLaterTexts: WithLaterTexts;
		/**
		 * The signed-in player's session, which every change sends and keeps anew, and logging out
		 * forgets.
		 */
		session: Pick<Session, 'send' | 'replaceWith' | 'logOut'>;
		/** Whether the platform has an entry, where a player with no session signs in. */
		entry: boolean;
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
		/** Asked where its parts' code didn't come, whether a newer build took it away. */
		version: VersionCheck;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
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

	/** A change the server saved: the player as it answered them. */
	const saved = (user: PublicUser) => {
		if (me) me = { ...me, user };
	};

	/** An avatar the server saved: the player as it answered them, and the choice now marked. */
	const avatarSaved = (user: PublicUser, choice: string) => {
		if (me) me = { ...me, user, avatar: { ...me.avatar, choice } };
	};

	// What shows the account but who the player is, a chunk of its own: asked for as the screen
	// opens, and again on "Try again" after it failed to come, which says the page couldn't connect;
	// or, where a newer build took it away, that a new version is ready, whatever else failed, since
	// only the platform's relaunch gets it.
	const OFFLINE: Extract<Loaded, { kind: 'note' }> = {
		kind: 'note',
		text: 'failure.offline',
		retry: true,
	};
	const partsCode = untrack(() =>
		createChunk(
			withLaterTexts((): Promise<typeof AccountParts> => import('./accountParts')),
			version,
		),
	);
	const parts = $derived(partsCode.module);
	const partsFailed = $derived(partsCode.failed);

	/** "Try again": whatever failed to come, the account or what shows it, is asked for again. */
	const retry = (): void => {
		partsCode.fetch();
		if (failure) void load();
	};

	// As it opens. Untracked, so that what the load changes never loads it again.
	$effect(() =>
		untrack(() => {
			partsCode.fetch();
			void load();
		}),
	);
</script>

<Sheet
	title={i18n.t('account.title')}
	close={i18n.t('account.close')}
	back={fromProfile ? i18n.t('account.backToProfile') : undefined}
	onBack={onClose}
	busy={loading || (parts === undefined && partsFailed === undefined)}
	covered={asking !== undefined || question !== undefined}
	{onClose}
>
	{#if partsFailed === 'outdated'}
		<ChunkFailureNote {i18n} failed={partsFailed} {relaunch} onRetry={retry} />
	{:else if failure || partsFailed}
		<FailureNote {i18n} note={failure ?? OFFLINE} onRetry={retry} />
	{/if}
	<Wait
		value={parts && me && { me, parts }}
		waiting={failure === undefined && partsFailed === undefined}
		label={i18n.t('account.loading')}
	>
		{#snippet shape()}
			<!-- As the screen lays itself out: who they are, their nickname's field and its Save, the
			     avatar's choices, as the picker lays them out, their accounts, and the ways out. -->
			<div class="who">
				<Skeleton round width="44px" />
				<div class="about">
					<Skeleton text="subheading" width="8em" />
					<Skeleton text="small" width="6em" />
				</div>
			</div>
			<div class="field">
				<Skeleton text="label" width="30%" />
				<div class="line">
					<Skeleton height="var(--ui-size-control)" radius="field" />
					<Skeleton width="5em" height="var(--ui-size-control)" radius="button" />
				</div>
				<Skeleton text="small" width="40%" />
			</div>
			<div class="field">
				<Skeleton text="subheading" width="25%" />
				<div class="own">
					{#each { length: 2 }, own (own)}
						<div class="choice">
							<Skeleton round width="var(--ui-size-touch)" />
							<Skeleton text="small" width="80%" />
						</div>
					{/each}
				</div>
				<div class="presets">
					{#each { length: 12 }, preset (preset)}
						<div class="choice">
							<Skeleton round width="var(--ui-size-touch)" />
						</div>
					{/each}
				</div>
			</div>
			<div class="field">
				<Skeleton text="subheading" width="40%" />
				<SkeletonRows count={2} face={28} />
			</div>
			<SkeletonRows count={4} face={28} lines={1} />
		{/snippet}
		{#snippet children({ me: account, parts: shown })}
			<div class="who">
				<Avatar
					id={account.user.id}
					nickname={account.user.name}
					avatar={account.user.avatar}
					size={44}
					label={i18n.t('avatar.label', { name: account.user.name })}
				/>
				<div class="about">
					<p class="name">
						<span>{account.user.name}</span>
						{#if account.user.kind === 'guest'}
							<GuestBadge {i18n} />
						{/if}
					</p>
					<p class="level">{levelLine(i18n, account.user.level)}</p>
				</div>
			</div>
			<shown.NicknameForm
				{i18n}
				{session}
				current={account.user.name}
				onSaved={(user) => saved(user)}
				{onMaintenance}
			/>
			<shown.AvatarPicker
				{i18n}
				{session}
				playerId={account.user.id}
				nickname={account.user.name}
				options={shown.avatarOptions(account)}
				marked={account.avatar.choice}
				onSaved={avatarSaved}
				{onMaintenance}
			/>
			<shown.LinkedAccounts
				{i18n}
				{session}
				me={account}
				{signInWith}
				{signInFailure}
				{pickUpAgain}
				{claimBack}
				showQuestion={(asked) => (question = asked)}
				onAccountsChanged={() => void load()}
				{onMaintenance}
			/>
			<shown.LeaveAccount
				{i18n}
				{session}
				kind={account.user.kind}
				{entry}
				onAsk={(ending) => (asking = ending)}
			/>
		{/snippet}
	</Wait>
	<!-- Whatever the account's answer, so that the terms are always a press away. -->
	<LegalLinks {i18n} {openPage} centered />
</Sheet>

{#if asking && parts}
	<parts.AccountConfirm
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

	/* The shape of a field, or of a heading over a group of rows, as they lay themselves out. */
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.line {
		display: flex;
		gap: var(--ui-space-2);
	}

	/* The avatar's choices, as the picker lays them out: the account's own, each named under it, then
	   the presets, as many to a line as fit. */
	.own {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.own .choice {
		width: 76px;
	}

	.presets {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(56px, 1fr));
		gap: var(--ui-space-1);
	}

	.choice {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		padding: var(--ui-space-2) 0;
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
</style>
