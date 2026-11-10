// One opening of "Your profile" asking for the player's profile: as it opens, once more when asked
// while a request is on its way, as the account screen over it closing does, and on "Try again";
// what it shows; and whether a request is on its way, told to the frame it opens in, which outlives
// it. An opening closed before its answer leaves the next one to ask and show its own, and its late
// answer changes nothing; nor does the maintenance screen's "Try again" for it.
import type { MyProfile } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { ProfileLoaded } from './myProfile';
import { createProfileLoad } from './profileLoad';

const PROFILE = { played: 3 } as unknown as MyProfile;
const NEWER = { played: 4 } as unknown as MyProfile;
const LOADED = (profile: MyProfile): ProfileLoaded => ({ kind: 'loaded', profile });
const OFFLINE: ProfileLoaded = { kind: 'note', text: 'failure.offline', retry: true };

/** A server whose answers the test gives when it says, to each request in the order it was asked. */
function server() {
	const answers: ((loaded: ProfileLoaded) => void)[] = [];
	return {
		get asked() {
			return answers.length;
		},
		load: () => new Promise<ProfileLoaded>((resolve) => answers.push(resolve)),
		async answer(request: number, loaded: ProfileLoaded) {
			answers[request]?.(loaded);
			// The opening takes the answer in after the request's own continuation.
			await new Promise((resolve) => setTimeout(resolve, 0));
		},
	};
}

/** The frame "Your profile" opens in, which every opening tells whether it loads, and outlives them. */
function frame() {
	let loading = false;
	return {
		get loading() {
			return loading;
		},
		onLoading: (now: boolean) => {
			loading = now;
		},
	};
}

function opening(
	api: ReturnType<typeof server>,
	shown: ReturnType<typeof frame>,
	steps: (() => unknown)[] = [],
) {
	return createProfileLoad({
		load: api.load,
		now: () => 1_000,
		onLoading: shown.onLoading,
		onMaintenance: (step) => steps.push(step),
	});
}

describe('an opening of "Your profile"', () => {
	it('asks as it opens, says it loads meanwhile, and shows the answer', async () => {
		const api = server();
		const shown = frame();
		const profile = opening(api, shown);
		void profile.load();
		expect(api.asked).toBe(1);
		expect(shown.loading).toBe(true);
		expect(profile.state).toEqual({ profile: undefined, at: 0, failure: undefined });
		await api.answer(0, LOADED(PROFILE));
		expect(profile.state).toEqual({ profile: PROFILE, at: 1_000, failure: undefined });
		expect(shown.loading).toBe(false);
	});

	it('closed before its answer, leaves the next one to ask and show its own, and its late answer changes nothing', async () => {
		const api = server();
		const shown = frame();
		const first = opening(api, shown);
		void first.load();
		first.stop();
		const second = opening(api, shown);
		void second.load();
		expect(api.asked).toBe(2);
		expect(shown.loading).toBe(true);
		// The first one's answer comes while the second one's is on its way.
		await api.answer(0, LOADED(PROFILE));
		expect(shown.loading).toBe(true);
		expect(first.state.profile).toBeUndefined();
		await api.answer(1, LOADED(NEWER));
		expect(second.state.profile).toBe(NEWER);
		expect(shown.loading).toBe(false);
	});

	it('closed while it loads, leaves the frame not loading', () => {
		const api = server();
		const shown = frame();
		const profile = opening(api, shown);
		void profile.load();
		profile.stop();
		expect(shown.loading).toBe(false);
	});

	it('asked again while a request is on its way, asks once more once it answers, and shows that', async () => {
		const api = server();
		const shown = frame();
		const profile = opening(api, shown);
		void profile.load();
		void profile.load();
		void profile.load();
		expect(api.asked).toBe(1);
		await api.answer(0, LOADED(PROFILE));
		expect(api.asked).toBe(2);
		expect(profile.state.profile).toBe(PROFILE);
		expect(shown.loading).toBe(true);
		await api.answer(1, LOADED(NEWER));
		expect(api.asked).toBe(2);
		expect(profile.state.profile).toBe(NEWER);
		expect(shown.loading).toBe(false);
	});

	it('keeps what shows while it asks again, and says why an answer didn’t come until the next one', async () => {
		const api = server();
		const shown = frame();
		const profile = opening(api, shown);
		void profile.load();
		await api.answer(0, LOADED(PROFILE));
		void profile.load();
		expect(profile.state.profile).toBe(PROFILE);
		await api.answer(1, OFFLINE);
		expect(profile.state).toEqual({ profile: PROFILE, at: 1_000, failure: OFFLINE });
		void profile.load();
		expect(profile.state.failure).toBeUndefined();
		await api.answer(2, LOADED(NEWER));
		expect(profile.state).toEqual({ profile: NEWER, at: 1_000, failure: undefined });
	});

	it('hands the maintenance screen a step that asks again, which asks nothing once it closed', async () => {
		const api = server();
		const shown = frame();
		const steps: (() => unknown)[] = [];
		const profile = opening(api, shown, steps);
		void profile.load();
		await api.answer(0, { kind: 'maintenance' });
		expect(steps).toHaveLength(1);
		expect(shown.loading).toBe(false);
		void steps[0]?.();
		expect(api.asked).toBe(2);
		await api.answer(1, { kind: 'maintenance' });
		profile.stop();
		void steps[1]?.();
		expect(api.asked).toBe(2);
		expect(shown.loading).toBe(false);
	});

	it('shows nothing more once the account no longer exists, and stops loading', async () => {
		const api = server();
		const shown = frame();
		const profile = opening(api, shown);
		void profile.load();
		await api.answer(0, { kind: 'signedOut' });
		expect(profile.state).toEqual({ profile: undefined, at: 0, failure: undefined });
		expect(shown.loading).toBe(false);
	});
});
