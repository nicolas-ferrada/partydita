<script lang="ts">
	// "Your profile", in the frame the screen opens in: what the server says of the player's own
	// profile as it opens, loaded again each time the account screen over it closes, since the
	// nickname or the avatar may have changed there, keeping what shows meanwhile. While it loads it
	// says so, and a failure says why, with "Try again", or shows as the maintenance screen. A
	// session_revoked forgets the session, and the screen closes. Each opening asks for its own, and
	// once it closes, nothing it asked for shows (`profileLoad.ts`). It's the player's own: nothing of
	// it is logged or reported. A chunk of its own, which the entry never carries. As it opens, its
	// frame's one shape stands for it until the profile, or why it didn't come, is there: it draws
	// nothing meanwhile, and says whether that's still on its way. Its achievements and the Shop
	// show in its place as steps of that frame, which says each one's title and goes back with Back.
	import type { Session } from '@partydita/core';
	import type {
		Character,
		OAuthStart,
		PlazaGesture,
		PublicUser,
		WebSignInProvider,
	} from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { onDestroy, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { CommunityLinks } from '../communityLinks';
	import type { GameRegistry } from '../gameHost/registry';
	import type { GestureShop } from '../gestureShop';
	import type { Step } from '../maintenance';
	import type { Departure } from '../webSignIn';
	import { loadMyProfile } from './myProfile';
	import { createProfileLoad } from './profileLoad';
	import ProfileView, { type ProfileStep } from './ProfileView.svelte';

	let {
		i18n,
		session,
		player,
		games,
		threeD,
		signInWith,
		editing,
		onEdit,
		onMaintenance,
		onLoading,
		live,
		links,
		claimBack,
		onStep,
		onTry,
		onPlay,
		shop,
		onComing,
		covered = false,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which the profile is asked for with, and the character saved. */
		session: Pick<Session, 'send' | 'replaceWith'>;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** The games this app has, which name the profile's. */
		games: GameRegistry;
		/** Whether the character's preview may draw in 3D: not with the plaza off or fallen back to 2D. */
		threeD: boolean;
		/** Sends the page to a provider and back, where the platform can: none, no sign-in to offer. */
		signInWith:
			((provider: WebSignInProvider, start?: OAuthStart) => Promise<Departure>) | undefined;
		/** Whether the account screen is open over it. */
		editing: boolean;
		/** Opens the account screen over it. */
		onEdit: () => void;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** Whether the profile is on its way, which the frame it's in says to screen readers. */
		onLoading: (loading: boolean) => void;
		/** Whether the player is live in the room they're in, where their stream may show this. */
		live: boolean;
		/** The ways to the community, the invite among them. */
		links: Pick<CommunityLinks, 'invite' | 'open'>;
		/** Lets a step in the profile's place take Back (Escape, B), until the function it returns. */
		claimBack: (onBack: () => void) => () => void;
		/** The step in the profile's place, as it changes: none once it's back. */
		onStep: (step: ProfileStep | undefined) => void;
		/**
		 * The character the Shop shows the player in, picked or as saved, on each change, and null as
		 * it goes.
		 */
		onTry: (character: Character | null) => void;
		/** A gesture picked in the Shop, or picked again: its holder plays it on the player. */
		onPlay: (gesture: PlazaGesture) => void;
		/** The account's shop, which the Shop loads, reads and buys with, as the gestures' sheet does. */
		shop: Pick<GestureShop, 'subscribe' | 'replace' | 'buy'>;
		/** Whether what it shows is still on its way, the profile or why it didn't come, as that changes. */
		onComing?: ((coming: boolean) => void) | undefined;
		/**
		 * Whether its frame's shape stands for what it shows, from the press that opened it: it draws
		 * nothing meanwhile, and what it shows fades in as that shape goes.
		 */
		covered?: boolean;
	} = $props();

	// This opening's own asks, and what they showed, replaced whole by each answer.
	const opening = createProfileLoad({
		load: () => loadMyProfile(session),
		now: () => Date.now(),
		onLoading: (loading) => onLoading(loading),
		onMaintenance: (step) => onMaintenance(step),
	});
	const shown = fromStore(opening);
	onDestroy(() => opening.stop());
	$effect(() =>
		onComing?.(shown.current.profile === undefined && shown.current.failure === undefined),
	);

	// As it opens, and again as the account screen over it closes.
	let opened = false;
	let edited = false;
	$effect(() => {
		const over = editing;
		untrack(() => {
			if (!over && (!opened || edited)) void opening.load();
			opened = true;
			edited = over;
		});
	});
</script>

<!-- Nothing, not even a box, while its frame's shape stands for what it shows: as that shape goes,
     what it shows is put in the page, where it fades in once. -->
{#if !covered}
	<ProfileView
		{i18n}
		{session}
		{games}
		{player}
		{threeD}
		profile={shown.current.profile}
		now={shown.current.at}
		failure={shown.current.failure}
		onRetry={() => void opening.load()}
		{onEdit}
		{signInWith}
		{onMaintenance}
		{live}
		{links}
		{claimBack}
		{onStep}
		{onTry}
		{onPlay}
		{shop}
	/>
{/if}
