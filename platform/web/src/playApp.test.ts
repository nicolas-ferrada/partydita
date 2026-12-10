import { preferenceStorage, UNAVAILABLE, type KeyValueStore } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { isPlayAppReferrer, PLAY_APP_PACKAGES, webRoomPlatform } from './playApp';

/** A tab's session storage, in memory. */
function sessionStore(): KeyValueStore {
	const values = new Map<string, string>();
	return {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => void values.set(key, value),
	};
}

describe("the Play app's launch", () => {
	it("is told by the referrer Chrome gives with the store's app and the test build's", () => {
		for (const app of PLAY_APP_PACKAGES) {
			expect(isPlayAppReferrer(`android-app://${app}/`)).toBe(true);
			expect(isPlayAppReferrer(`android-app://${app}`)).toBe(true);
		}
	});

	it('is not a launch from another Android app, nor from a page', () => {
		for (const referrer of [
			'android-app://com.whatsapp/',
			'android-app://com.partydita.app.evil/',
			'android-app://com.partydita/',
			'https://partydita.com/',
			'https://www.google.com/',
			'',
		])
			expect(isPlayAppReferrer(referrer)).toBe(false);
	});
});

describe('where the web page runs, as a room is told', () => {
	it('is the Play app where it opened the page, and stays so for the rest of the tab', () => {
		const session = preferenceStorage(sessionStore);
		expect(webRoomPlatform('android-app://com.partydita.app/', session)).toBe('android');
		// The sign-in's way back and a reload come with another referrer, or none.
		expect(webRoomPlatform('https://discord.com/', session)).toBe('android');
		expect(webRoomPlatform('', session)).toBe('android');
	});

	it("is the Play app for the test build's app too", () => {
		const session = preferenceStorage(sessionStore);
		expect(webRoomPlatform('android-app://com.partydita.app.dev/', session)).toBe('android');
	});

	it('is the browser from another app, a page or no referrer, and leaves no mark', () => {
		const session = preferenceStorage(sessionStore);
		for (const referrer of [
			'android-app://com.whatsapp/',
			'https://www.google.com/',
			'',
			undefined,
		])
			expect(webRoomPlatform(referrer, session)).toBe('web');
		expect(webRoomPlatform('', session)).toBe('web');
	});

	it('is the Play app on its launch where the tab keeps nothing, and the browser after it', () => {
		expect(webRoomPlatform('android-app://com.partydita.app/', UNAVAILABLE)).toBe('android');
		expect(webRoomPlatform('', UNAVAILABLE)).toBe('web');
	});

	it("is the Play app on its launch where the tab's storage refuses the mark", () => {
		const full = preferenceStorage(() => ({
			getItem: () => null,
			setItem: () => {
				throw new Error('QuotaExceededError');
			},
		}));
		expect(webRoomPlatform('android-app://com.partydita.app/', full)).toBe('android');
	});
});
