// A press on a provider's sign-in button, as every screen that offers one takes it: one at a time,
// the provider the page leaves for until it's gone, maintenance's "Try again" pressing the same
// button again, and why the page couldn't leave, with its own "Try again".
import type { OAuthStart, WebSignInProvider } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { LINK_START, SIGN_IN_START } from './linkedAccounts';
import type { Step } from './maintenance';
import { createSignInPress, type SignInPressOptions } from './signInPress.svelte';
import type { Departure } from './webSignIn';

interface Asked {
	readonly provider: WebSignInProvider;
	readonly start: OAuthStart | undefined;
	readonly settle: (departure: Departure) => void;
}

/** A sign-in whose departures the test settles one by one, in the order they were asked for. */
function departures() {
	const asked: Asked[] = [];
	const signInWith = (provider: WebSignInProvider, start?: OAuthStart) =>
		new Promise<Departure>((settle) => asked.push({ provider, start, settle }));
	return { asked, signInWith };
}

/** The press, over a sign-in the test settles, with what it told the screen. */
function pressWith(options: Partial<SignInPressOptions> = {}) {
	const { asked, signInWith } = departures();
	const steps: Step[] = [];
	const onPress = vi.fn();
	const signIn = createSignInPress({
		signInWith: () => signInWith,
		onMaintenance: (step) => steps.push(step),
		onPress,
		...options,
	});
	return { signIn, asked, steps, onPress };
}

const LEAVING: Departure = { kind: 'leaving' };
const MAINTENANCE: Departure = { kind: 'maintenance' };
const REFUSED: Departure = { kind: 'refused', text: 'signIn.googleUnavailable' };
const NOTE: Departure = { kind: 'note', text: 'failure.offline', retry: true };

describe('a press on a provider sign-in button', () => {
	it('marks the provider it leaves for, and keeps the buttons waiting once the page is on its way', async () => {
		const { signIn, asked } = pressWith();
		const pressed = signIn.press('google', LINK_START);
		expect(signIn.leaving).toBe('google');
		expect(asked.map(({ provider, start }) => ({ provider, start }))).toEqual([
			{ provider: 'google', start: LINK_START },
		]);
		asked[0]!.settle(LEAVING);
		await pressed;
		expect(signIn.leaving).toBe('google');
		expect(signIn.notLeft).toBeUndefined();
	});

	it('does nothing on a second press while one is on its way, or once the page is leaving', async () => {
		const { signIn, asked, onPress } = pressWith();
		const pressed = signIn.press('google');
		await signIn.press('discord');
		await signIn.press('google');
		expect(asked).toHaveLength(1);
		expect(signIn.leaving).toBe('google');
		asked[0]!.settle(LEAVING);
		await pressed;
		await signIn.press('discord');
		expect(asked).toHaveLength(1);
		expect(signIn.leaving).toBe('google');
		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it('lets the buttons work again only when the browser shows the page again as it kept it', async () => {
		const { signIn, asked } = pressWith();
		const pressed = signIn.press('discord', SIGN_IN_START);
		asked[0]!.settle(LEAVING);
		await pressed;
		signIn.pageShown({ persisted: false });
		expect(signIn.leaving).toBe('discord');
		signIn.pageShown({ persisted: true });
		expect(signIn.leaving).toBeUndefined();
		void signIn.press('google', SIGN_IN_START);
		expect(asked.map(({ provider }) => provider)).toEqual(['discord', 'google']);
		expect(signIn.leaving).toBe('google');
	});

	it('sends maintenance to its screen, whose "Try again" presses the same button again', async () => {
		const { signIn, asked, steps } = pressWith();
		const pressed = signIn.press('discord', SIGN_IN_START);
		asked[0]!.settle(MAINTENANCE);
		await pressed;
		expect(signIn.leaving).toBeUndefined();
		expect(signIn.notLeft).toBeUndefined();
		expect(steps).toHaveLength(1);
		// The maintenance screen waits for the step: it settles once the press has.
		let done = false;
		const tried = Promise.resolve(steps[0]!()).then(() => (done = true));
		expect(asked[1]).toMatchObject({ provider: 'discord', start: SIGN_IN_START });
		expect(signIn.leaving).toBe('discord');
		await Promise.resolve();
		expect(done).toBe(false);
		asked[1]!.settle(LEAVING);
		await tried;
		expect(done).toBe(true);
		expect(signIn.leaving).toBe('discord');
	});

	it.each([
		['refuses it', REFUSED],
		['fails as any call can', NOTE],
	])(
		'says why the page did not leave when the server %s, with a "Try again" that presses again',
		async (_, departure) => {
			const { signIn, asked, steps } = pressWith();
			const pressed = signIn.press('google', LINK_START);
			asked[0]!.settle(departure);
			await pressed;
			expect(signIn.leaving).toBeUndefined();
			expect(steps).toHaveLength(0);
			expect(signIn.notLeft).toMatchObject({ provider: 'google', departure });
			signIn.notLeft!.retry();
			expect(asked[1]).toMatchObject({ provider: 'google', start: LINK_START });
			expect(signIn.leaving).toBe('google');
			// Another press goes: what the last one said goes with it.
			expect(signIn.notLeft).toBeUndefined();
		},
	);

	it('says only what the last press came to', async () => {
		const { signIn, asked } = pressWith();
		const first = signIn.press('google');
		asked[0]!.settle(REFUSED);
		await first;
		const second = signIn.press('discord');
		asked[1]!.settle(NOTE);
		await second;
		expect(signIn.notLeft).toMatchObject({ provider: 'discord', departure: NOTE });
	});

	it('waits out whatever else the screen is busy with', async () => {
		let busy = true;
		const { signIn, asked, onPress } = pressWith({ busy: () => busy });
		await signIn.press('google');
		expect(asked).toHaveLength(0);
		expect(signIn.leaving).toBeUndefined();
		expect(onPress).not.toHaveBeenCalled();
		busy = false;
		void signIn.press('google');
		expect(asked).toHaveLength(1);
		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it('does nothing where the platform cannot send the page to a provider', async () => {
		const { signIn, onPress } = pressWith({ signInWith: () => undefined });
		await signIn.press('discord');
		expect(signIn.leaving).toBeUndefined();
		expect(signIn.notLeft).toBeUndefined();
		expect(onPress).not.toHaveBeenCalled();
	});

	it('reads the sign-in at each press', async () => {
		let signInWith: SignInPressOptions['signInWith'] = () => undefined;
		const { asked, signInWith: available } = departures();
		const signIn = createSignInPress({
			signInWith: () => signInWith(),
			onMaintenance: () => {},
		});
		await signIn.press('google');
		expect(signIn.leaving).toBeUndefined();
		signInWith = () => available;
		void signIn.press('google');
		expect(asked).toHaveLength(1);
	});

	it('forgets what the last press said once the screen goes on to something else', async () => {
		const { signIn, asked } = pressWith();
		const pressed = signIn.press('google');
		asked[0]!.settle(REFUSED);
		await pressed;
		signIn.forget();
		expect(signIn.notLeft).toBeUndefined();
		expect(signIn.leaving).toBeUndefined();
	});
});
