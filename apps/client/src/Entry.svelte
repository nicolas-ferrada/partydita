<script lang="ts">
	// The entry, where a player with no session signs in: a sheet over the plaza that loads behind
	// it, which stays until they're in, under the screen's bar and its notices. It asks one thing,
	// what to call them, or, opened from a room's link, says which room they were invited to, under
	// the brand's logo, and never who's in it. Its nickname comes already written, one of the
	// client's suggestions in the language on screen until the player types, and the dice at the
	// field's end writes another; the field keeps its limit, and says it once the nickname reaches
	// it. "Play" creates a guest with
	// that nickname in the same press, as Enter in the field does, and sits them at the table of the
	// public room it starts them in, which the same request asks for (guest.ts), staying pressed until
	// that table is ready (play.ts), and the consent under it says
	// what that accepts: nothing is sent before it. Under "Play", where the entry wasn't opened from
	// a room's link, "Create a room with friends" gets the player in the same way, but takes them to
	// their own room rather than a public one, its Invite one press away (friendsStart.ts), and the
	// consent names both. Beside it, "I have a code" swaps both ways for a friend's room's code, under
	// the nickname, and "Join", which gets the player in and into that room, as its link would: from
	// then on, the entry is the one that link opens. A nickname the server refuses says why under the field, which takes the
	// focus back; any other failure shows under the buttons, or as the maintenance screen, and its
	// "Try again" presses the same way again. Where the platform signs in with a provider by
	// redirect, but for a player an ad's or a social profile's link brought, who arrives cold, often
	// in the social app's browser, where a provider's sign-in doesn't work (socialArrival.ts), a
	// button for each, under them, as that provider's rules draw it, sends the whole
	// page there, and says so while it goes. Why one couldn't, or why the sign-in that came back
	// failed, shows under them, with "Try again" where picking up its session may still work. Over
	// them, where the entry offers the way with friends, a switch with its words says whether their
	// start goes that way, which comes back with the page (friendsStart.ts), and starts as the tab's
	// last press chose. Where the page goes on to the account screen once the player is in, a line
	// over the buttons says so in its place, and their sign-in comes back to it. After the player
	// deleted their account, a line under the
	// heading says it's done. The language's small switch sits at its top's end; a language whose
	// texts couldn't come says so under the heading, with "Try again", or that a new version is
	// ready, with the platform's relaunch, where a newer build took them away. It opens with the
	// focus on the field, the nickname selected, but for that player, whose field waits for their
	// tap, since a nickname selected reads as one to type over, and keeps "Play" in view under it
	// while a phone's keyboard is open. "Play" glows three times once the entry has settled, to
	// invite the press, with no motion where less is asked for.
	//
	// On a computer, the same sheet is a title screen's card at the screen's left, the brand's logo
	// atop it, with the plaza alive at its right, and its language switch pinned at the screen's top
	// right, beside the gear: the same pieces, which CSS places.
	//
	// Over the plaza, the player's own character, with the nickname over it as the field has it: the
	// one their press makes the guest wearing (EntryCharacter.svelte), a chunk the entry never
	// carries, which shows once it comes. It waves at each nickname the dice writes.
	import type { Failure, Platform, Session } from '@partydita/core';
	import {
		NICKNAME_MAX_LENGTH,
		WEB_SIGN_IN_PROVIDERS,
		type Arrival,
		type OAuthStart,
		ROOM_CODE_LENGTH,
		type WebSignInProvider,
	} from '@partydita/protocol';
	import {
		Button,
		FailureNote,
		Field,
		LanguageFailure,
		LanguageSwitch,
		Row,
		Rows,
		Sheet,
		type I18n,
		type WithLaterTexts,
	} from '@partydita/ui';
	import { flushSync, tick, untrack } from 'svelte';
	import Consent from './Consent.svelte';
	import { enterAsGuest, type GuestEntry, type Refusal } from './guest';
	import { SIGN_IN_START } from './linkedAccounts';
	import Logo from './logo/Logo.svelte';
	import type { Step } from './maintenance';
	import { anotherNickname, suggestNickname } from './nicknames';
	import ProviderButton from './ProviderButton.svelte';
	import type { Rooms } from './rooms';
	import { createSignInPress } from './signInPress.svelte';
	import type { OpenPage } from './siteLinks';
	import { fromSocialLink } from './socialArrival';
	import type { Departure, WebSignInState } from './webSignIn';

	let {
		i18n,
		withLaterTexts,
		session,
		arrival,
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
		relaunch,
		chooseStart,
		friendsChosen = false,
		onPlay,
		rooms,
		threeD = false,
	}: {
		i18n: I18n;
		/** Loads the character over the plaza with the texts it needs. */
		withLaterTexts: WithLaterTexts;
		/** Keeps the guest's session once the server answers it. */
		session: Pick<Session, 'replaceWith'>;
		/** Where the player plays and the source of the link that brought them, which the guest's sends. */
		arrival: Arrival;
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
		/** The platform's way to leave this version for the newer one, where a language's texts are gone. */
		relaunch: Platform['relaunch'];
		/**
		 * Says which way the start goes as a press gets the player in, a provider's too: to their own
		 * room, with friends, or as "Play"'s. None, no way with friends.
		 */
		chooseStart?: ((withFriends: boolean) => void) | undefined;
		/**
		 * Whether the last press chose the way with friends, in this tab, and no start spent it yet,
		 * as a provider's sign-in that came back failed: the providers' switch starts on.
		 */
		friendsChosen?: boolean;
		/**
		 * "Play"'s press, Enter's in the field too, as it sends its request: where the start goes to a
		 * public room, the player sits at its table, the entry staying meanwhile, its "Play" pressed.
		 */
		onPlay?: (() => void) | undefined;
		/**
		 * The start that gets the player in, which the guest's request asks for the public room it
		 * looks for, where it looks for one, and is handed it, or which the code typed here sends to a
		 * friend's room.
		 */
		rooms?: Pick<Rooms, 'publicStart' | 'startIn' | 'invite'> | undefined;
		/**
		 * Whether the 3D plaza shows, as the character over it then draws in 3D: flat while it loads, so
		 * as not to slow it, and over the 2D one.
		 */
		threeD?: boolean;
	} = $props();

	const id = $props.id();
	// Brought by an ad's or a social profile's link: "Play" alone, and the field left alone.
	const social = $derived(fromSocialLink(arrival.from));
	// A key, so that switching the language swaps it for the same one in the other.
	let suggestion = $state(suggestNickname());
	// Once the player types, the field is theirs, until the dice writes another suggestion.
	let typed = $state<string>();
	const nickname = $derived(typed ?? i18n.t(suggestion));
	const atLimit = $derived(nickname.length >= NICKNAME_MAX_LENGTH);
	// What screen readers hear of the field as it changes: the dice's nickname, or the limit once
	// the player reaches it, which the field's hint shows.
	let said = $state('');
	// The press on its way, with friends or not, and the last one's way, which "Try again" takes.
	let pressed = $state<boolean>();
	let withFriends = false;
	const busy = $derived(pressed !== undefined);
	// The way with friends, where the entry wasn't opened from a room's link, which goes to its room.
	const friendsWay = $derived(chooseStart !== undefined && invited === undefined);
	// A friend's room's code, in the place of the ways in, once asked for: what's typed, and whether
	// it was no code as the player pressed "Join".
	let codeAsked = $state(false);
	const coding = $derived(codeAsked && friendsWay);
	let code = $state('');
	let badCode = $state(false);
	let codeField = $state<HTMLInputElement>();
	// The providers' way with friends, a switch over their buttons, which their press goes by: where
	// their sign-in doesn't come back to the account screen.
	const friendsSwitch = $derived(friendsWay && !toAccount);
	let accountWithFriends = $state(untrack(() => friendsChosen));
	let refused = $state<Refusal>();
	let failure = $state.raw<Exclude<GuestEntry, { kind: 'in' | 'maintenance' | 'refused' }>>();
	let field = $state<HTMLInputElement>();
	// The key of the character over the plaza, which the new guest is made wearing, once it shows,
	// and how many nicknames the dice wrote, at each of which it waves.
	let character: string | undefined;
	let rolls = $state(0);

	// The providers' buttons, which wait while the guest's entry is on its way. A press that goes
	// says the way the start goes once the provider sends the page back.
	const signIn = createSignInPress({
		signInWith: () => signInWith,
		busy: () => busy,
		onPress: () => chooseStart?.(friendsSwitch && accountWithFriends),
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

	const enter = async (friends = withFriends): Promise<void> => {
		if (busy || signIn.leaving) return;
		withFriends = friends;
		pressed = friends;
		refused = undefined;
		failure = undefined;
		chooseStart?.(friends);
		if (!friends) onPlay?.();
		const entered = await enterAsGuest(session, nickname, arrival, { character, rooms });
		// In, the entry goes, or stays pressed while Play waits for the public room's table.
		if (entered.kind === 'in') return;
		pressed = undefined;
		if (entered.kind === 'maintenance') onMaintenance(() => enter(friends));
		else if (entered.kind === 'refused') {
			refused = entered.text;
			field?.focus();
			field?.select();
		} else {
			failure = entered;
			if (entered.kind === 'outdated') onOutdated();
		}
	};

	// The main button, and Enter in a field: "Play", or with a code asked for, "Join". Off to a room,
	// the entry says so, as for its link, and the code's field goes.
	const go = (): void => {
		if (coding && !rooms?.invite(code)) {
			badCode = true;
			codeField?.focus();
		} else void enter(false);
	};

	// The code's field, asked for or put away: focused within the press, so that a phone's keyboard
	// opens with it.
	const askCode = (): void => {
		if (busy) return;
		flushSync(() => {
			codeAsked = !codeAsked;
			badCode = false;
		});
		codeField?.focus();
	};

	const retryPickUp = (): void => {
		if (busy || signIn.leaving) return;
		void pickUpAgain?.();
	};

	// The dice: another suggestion, over whatever the field held.
	const roll = () => {
		suggestion = anotherNickname(suggestion);
		typed = undefined;
		rolls += 1;
		refused = undefined;
		said = i18n.t(suggestion);
	};

	// The field, focused with its nickname selected in the frame the entry first shows in, which
	// lays the page out anyway: focused as it mounts, it would hold the page's first task to lay it
	// all out there. Where a social link brought the player, it waits for their tap.
	const fieldShown = (input: HTMLInputElement) => {
		field = input;
		const frame = social
			? 0
			: requestAnimationFrame(() => {
					input.focus({ preventScroll: true });
					input.select();
				});
		return () => {
			cancelAnimationFrame(frame);
			field = undefined;
		};
	};

	// A phone's keyboard shrinks what shows of the screen, and the sheet stands on it. While the
	// player types, the main button, the first of the group, scrolls into what shows, under the
	// fields, once the sheet has its place.
	const keepPlayInView = (group: HTMLElement) => {
		const viewport = window.visualViewport;
		if (!viewport) return;
		const refit = () => {
			void tick().then(() => {
				if (!(document.activeElement instanceof HTMLInputElement)) return;
				group.querySelector('button')?.scrollIntoView({ block: 'nearest' });
			});
		};
		viewport.addEventListener('resize', refit);
		return () => viewport.removeEventListener('resize', refit);
	};

	const onKey = (event: KeyboardEvent) => {
		// Done with the nickname, or the code: Enter enters, as the main button does.
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		go();
	};
</script>

{#snippet language()}
	<div class="language">
		<LanguageSwitch {i18n} small />
	</div>
{/snippet}

{#snippet logo()}
	<div class={{ brand: true, invited: invited !== undefined }}>
		<Logo {i18n} title />
	</div>
{/snippet}

<div class="entry">
	<Sheet
		title={invited === undefined
			? i18n.t('entry.title')
			: i18n.t('entry.invited', { code: invited })}
		{top}
		busy={busy || i18n.coming !== undefined}
		titleCard
		lead={logo}
		end={language}
	>
		{#if deleted}
			<p class="deleted" role="status">{i18n.t('entry.deleted')}</p>
		{/if}
		<LanguageFailure {i18n} {relaunch} />
		<Field
			label={i18n.t('entry.nickname')}
			value={nickname}
			hint={atLimit
				? i18n.t('entry.nicknameLimit', { max: NICKNAME_MAX_LENGTH })
				: i18n.t('entry.changeAnytime')}
			error={refused ? i18n.t(refused) : undefined}
			action={{ icon: 'dice', label: i18n.t('entry.anotherNickname'), onclick: roll }}
			maxlength={NICKNAME_MAX_LENGTH}
			autocomplete="nickname"
			autocapitalize="words"
			spellcheck="false"
			enterkeyhint="go"
			oninput={(event) => {
				typed = event.currentTarget.value;
				refused = undefined;
				said =
					typed.length >= NICKNAME_MAX_LENGTH
						? i18n.t('entry.nicknameLimit', { max: NICKNAME_MAX_LENGTH })
						: '';
			}}
			onkeydown={onKey}
			{@attach fieldShown}
		/>
		{#if coding}
			<div class="code">
				<Field
					label={i18n.t('room.code')}
					bind:value={code}
					error={badCode ? i18n.t('room.badCode', { length: ROOM_CODE_LENGTH }) : undefined}
					maxlength={ROOM_CODE_LENGTH}
					autocomplete="off"
					autocapitalize="characters"
					spellcheck="false"
					enterkeyhint="go"
					oninput={() => (badCode = false)}
					onkeydown={onKey}
					{@attach (input: HTMLInputElement) => {
						codeField = input;
					}}
				/>
			</div>
		{/if}
		<div class="accept" {@attach keepPlayInView}>
			<Button
				wide
				icon={coding ? undefined : 'play'}
				busy={pressed === false}
				describedby="{id}-accepting"
				onclick={go}
			>
				{i18n.t(pressed === false ? 'entry.entering' : coding ? 'room.join' : 'entry.play')}
			</Button>
			{#if friendsWay}
				<div class="ways">
					{#if !coding}
						<Button
							variant="secondary"
							busy={pressed === true}
							describedby="{id}-accepting"
							onclick={() => void enter(true)}
						>
							{i18n.t(pressed === true ? 'entry.entering' : 'entry.createRoom')}
						</Button>
					{/if}
					<!-- The same button either way, so that it keeps the focus. -->
					<Button variant="secondary" onclick={askCode}>
						{i18n.t(coding ? 'entry.backToWays' : 'room.haveCode')}
					</Button>
				</div>
			{/if}
			<Consent
				{i18n}
				id="{id}-accepting"
				action={coding
					? i18n.t('room.join')
					: friendsWay
						? i18n.t('entry.playOrFriends', {
								play: i18n.t('entry.play'),
								friends: i18n.t('entry.createRoom'),
							})
						: i18n.t('entry.play')}
				{openPage}
				centered
			/>
			{#if failure?.kind === 'note'}
				<FailureNote {i18n} note={failure} onRetry={() => void enter()} />
			{:else if failure?.kind === 'outdated'}
				<p class="failed" role="alert">{i18n.t('entry.outdated')}</p>
			{/if}
		</div>
		{#if signInWith && !social && !coding}
			<div class="accounts">
				<p class="or">{i18n.t('entry.or')}</p>
				{#if toAccount}
					<p class="to-account">{i18n.t('entry.toAccount')}</p>
				{:else if friendsSwitch}
					<Rows>
						<Row
							icon="friends"
							title={i18n.t('entry.withFriends')}
							on={accountWithFriends}
							onchange={(on) => (accountWithFriends = on)}
						/>
					</Rows>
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
			</div>
		{/if}
		<!-- There before what it says, so that a screen reader reads each change. -->
		<p class="spoken" role="status">{said}</p>
	</Sheet>
	{#await withLaterTexts(() => import('./EntryCharacter.svelte'))() then { default: Character }}
		<Character {i18n} {nickname} {top} {threeD} waves={rolls} onLook={(key) => (character = key)} />
	{:catch}
		<!-- Without it, the entry is as it was. -->
	{/await}
</div>

<svelte:window onpageshow={signIn.pageShown} />

<style>
	p {
		margin: 0;
	}

	/* The brand's logo over the title: on a phone, only over the entry a room's link opens, where it
	   says which app the link opened; on a computer, always, atop the title card. */
	.brand {
		display: none;
	}

	.brand.invited,
	:global([data-layout='computer']) .brand {
		display: flex;
		flex: none;
	}

	/* On a computer, pinned at the screen's top right, beside the gear, in the middle of its row:
	   the row keeps the inset at the top from the screen's top and side, and the gear is a chip's
	   size, a gap from it. */
	:global([data-layout='computer']) .language {
		position: fixed;
		top: calc(env(safe-area-inset-top) + var(--ui-size-inset-top));
		right: calc(
			env(safe-area-inset-right) + var(--ui-size-inset-top) + var(--ui-size-float) +
				var(--ui-space-2)
		);
		display: flex;
		align-items: center;
		height: var(--ui-size-float);
	}

	/* Something that went well, in success's words. */
	.deleted {
		color: var(--ui-success);
		font: var(--ui-text-label);
	}

	/* "Play" and what it accepts, close together. */
	.accept {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	/* The ways to a friends' room, side by side, their words on one line; one under the other where
	   they don't fit. */
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.ways > :global(*) {
		flex: 1 0 auto;
	}

	/* A code's letters set apart and in capitals however they're typed, as the room shows its code. */
	.code :global(input) {
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	/* "Play", scrolled into view with some room under it, over a phone's keyboard. */
	.accept > :global(:first-child) {
		scroll-margin-bottom: var(--ui-space-3);
	}

	/* "Play" glows three times once the entry has settled, to invite the press, and stops once it's
	   pressed: 4.5 s of motion, under the 5 s past which something would have to stop it, and none
	   with less motion. The halo is a layer of its own whose opacity alone moves, which the browser
	   keeps animating off the page's main thread while the plaza loading behind keeps that thread
	   busy, where an animated shadow is painted again on it every frame. A ring of the button's
	   yellow, so that it reads against the button's own color, and a wider glow past it. */
	@media (prefers-reduced-motion: no-preference) {
		.accept > :global(:first-child) {
			position: relative;
		}

		.accept > :global(:first-child:not([aria-busy]))::after {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			box-shadow:
				0 0 0 var(--ui-space-1) rgb(var(--ui-primary-rgb) / 90%),
				0 0 var(--ui-space-5) var(--ui-space-2) rgb(var(--ui-primary-rgb) / 60%);
			opacity: 0;
			pointer-events: none;
			animation: invite 1.5s ease-in-out 1s 3;
		}
	}

	@keyframes invite {
		50% {
			opacity: 1;
		}
	}

	.failed {
		color: var(--ui-danger-words);
		font: var(--ui-text-label);
		text-align: center;
	}

	.accounts {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	/* Words between two rules: the other way in. */
	.or {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}

	.or::before,
	.or::after {
		content: '';
		flex: 1;
		min-width: var(--ui-space-4);
		border-top: 1px solid var(--ui-raised);
	}

	.to-account {
		font: var(--ui-text-body);
		text-align: center;
	}

	/* Side by side where both fit their words, and one under the other, each as wide as the sheet,
	   where they don't. */
	.providers {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.providers > :global(*) {
		flex: 1 1 auto;
	}

	/* Heard, never seen. */
	.spoken {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
