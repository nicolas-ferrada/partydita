// A press on a provider's sign-in button, as the entry, the account screen's linked accounts and a
// guest's "Your profile" all take it: one at a time, and none while the screen is busy with
// something else. The provider the page leaves for is marked, and every button waits until the page
// is gone, or until the browser shows it again as it kept it. Maintenance goes to its screen, whose
// "Try again" presses the same button again, and why the page couldn't leave stays for the screen
// to say, with a "Try again" that does the same. Each screen keeps only how it shows it.
import type { OAuthStart, WebSignInProvider } from '@partydita/protocol';
import type { Step } from './maintenance';
import type { Departure, WebSignIn } from './webSignIn';

/** Why a press couldn't send the page to its provider, and how to press it again. */
export interface NotLeft {
	readonly provider: WebSignInProvider;
	readonly departure: Exclude<Departure, { kind: 'leaving' | 'maintenance' }>;
	/** The failure's "Try again": presses the same button again. */
	readonly retry: () => void;
}

export interface SignInPress {
	/** The provider the page is leaving for, until it's gone: its button says so, and all wait. */
	readonly leaving: WebSignInProvider | undefined;
	/** Why the last press couldn't leave, until another press goes or the screen forgets it. */
	readonly notLeft: NotLeft | undefined;
	/**
	 * A press on `provider`'s button: starts its sign-in, with what `start` asks for besides, and
	 * sends the page there. Nothing while a press is on its way, the page is leaving or the screen
	 * is busy, nor where the platform can't. Never rejects.
	 */
	press(provider: WebSignInProvider, start?: OAuthStart): Promise<void>;
	/**
	 * The window's `pageshow`. The browser may keep the page as it was and show it again as the
	 * player comes back from the provider without signing in: its buttons work again.
	 */
	pageShown(event: Pick<PageTransitionEvent, 'persisted'>): void;
	/** The screen goes on to something else: nothing more is said of the last press. */
	forget(): void;
}

export interface SignInPressOptions {
	/** Starts a provider's sign-in and sends the page there, where the platform can: none, no press. */
	readonly signInWith: () => WebSignIn['signInWith'] | undefined;
	/** Whether the screen is busy with something else, which a press waits out. */
	readonly busy?: () => boolean;
	/** A press goes: the screen stops saying anything else it said. */
	readonly onPress?: () => void;
	/** A press met the server's maintenance: its screen shows, and its "Try again" runs `step`. */
	readonly onMaintenance: (step: Step) => void;
}

export function createSignInPress({
	signInWith,
	busy,
	onPress,
	onMaintenance,
}: SignInPressOptions): SignInPress {
	let leaving = $state<WebSignInProvider>();
	let notLeft = $state.raw<NotLeft>();

	const press = async (provider: WebSignInProvider, start?: OAuthStart): Promise<void> => {
		const go = signInWith();
		if (!go || leaving || busy?.()) return;
		leaving = provider;
		notLeft = undefined;
		onPress?.();
		const departure = await go(provider, start);
		// On its way: the buttons wait until the page is gone.
		if (departure.kind === 'leaving') return;
		leaving = undefined;
		// The maintenance screen's "Try again" waits for the press it repeats.
		const again = () => press(provider, start);
		if (departure.kind === 'maintenance') onMaintenance(again);
		else notLeft = { provider, departure, retry: () => void again() };
	};

	return {
		get leaving() {
			return leaving;
		},
		get notLeft() {
			return notLeft;
		},
		press,
		pageShown(event) {
			if (event.persisted) leaving = undefined;
		},
		forget() {
			notLeft = undefined;
		},
	};
}
