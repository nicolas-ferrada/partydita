// The plaza's ball in the room the player is in. The room passes every kick on to all its members,
// the kicker too, in the order it took them, and each starts the ball again from where it was
// kicked, rolled the same way on every screen (the plaza's `rollBall`). The player's own go out in
// the room's shape and roll at once from it; one the room passes back while it's still rolling it
// rolls on, rather than start over. A plaza drawn later, and the player coming into the room, roll
// the room's last kick from when the room took it, on the server's clock, or put the ball at its
// spot. A kick the room refuses, as one too many too fast, is dropped quietly: how many it takes is
// the room's to say, never a number copied here. Out of a room, or in its audience, the ball is the
// player's alone.
import type { RoomConnection } from '@partydita/core';
import type { BallKick, Plaza } from '@partydita/plaza';
import { buildMoment, type Kick, type ServerMessage } from '@partydita/protocol';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

/** What the ball asks of a plaza. */
export type BallPlaza = Pick<Plaza, 'rollBall' | 'onKick'>;

export interface PlazaBall {
	/**
	 * Rolls the ball in `plaza` as the room has it, and sends the player's kicks in it to the room,
	 * until the returned function lets it go. One plaza at a time: a new one replaces the one before.
	 */
	attach(plaza: BallPlaza): () => void;
}

export interface PlazaBallOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
}

/** A kick as the plaza rolls it. */
const toPlaza = ({ ball, dir, power }: Kick): BallKick => ({
	at: { x: ball[0], z: ball[1] },
	heading: dir,
	power,
});

const sameKick = (a: Kick, b: Kick): boolean =>
	a.ball[0] === b.ball[0] && a.ball[1] === b.ball[1] && a.dir === b.dir && a.power === b.power;

export function createPlazaBall({ rooms }: PlazaBallOptions): PlazaBall {
	let connection: RoomConnection | undefined;
	let unfollow: (() => void) | undefined;
	// The player's own id in the room, while they're one of its members.
	let you: string | undefined;
	let drawing: BallPlaza | null = null;
	// The player's kicks that went out to the room and haven't come back, in the order they went.
	let pending: Kick[] = [];
	// Whether the ball rolls one of those, started as the player made it.
	let rollingOwn = false;

	const roll = (kick: Kick | null, since: number, own: boolean): void => {
		rollingOwn = own;
		drawing?.rollBall(kick && toPlaza(kick), since);
	};

	/** Rolls the room's last kick from when the room took it, or rests the ball at its spot. */
	const asTheRoomHasIt = (): void => {
		const toys = connection?.toys;
		// None until a member's `welcome` brings them: the ball stays as it is.
		if (!toys) return;
		const { kick } = toys;
		const now = connection?.clock.now() ?? null;
		const since = kick && now !== null ? Math.max(0, now - kick.at) / 1000 : 0;
		roll(kick ?? null, since, false);
	};

	const hear = (message: ServerMessage): void => {
		if (message.t === 'welcome') {
			pending = [];
			asTheRoomHasIt();
			return;
		}
		if (message.t !== 'plaza' || message.kind !== 'kick') return;
		const kick: Kick = { ball: message.ball, dir: message.dir, power: message.power };
		const first = pending[0];
		if (message.id === you && first !== undefined && sameKick(first, kick)) {
			pending.shift();
			// Rolling since the player made it, or one of theirs made after it.
			if (rollingOwn) return;
		}
		roll(kick, 0, false);
	};

	const follow = (next: RoomConnection | undefined): void => {
		if (next === connection) return;
		unfollow?.();
		unfollow = undefined;
		connection = next;
		you = undefined;
		pending = [];
		if (!next) return;
		const stopState = next.subscribe((now) => {
			you = now.phase === 'in' && isMember(now.room) ? now.room.you : undefined;
		});
		const stopMessages = next.onMessage(hear);
		unfollow = () => {
			stopState();
			stopMessages();
		};
	};

	rooms.subscribe((rooms) => follow(rooms.kind === 'room' ? rooms.connection : undefined));

	/** A kick of the player's: in the room's shape, out to the room, and rolled at once. */
	const kicked = ({ at, heading, power }: BallKick): void => {
		const built = buildMoment({ kind: 'kick', ball: [at.x, at.z], dir: heading, power });
		if (built?.kind !== 'kick') return;
		const kick: Kick = { ball: built.ball, dir: built.dir, power: built.power };
		const drop = (): void => {
			pending = pending.filter((each) => each !== kick);
		};
		if (you !== undefined && connection?.moment(built, drop)) pending.push(kick);
		roll(kick, 0, true);
	};

	return {
		attach(plaza) {
			drawing = plaza;
			const stopKicks = plaza.onKick(kicked);
			asTheRoomHasIt();
			return () => {
				stopKicks();
				if (drawing === plaza) drawing = null;
			};
		},
	};
}
