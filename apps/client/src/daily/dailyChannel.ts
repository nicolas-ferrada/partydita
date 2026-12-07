// The offer under a finished Daily Trivia's result, inside an Activity that runs in a server's
// channel, to have the Daily Trivia arrive in that channel every day, as a store: whether it's
// offered, whether a press's link is on its way, and why the last press failed. The server says
// whether to offer it, asked once a page as a result first shows: only where it answers with the
// link, so never in a DM or a group (`not_in_server`), nor where it can't say, which says nothing
// to a player who asked for nothing. Nothing asks outside an Activity, where the app can't open a
// page outside itself, or once the player closed it, which the device remembers. Its button asks
// the server for a fresh link, which works only for a short while, and opens it outside the app, on
// Discord's page, where whoever manages the server adds the app. The app learns nothing back, so it
// stays offered.
import { describeFailure, type MessageKey, type Platform, type Session } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { DAILY_INSTALL_ERROR_CODES, installDaily, type DailyLocale } from '@partydita/protocol';
import { createStore } from '../gameHost/store';
import type { Step } from '../maintenance';
import type { ActivityInstance } from './activityInstance';

export type ChannelOffer =
	/** Not offered: not asked yet, outside an Activity, in a DM or a group, or closed. */
	| { readonly kind: 'none' }
	/** Offered: whether a press's link is on its way, and why the last press failed, if it did. */
	| { readonly kind: 'offered'; readonly opening: boolean; readonly failure: MessageKey | null };

export interface DailyChannel extends Readable<ChannelOffer> {
	/** A finished play's result shows: asks the server whether to offer it, once a page. */
	ask(): void;
	/** Its button: asks for a fresh link and opens it outside the app, one press at a time. */
	open(): void;
	/** Its close: hides it for good, remembered on the device. */
	close(): void;
}

export interface DailyChannelOptions {
	/** The Activity's instance the app runs in, or none outside one. */
	readonly instance: ActivityInstance;
	/** Opens a page outside the app, as Discord's. */
	readonly links: Platform['externalLinks'];
	/** Where the device remembers that the player closed it. */
	readonly storage: Platform['storage'];
	readonly session: Pick<Session, 'send'>;
	/**
	 * The Daily Trivia's language for the one on screen (`dailyLocale`), which the channel's daily
	 * message will use.
	 */
	readonly lang: () => DailyLocale;
	/** A press met the server's maintenance: its screen's "Try again" presses again. */
	readonly onMaintenance: (step: Step) => void;
}

/** The preference that keeps it closed for good. */
export const CHANNEL_CLOSED_KEY = 'daily.channelClosed';
const CLOSED = 'closed';

const NONE: ChannelOffer = { kind: 'none' };
const OFFERED: ChannelOffer = { kind: 'offered', opening: false, failure: null };
const OPENING: ChannelOffer = { kind: 'offered', opening: true, failure: null };

/**
 * The offer, as `storage` remembers it. Where the device can't keep it, a close holds for as long as
 * the page.
 */
export function createDailyChannel({
	instance,
	links,
	storage,
	session,
	lang,
	onMaintenance,
}: DailyChannelOptions): DailyChannel {
	const store = createStore<ChannelOffer>(NONE);
	let closed = storage.available && storage.get(CHANNEL_CLOSED_KEY) === CLOSED;
	let asked = false;

	const show = (offer: ChannelOffer): void => {
		if (!closed) store.set(offer);
	};

	/** The link for the Activity's channel, or none outside one. Rejects as its call does. */
	const link = async (): Promise<string | undefined> => {
		const id = await instance();
		if (id === undefined) return undefined;
		const { url } = await session.send(installDaily(id, lang()));
		return url;
	};

	const check = async (): Promise<void> => {
		try {
			if ((await link()) !== undefined) show(OFFERED);
		} catch {
			// Nothing to offer, and nothing to say: the player asked for nothing.
		}
	};

	const press = async (): Promise<void> => {
		show(OPENING);
		let url: string | undefined;
		try {
			url = await link();
		} catch (error) {
			const failure = describeFailure(error, DAILY_INSTALL_ERROR_CODES);
			if (failure.kind === 'maintenance') {
				show(OFFERED);
				onMaintenance(press);
			} else if (failure.kind === 'note') {
				show({ kind: 'offered', opening: false, failure: failure.text });
			}
			// Discord couldn't be asked this time: another press may get it.
			else if (failure.code === 'instance_check_failed') {
				show({ kind: 'offered', opening: false, failure: 'failure.unexpected' });
			}
			// A DM or a group, or nothing this Activity can ever do: not offered for the page.
			else show(NONE);
			return;
		}
		if (closed) return;
		if (url === undefined || !links.available) {
			show(NONE);
			return;
		}
		links.open(url);
		show(OFFERED);
	};

	return {
		subscribe: store.subscribe,
		get state() {
			return store.state;
		},
		ask() {
			if (asked || closed || !links.available) return;
			asked = true;
			void check();
		},
		open() {
			const current = store.state;
			if (current.kind !== 'offered' || current.opening) return;
			void press();
		},
		close() {
			closed = true;
			if (storage.available) storage.set(CHANNEL_CLOSED_KEY, CLOSED);
			store.set(NONE);
		},
	};
}
