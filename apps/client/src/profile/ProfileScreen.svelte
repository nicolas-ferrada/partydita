<script lang="ts">
	// "Your profile", in the frame the screen opens in: what the server says of the player's own
	// profile as it opens, loaded again each time the account screen over it closes, since the
	// nickname or the avatar may have changed there, keeping what shows meanwhile. While it loads it
	// says so, and a failure says why, with "Try again", or shows as the maintenance screen. A
	// session_revoked forgets the session, and the screen closes. It's the player's own: nothing of
	// it is logged or reported. A chunk of its own, which the entry never carries.
	import type { Failure, Session } from '@partydita/core';
	import type { MyProfile, OAuthStart, PublicUser, WebSignInProvider } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import type { GameRegistry } from '../gameHost/registry';
	import type { Step } from '../maintenance';
	import type { Departure } from '../webSignIn';
	import { loadMyProfile } from './myProfile';
	import ProfileView from './ProfileView.svelte';

	let {
		i18n,
		session,
		player,
		games,
		signInWith,
		editing,
		onEdit,
		onMaintenance,
		loading = $bindable(false),
	}: {
		i18n: I18n;
		/** The signed-in player's session, which the profile is asked for with. */
		session: Pick<Session, 'send'>;
		/** The signed-in player, as their session has them now. */
		player: PublicUser;
		/** The games this app has, which name the profile's. */
		games: GameRegistry;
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
		loading?: boolean;
	} = $props();

	// What the server said, replaced whole by each answer, and when it came, which the recent games'
	// days are told from.
	let profile = $state.raw<MyProfile>();
	let now = $state(0);
	let failure = $state.raw<Extract<Failure, { kind: 'note' }>>();
	// Asked to load again while it loads, as the account screen closing just as it opened.
	let again = false;

	/** Loads the profile, keeping what shows meanwhile: the maintenance screen's "Try again" repeats it. */
	const load = async (): Promise<void> => {
		if (loading) {
			again = true;
			return;
		}
		loading = true;
		failure = undefined;
		const loaded = await loadMyProfile(session);
		loading = false;
		if (loaded.kind === 'loaded') {
			profile = loaded.profile;
			now = Date.now();
		} else if (loaded.kind === 'maintenance') onMaintenance(load);
		else if (loaded.kind === 'note') failure = loaded;
		// Signed out: the screen closes.
		if (again) {
			again = false;
			void load();
		}
	};

	// As it opens, and again as the account screen over it closes.
	let edited = false;
	$effect(() => {
		const over = editing;
		untrack(() => {
			if (!over && (profile === undefined || edited)) void load();
			edited = over;
		});
	});
</script>

<ProfileView
	{i18n}
	{games}
	{player}
	{profile}
	{now}
	{failure}
	onRetry={() => void load()}
	{onEdit}
	{signInWith}
	{onMaintenance}
/>
