// The room's members in the plaza: each one's avatar, in the character they chose or the one their
// id gives them, with their name over them, moved by the walks the room passes on. The room never
// plays a walk, so each is played here, along the plaza's own paths and from wherever the member is
// drawn: a new word bends the motion from there, so nothing snaps, and only a member drawn very far
// from their word appears there instead of walking.
import type { Character } from '@partydita/protocol';
import type { IconName } from '@partydita/ui/icons';
import { designFor, sameCharacter } from './avatars/character';
import { RATE, type AvatarView, type Crowd, type Seat } from './avatars/crowd';
import { blendAt, stepBlend, type Blend } from './blend';
import type { Design } from './avatars/design';
import { slide } from './avatars/slide';
import { pathLength, pointAlong } from './nav/along';
import type { NavGrid, Point } from './nav/grid';
import { standPlace } from './seatPlaces';
import type { Table } from './tables';
import { facingOfHeading, headingWay, type Place, type SeatRef, type Walk } from './walk';

/** A member of the room, as the plaza shows them. */
export interface PlazaMember {
	/** Their name, shown over them. */
	readonly name: string;
	/**
	 * The words of a mark on a chip before their name, as the client gives them, such as the mark of
	 * Partydita's team. Left out, none.
	 */
	readonly mark?: string;
	/**
	 * One of the chrome's icons before their name, and before their mark, as the client picks it,
	 * such as the room host's crown. Left out, none.
	 */
	readonly icon?: IconName;
	/**
	 * Whether they're away: they show dimmed and hold still where they were, and a walk that comes
	 * meanwhile is played once they're back.
	 */
	readonly away: boolean;
	/**
	 * The character they chose, or null until they choose, when their id gives them one. A new one
	 * shows where they are, as they move.
	 */
	readonly character: Character | null;
	/**
	 * Whether they give their seat up to the player who finds none free at its table, as a room's
	 * bots do, which every screen then moves on. Left out, they don't.
	 */
	readonly givesUpSeat?: boolean;
	/**
	 * Whether they stroll the plaza on their own, as a room's bots do: walking about or standing
	 * still, they keep off the tables' seats, around them as around whatever is in the way, but not
	 * on their way to sit. Left out, they don't. A change holds from their next walk.
	 */
	readonly strolls?: boolean;
	/**
	 * Whether the plaza's walkers stay as they are for them, as for a room's bots: none gives way to
	 * them, and none is skipped for wearing their look. Left out, one gives way to them. Read as
	 * they're added: an id is a bot's or a person's for good.
	 */
	readonly sparesWalkers?: boolean;
}

/** What the members need of the avatars beyond the crowd (see Avatars). */
export interface MemberAvatars {
	readonly crowd: Crowd;
	join(design: Design, x: number, z: number, spareWalkers?: boolean): number;
	leave(id: number): void;
	appear(id: number): void;
	dim(id: number, dimmed: boolean): void;
	redress(id: number, design: Design): void;
}

/** A member in the plaza, for whatever shows their name over them. */
export interface MemberView {
	/** Their id in the room. */
	readonly id: string;
	/** Their avatar's id in the crowd. */
	readonly avatar: number;
	readonly name: string;
	readonly mark: string | undefined;
	readonly icon: IconName | undefined;
	readonly away: boolean;
}

export interface Members {
	/**
	 * Adds member `id`, or updates the one there. A new member shows once placed: by the first walk
	 * that comes for them, or else at the entrance on the next step.
	 */
	set(id: string, member: PlazaMember): void;
	/**
	 * Moves member `id` as `walk` says, a walk that began `since` seconds ago, on the next step, or
	 * once they're back if they're away. Only the latest walk counts. A member who isn't there is
	 * left alone.
	 */
	move(id: string, walk: Walk, since?: number): void;
	/** Takes member `id` out of the plaza: their avatar shrinks away where it is. */
	remove(id: string): void;
	/** Calls `visit` with each member placed in the plaza. */
	each(visit: (member: MemberView) => void): void;
	/** The avatar of member `id` in the crowd, if they're in the plaza. */
	avatarOf(id: string): number | undefined;
	/** Whether the member drawn as `avatar` in the crowd gives their seat up to the player. */
	givesUpSeat(avatar: number): boolean;
	/**
	 * Puts the members in the room's order, `ids`, which says who steps aside for whom (Crowd.rank):
	 * one who isn't in it comes after those who are.
	 */
	order(ids: readonly string[]): void;
	/** Plays the walks that came, and moves the members on by `dt` seconds: before the crowd steps. */
	step(dt: number): void;
}

export interface MembersOptions {
	readonly avatars: MemberAvatars;
	readonly grid: NavGrid;
	readonly tables: readonly Table[];
	/** Where a member stands until the room says where they are: where everyone starts. */
	readonly entrance: Point;
	/**
	 * The time now, in seconds, from any fixed moment: a walk that comes while the plaza holds still
	 * has aged by the time it's played.
	 */
	readonly now: () => number;
}

/** Further than this from where their walk puts them, in metres, a member walks there quickly. */
export const FAR = 1.5;
/** Further than this, a member appears there instead: walking would take too long. */
export const VERY_FAR = 8;
/** How many times their usual pace a member walks at to catch up. */
export const HURRY = 2;
/**
 * Within this distance of where they're told to stand, in metres, a member who stands still eases
 * there rather than walk.
 */
const NEAR = 0.15;
/** How quickly a steered member closes the gap to where their walk puts them, per second. */
const CATCH_UP = 2;
/**
 * A steered member not heard from for this long, in seconds, stops where they got to: whoever is
 * steered keeps telling where they are, so a silence this long means their walks stopped coming.
 */
export const STEERED_SILENCE = 2.5;
/**
 * The fewest seconds between two steered walks that tell how fast the member goes: over a shorter
 * time, how the walks travelled the network says more than how the member walked.
 */
const PACE_SAMPLE = 0.5;

/** A walk to play on the next step, and when it came. */
interface Word {
	readonly walk: Walk;
	readonly since: number;
	readonly came: number;
}

/** A steered walk being played. */
interface Steering {
	/**
	 * Where the walk puts the member now: from where they were told, on along the way, easing into
	 * their pace as their own avatar does where they steer it.
	 */
	ghost: Point;
	/** The ghost's velocity along x and z, in metres per second. */
	readonly drift: readonly [Blend, Blend];
	/** The way they're steered, one metre long. */
	readonly way: Point;
	/** How fast they go, in metres per second. */
	readonly speed: number;
	/** How long since their last word, in seconds. */
	quiet: number;
}

/** A hurried walk somewhere, eased back to the usual pace once the member is no longer behind. */
interface CatchingUp {
	readonly to: Point;
	/** How far the member had left when told, in metres, and how long ago that was, in seconds. */
	readonly left: number;
	elapsed: number;
}

interface Record {
	readonly avatar: number;
	name: string;
	mark: string | undefined;
	icon: IconName | undefined;
	away: boolean;
	character: Character | null;
	givesUpSeat: boolean;
	strolls: boolean;
	placed: boolean;
	word: Word | null;
	steering: Steering | null;
	catching: CatchingUp | null;
	/** The steered walk from which the member's pace is next measured. */
	sample: { readonly at: Place; readonly time: number } | null;
	/**
	 * The way their standing walk has them face, in the crowd's radians, which they turn to once they
	 * stand still, or null.
	 */
	facing: number | null;
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether every number in `walk` is a finite one. */
function finite(walk: Walk): boolean {
	const place = (p: Place): boolean => Number.isFinite(p.x) && Number.isFinite(p.z);
	if (!place(walk.at)) return false;
	if (walk.kind === 'walking') return place(walk.to);
	if (walk.kind === 'steered') return Number.isFinite(walk.heading);
	if (walk.kind === 'standing' && walk.facing !== undefined) return Number.isFinite(walk.facing);
	return true;
}

export function createMembers(options: MembersOptions): Members {
	const { avatars, grid, tables, entrance, now } = options;
	const { crowd } = avatars;
	const records = new Map<string, Record>();
	// The plaza's own clock: it moves only while the plaza draws.
	let clock = 0;
	// The room's order, by id.
	let order: readonly string[] = [];
	const rank = (id: string, r: Record): void => {
		const place = order.indexOf(id);
		crowd.rank(r.avatar, place < 0 ? Number.POSITIVE_INFINITY : place);
	};

	const seatOf = (ref: SeatRef): Seat | null =>
		tables.find((t) => t.id === ref.table)?.seats[ref.seat] ?? null;

	/** Where a member stands by the table of `ref`, or null at a table the plaza doesn't have. */
	const byTable = (ref: SeatRef): Point | null => {
		const table = tables.find((t) => t.id === ref.table);
		return table ? standPlace(table.id) : null;
	};

	/** Puts the member at `at`, or in `seat`, at once, growing in there. */
	const appearAt = (r: Record, at: Point, seat?: Seat): void => {
		crowd.place(r.avatar, at.x, at.z, seat);
		avatars.appear(r.avatar);
	};

	/**
	 * Takes the member to `to`, or to `seat` when given, from wherever they're drawn: they appear
	 * there when very far, or when `appearing`, walk there quickly when far, and walk there when
	 * near. Seated there already, they stay, and standing still about there, or sitting there, they
	 * ease there, standing up, so that every screen draws them where they stand.
	 */
	const goTo = (
		r: Record,
		a: AvatarView,
		to: Point,
		seat: Seat | null,
		appearing: boolean,
	): void => {
		const off = distance(a, to);
		if (appearing || off > VERY_FAR) {
			appearAt(r, to, seat ?? undefined);
			return;
		}
		if (seat) {
			if (a.seat !== seat) crowd.sit(r.avatar, seat);
		} else if (off <= NEAR && a.path.length === 0 && a.pending === null && a.steer === null) {
			// Standing up where it sits, as from a bench, rather than step out to free ground and back.
			crowd.standAt(r.avatar, to.x, to.z);
		} else {
			crowd.walkTo(r.avatar, to.x, to.z);
		}
		if (off > FAR) crowd.setPace(r.avatar, HURRY);
	};

	/**
	 * Plays `word` for the member, from wherever they're drawn, or, when `appearing`, from where the
	 * walk puts them now, where they appear. `dt` is the step just taken, in seconds.
	 */
	const play = (r: Record, a: AvatarView, word: Word, appearing: boolean, dt: number): void => {
		const { walk } = word;
		const age = Math.max(0, word.since) + Math.max(0, now() - word.came);
		// Off the seats as they walk about or stand, but not on their way to sit, nor by a table past
		// its seats.
		const strolls = r.strolls && (walk.kind === 'walking' || walk.kind === 'standing');
		crowd.setStrolls(r.avatar, strolls);
		const ground = strolls ? grid.strolling : grid;
		const before = r.steering;
		r.steering = null;
		r.catching = null;
		crowd.setPace(r.avatar, 1);
		if (walk.kind !== 'steered') r.sample = null;
		// Standing, they face the way they said once they stand still, whichever way their last step
		// there went: on their own screen, they never took it. Not said, they face as they do.
		r.facing =
			walk.kind === 'standing' && walk.facing !== undefined ? facingOfHeading(walk.facing) : null;
		const { at } = walk;
		switch (walk.kind) {
			case 'standing':
				goTo(r, a, at, null, appearing);
				return;
			case 'walking':
			case 'sitting': {
				const seat = walk.kind === 'sitting' ? seatOf(walk.seat) : null;
				// Past a table's seats, they stand by it, as the player does at a full table.
				const to = walk.kind === 'walking' ? walk.to : (seat ?? byTable(walk.seat));
				// A table the plaza doesn't have: they stand where they are.
				if (!to) {
					goTo(r, a, at, null, appearing);
					return;
				}
				const left = distance(at, to);
				const off = distance(a, at);
				const placing = appearing || off > VERY_FAR;
				// Arrived by now, as a walk that began long ago has: they're there. One placed anew
				// has gone the path's length, longer than the straight line around what's in the way.
				const way = placing ? Math.max(left, pathLength(ground, at, to)) : left;
				if (age * a.cruise >= way) {
					goTo(r, a, to, seat, appearing);
					return;
				}
				if (placing) {
					// As far along their way as they'd have got by now. The path is worked out only
					// here: one drawn near where the walk set off walks it as the crowd finds it.
					const now = age > 0 ? pointAlong(ground, at, to, age * a.cruise) : at;
					if (appearing || distance(a, now) > VERY_FAR) appearAt(r, now);
				}
				if (seat) crowd.sit(r.avatar, seat);
				else crowd.walkTo(r.avatar, to.x, to.z);
				if (!appearing && off > FAR && off <= VERY_FAR) {
					crowd.setPace(r.avatar, HURRY);
					r.catching = { to, left, elapsed: age };
				}
				return;
			}
			case 'steered': {
				// Not heard from since long ago: they stopped where the walk was told.
				if (age >= STEERED_SILENCE) {
					goTo(r, a, at, null, appearing);
					return;
				}
				const way = headingWay(walk.heading);
				const speed = paceOf(r, at, before?.speed ?? a.cruise, a.cruise);
				const ghost = slide(grid, at, way.x * speed * age, way.z * speed * age);
				const appears = appearing || distance(a, ghost) > VERY_FAR;
				if (appears) appearAt(r, ghost);
				// It goes on at the velocity the member had: what the steering before it had, or how
				// fast they moved on the last step.
				const moving = !appears && dt > 0;
				const drift = before?.drift ?? [
					blendAt(moving ? (a.x - a.lastX) / dt : 0),
					blendAt(moving ? (a.z - a.lastZ) / dt : 0),
				];
				r.steering = { ghost, drift, way, speed, quiet: age };
				steer(r, a, 0);
				return;
			}
		}
	};

	/**
	 * How fast a steered member goes, from how far they went since the steered walk the last measure
	 * was taken from: at most their usual pace, `cruise`, which a half-tilted stick or a wall keeps
	 * them under. Too soon after it, they go on at the pace they had, `kept`.
	 */
	const paceOf = (r: Record, at: Place, kept: number, cruise: number): number => {
		const from = r.sample;
		const elapsed = from ? clock - from.time : Infinity;
		if (from && elapsed < PACE_SAMPLE) return kept;
		r.sample = { at, time: clock };
		if (!from || elapsed > STEERED_SILENCE) return cruise;
		return Math.min(cruise, distance(from.at, at) / elapsed);
	};

	/**
	 * Steers the member along their way at their pace, plus however fast closes the gap to where the
	 * walk puts them, up to a hurry. Unheard for too long, they stop where the walk put them.
	 */
	const steer = (r: Record, a: AvatarView, dt: number): void => {
		const s = r.steering;
		if (!s) return;
		s.quiet += dt;
		if (s.quiet > STEERED_SILENCE) {
			r.steering = null;
			goTo(r, a, s.ghost, null, false);
			return;
		}
		const [gx, gz] = s.drift;
		gx.goal = s.way.x * s.speed;
		gz.goal = s.way.z * s.speed;
		// The member's own steering eases as the ghost does, so only a gap needs closing: the one
		// between the two now, before either moves on.
		const vx = gx.goal + (s.ghost.x - a.x) * CATCH_UP;
		const vz = gz.goal + (s.ghost.z - a.z) * CATCH_UP;
		stepBlend(gx, RATE.steer, dt);
		stepBlend(gz, RATE.steer, dt);
		s.ghost = slide(grid, s.ghost, gx.value * dt, gz.value * dt);
		const speed = Math.hypot(vx, vz);
		const pace = Math.min(HURRY, Math.max(1, speed / a.cruise));
		crowd.setPace(r.avatar, pace);
		const share = a.cruise * pace;
		crowd.steer(r.avatar, vx / share, vz / share);
	};

	/** Turns the member the way their standing walk has them face, once they stand still. */
	const faceOnceStill = (r: Record, a: AvatarView): void => {
		if (r.facing === null || a.path.length > 0 || a.pending !== null || a.steer !== null) return;
		crowd.face(r.avatar, r.facing);
		r.facing = null;
	};

	/** Back to the usual pace once the hurried member is no longer behind where the walk puts them. */
	const catchUp = (r: Record, a: AvatarView, dt: number): void => {
		const c = r.catching;
		if (!c) return;
		c.elapsed += dt;
		const theirs = Math.max(0, c.left - a.cruise * c.elapsed);
		if (a.pace === 1 || distance(a, c.to) <= theirs + NEAR) {
			crowd.setPace(r.avatar, 1);
			r.catching = null;
		}
	};

	return {
		set(id, member) {
			const r = records.get(id);
			if (!r) {
				const avatar = avatars.join(
					designFor(id, member.character),
					entrance.x,
					entrance.z,
					member.sparesWalkers ?? false,
				);
				const added: Record = {
					avatar,
					name: member.name,
					mark: member.mark,
					icon: member.icon,
					away: member.away,
					character: member.character,
					givesUpSeat: member.givesUpSeat ?? false,
					strolls: member.strolls ?? false,
					placed: false,
					word: null,
					steering: null,
					catching: null,
					sample: null,
					facing: null,
				};
				records.set(id, added);
				rank(id, added);
				if (member.away) avatars.dim(avatar, true);
				return;
			}
			r.name = member.name;
			r.mark = member.mark;
			r.icon = member.icon;
			r.givesUpSeat = member.givesUpSeat ?? false;
			r.strolls = member.strolls ?? false;
			if (!sameCharacter(r.character, member.character)) {
				r.character = member.character;
				avatars.redress(r.avatar, designFor(id, member.character));
			}
			if (r.away !== member.away) {
				r.away = member.away;
				avatars.dim(r.avatar, member.away);
				// Gone away, they stop where they are: whatever walk was moving them is over.
				if (member.away) {
					r.steering = null;
					r.catching = null;
					crowd.stop(r.avatar);
					crowd.setPace(r.avatar, 1);
				}
			}
		},
		move(id, walk, since = 0) {
			const r = records.get(id);
			// A number that isn't one would leave the avatar nowhere, for good.
			if (!r || !finite(walk)) return;
			r.word = { walk, since: Number.isFinite(since) ? since : 0, came: now() };
		},
		remove(id) {
			const r = records.get(id);
			if (!r) return;
			records.delete(id);
			avatars.leave(r.avatar);
		},
		each(visit) {
			for (const [id, r] of records) {
				if (r.placed)
					visit({ id, avatar: r.avatar, name: r.name, mark: r.mark, icon: r.icon, away: r.away });
			}
		},
		avatarOf: (id) => records.get(id)?.avatar,
		givesUpSeat(avatar) {
			for (const r of records.values()) if (r.avatar === avatar) return r.givesUpSeat;
			return false;
		},
		order(ids) {
			order = ids;
			for (const [id, r] of records) rank(id, r);
		},
		step(dt) {
			clock += dt;
			for (const r of records.values()) {
				const a = crowd.find(r.avatar);
				// Away, they hold still where they were, and the latest walk waits until they're back.
				if (!a || (r.placed && r.away)) continue;
				const word = r.word;
				r.word = null;
				if (!r.placed) {
					// Placed for the first time, they appear where their walk puts them now, or at the
					// entrance with no word yet, rather than walk from where nobody saw them.
					r.placed = true;
					if (word) play(r, a, word, true, dt);
					else appearAt(r, entrance);
				} else if (word) play(r, a, word, false, dt);
				else if (r.steering) steer(r, a, dt);
				else if (r.catching) catchUp(r, a, dt);
				faceOnceStill(r, a);
			}
		},
	};
}
