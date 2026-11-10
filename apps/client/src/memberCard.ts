// A member's card, in their menu: asked for as the menu opens, where the member has one, along with
// the code that draws it, which the entry never carries. Until both have come, its place says it's
// loading. A failure says why there, with "Try again" where that can work, and maintenance shows its
// screen. A member with no profile has no card, and nothing says so. Nothing is asked again by
// itself, and nothing once the menu closed.
import { describeFailure, type Failure, type Session } from '@partydita/core';
import {
	getProfileCard,
	hasCard,
	PROFILE_CARD_ERROR_CODES,
	type ProfileCard,
} from '@partydita/protocol';
import type { Step } from './maintenance';

/** Where a member's card stands, as their menu shows it: a snapshot, replaced whole by the next. */
export type CardPlace<View> =
	/** No card, and nothing said: a bot, the audience's seat, or a player with no profile. */
	| { readonly kind: 'none' }
	/** On its way, with the code that draws it. */
	| { readonly kind: 'loading' }
	/** The card the server answered, and what draws it. */
	| { readonly kind: 'shown'; readonly card: ProfileCard; readonly view: View }
	/** Why it failed, and whether "Try again" can work. */
	| { readonly kind: 'failed'; readonly note: Extract<Failure, { kind: 'note' }> };

export interface MemberCard<View> {
	/** A store's subscribe: calls `run` with the place now and on every change. */
	subscribe(run: (place: CardPlace<View>) => void): () => void;
	readonly place: CardPlace<View>;
	/** "Try again", after a failure: asks for the card once more. */
	retry(): void;
	/** The menu closed: an answer still on its way changes nothing, and nothing is asked again. */
	stop(): void;
}

export interface MemberCardOptions<View> {
	/** The member's id. */
	readonly member: string;
	/** Sends the call, with the player's session. */
	readonly session: Pick<Session, 'send'>;
	/** Fetches the code that draws a card. */
	readonly loadView: () => Promise<View>;
	/** The call met the server's maintenance: its screen's "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

const NONE = { kind: 'none' } as const;
const LOADING = { kind: 'loading' } as const;
const UNEXPECTED = { kind: 'note', text: 'failure.unexpected', retry: true } as const;

export function createMemberCard<View>({
	member,
	session,
	loadView,
	onMaintenance,
}: MemberCardOptions<View>): MemberCard<View> {
	let place: CardPlace<View> = hasCard(member) ? LOADING : NONE;
	let asking = false;
	let stopped = false;
	const runs = new Set<(place: CardPlace<View>) => void>();

	const set = (next: CardPlace<View>): void => {
		place = next;
		for (const run of [...runs]) run(place);
	};

	const ask = async (): Promise<void> => {
		if (stopped || asking || !hasCard(member)) return;
		asking = true;
		if (place.kind !== 'loading') set(LOADING);
		// Side by side, so that the card's code comes while the server answers.
		const [card, view] = await Promise.allSettled([
			session.send(getProfileCard(member)),
			loadView(),
		]);
		asking = false;
		if (stopped) return;
		if (card.status === 'rejected') {
			const failure = describeFailure(card.reason, PROFILE_CARD_ERROR_CODES);
			// The only code of the card's own: the member has no profile.
			if (failure.kind === 'own') set(NONE);
			else if (failure.kind === 'maintenance') onMaintenance(ask);
			else set({ kind: 'failed', note: failure });
		} else if (view.status === 'rejected') {
			// The code didn't come, as when the connection dropped: "Try again" fetches it again.
			set({ kind: 'failed', note: UNEXPECTED });
		} else {
			set({ kind: 'shown', card: card.value, view: view.value });
		}
	};

	void ask();

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: CardPlace<View>): void => run(value);
			runs.add(entry);
			entry(place);
			return () => {
				runs.delete(entry);
			};
		},
		get place() {
			return place;
		},
		retry() {
			if (place.kind === 'failed') void ask();
		},
		stop() {
			stopped = true;
		},
	};
}
