// One plaza in a host element: its renderer and canvas, its world, its avatars and camera, the
// player's walking and the walk it tells, the room's members and their names, the gestures they
// make and the phrases they say, the strip's cues on them and the stunts a game asks for, the
// close-up on one of them and the table framed from the plaza, the camera in close on the player in
// the plaza, the table dressed for the game the room plays, the piñata by the stage, the ball they
// kick, the entrance of one of Partydita's team, the loop that draws it and the quality it draws
// at, the watch on its WebGL context, and freeing all of it again.
import type { Device } from '@partydita/core';
import type { Character } from '@partydita/protocol';
import * as THREE from 'three';
import { buildAvatars, LOCAL_PLAYER, PLAYER_START } from './avatars/avatars';
import { bodyFrame } from './avatars/bodyFrame';
import { designFor } from './avatars/character';
import { PLAYER } from './avatars/design';
import { NAME_HEIGHT } from './avatars/body';
import type { GestureName } from './avatars/gestures';
import type { Ball } from './ball/ball';
import type { BallKick } from './ball/roll';
import { createBufferHold } from './bufferHold';
import { createBubbles, type BubbleAnchor } from './bubbles';
import { closeUpFacing, closeUpView, stepsAside } from './camera/closeUp';
import { createDirector, type View } from './camera/director';
import { createFollowCamera } from './camera/follow';
import { playerView, standsBefore, TO_CAMERA } from './camera/player';
import { framesAhead, seatsFromLeft, type StripShape } from './camera/strip';
import { createClock } from './clock';
import { watchContextLoss } from './contextLoss';
import { createCues, NO_CUES, REACTION_SECONDS, type Reaction, type StripCues } from './cues';
import { disposeScene } from './dispose';
import { buildDressing, dropDressing, fitDressing, showDressing } from './dressing/build';
import { createDresser, type Dresser } from './dressing/dresser';
import { DRESSINGS, type DressingId } from './dressings';
import { createDragRing } from './dragRing';
import type { Entrances } from './entrance/entrance';
import { createFrameMeter } from './frameMeter';
import { createFrameMove, sameRect, type Framed, type MoveClock, type Rect } from './frameMove';
import { stopWhenHidden } from './hidden';
import { createMaterials } from './kit/materials';
import { createSharedTextures } from './kit/sharedTextures';
import { createLabels, nameTall, BAND_NAME_SIZE, NAME_SIZE, type NameArea } from './labels';
import { loadLateTextures } from './lateTextures';
import { PINATA } from './layout';
import { createListeners } from './listeners';
import { browserScheduler, createLoop } from './loop';
import { buildMarker } from './marker';
import { createMembers, type PlazaMember } from './members';
import { mouthSpot, type MouthSpot } from './mouths';
import { groundHeight } from './nav/walkable';
import { createOutline } from './outline';
import { CAP_FPS, createPacer } from './pace';
import type { BuiltPinata, PinataView } from './pinata/pinata';
import type { QualitySetting } from './quality/ladder';
import { createQuality } from './quality/quality';
import { createTierSwitch } from './quality/tierSwitch';
import { firstTier, TIERS, warmsOtherTiers, type Tier } from './quality/tiers';
import { tableNear } from './reach';
import { createRetess } from './retess';
import type { SceneKit, Ticker } from './sceneKit';
import { createSeason, type PlazaSeason } from './seasons/season';
import { applyShot, type Shot } from './shot';
import { browserNextTask, createSlices } from './slices';
import { hasPerformanceCaveat, isSoftwareRenderer, rendererName } from './software';
import type { PlazaSound } from './sound';
import { stuntMove, type Stunt, type StuntMove } from './stunts/list';
import { createShow, SHOW_CAST, showTime } from './stunts/show';
import type { Stunts } from './stunts/stunts';
import { TABLES, tableOf, type TableId } from './tables';
import { pickBoxes, tableTarget } from './tableTaps';
import { createTableVisit } from './tableVisit';
import { createTestRoom } from './testRoom';
import { thickFor } from './thickness';
import type { Walk } from './walk';
import { createWalking, type TapTarget } from './walking';
import { createWalkReport } from './walkReport';
import { buildWorld } from './world';

export interface PlazaOptions {
	/** The page's window, whose keys, gamepads and focus walk the player. */
	readonly window: Window;
	/**
	 * Keeps still what moves only for show, keeps walkers from strolling, makes the avatars' idle
	 * sways smaller, keeps the ring that marks a tap from growing, puts the names at a table straight
	 * in their new places, and cuts the camera from one view to the next, as the host changes shape
	 * at once. Walking, and the camera following the player, work the same. Read from the browser's
	 * preference when left out: as the plaza is created, and for the camera, as each move is asked
	 * for, so that it keeps to a page that follows it.
	 */
	readonly reducedMotion?: boolean;
	/**
	 * How many local walkers stroll the plaza besides the player, so that it doesn't feel empty before
	 * anyone else comes, and to check its budget by hand. One gives way to each of the room's members
	 * there but those who spare them, as its bots (`PlazaMember.sparesWalkers`), and comes back as
	 * they leave, and none wears what the player or such a member wears. Each strolls on
	 * `sharedNow`, the same on every screen.
	 */
	readonly walkers?: number;
	/**
	 * Whether the walkers wait to come, as while the player is on their way into a room, so that they
	 * come once it says who's in it and what its clock says, rather than change as it does. Read on
	 * every frame until it first says no: then they come, grown in where their strolls have them, and
	 * never wait again. Left out, they come with the plaza.
	 */
	readonly walkersWait?: () => boolean;
	/**
	 * A clock every screen in the room shares, in milliseconds, such as the server's, which the
	 * walkers stroll on, so that every screen draws each of them in the same place; or null while
	 * there's none, as before a room, when they stroll on the device's own clock, `Date.now()`, as
	 * they do when it's left out. Read on every frame.
	 */
	readonly sharedNow?: () => number | null;
	/**
	 * The names of members the plaza adds and walks itself, as if a room passed their walks on, to
	 * check the room's members by hand. None when left out.
	 */
	readonly testMembers?: readonly string[];
	/**
	 * The kind of device it runs on: a strip is capped at 30 fps on a phone and at 60 on a
	 * computer, and the quality starts on the device's first tier, unless it draws on the CPU. A
	 * phone when left out, the cheaper of the two.
	 */
	readonly device?: Device;
	/**
	 * How well it draws: automatic, where the governor picks the tier and the resolution from how
	 * the plaza keeps up, or a tier held fixed, whose resolution it still steps. Automatic when left
	 * out.
	 */
	readonly quality?: QualitySetting;
	/**
	 * The wall clock, in milliseconds since the epoch, whose day and hour, in the device's time zone,
	 * the plaza dresses for the season by. No season dresses it when left out.
	 */
	readonly now?: () => number;
	/**
	 * The views' move, as the page's own: how long it takes, in milliseconds, and its easing, as CSS
	 * takes it. The host takes each new shape at once, and the plaza moves its picture from the old
	 * one to the new one on this move (frameMove.ts), on a clock the page keeps with its own moves,
	 * so that it keeps pace with what the page moves along. Without it, with less motion, and as the
	 * window resizes, the picture takes the host's new shape at once.
	 */
	readonly move?: { readonly ms: number; readonly easing: string };
	/** The page's sound, which the stunts' sounds play through. Silence when left out. */
	readonly sound?: PlazaSound;
	/**
	 * The stunts the plaza plays itself, each in turn every few seconds on the player and the first
	 * members and walkers, as if a game asked for them, so that the test build shows them and the
	 * performance check measures them. None when left out.
	 */
	readonly testStunts?: readonly StuntMove[];
	/**
	 * Whether it says on its canvas, as `data-mouths`, where the mouth of each one in the room it
	 * draws showed on the last frame, the player's included (mouths.ts), in the canvas's CSS pixels:
	 * so that a video made from the test build's film of the plaza can draw a mouth that talks over
	 * theirs. Not when left out.
	 */
	readonly testMouths?: boolean;
}

/** Who the player is, for how the plaza draws them. */
export interface PlazaPlayer {
	/** Their id, which gives them a character until they choose one. */
	readonly id: string;
	/** The character they chose, or null. */
	readonly character: Character | null;
}

export interface PlazaStats {
	/** Frames drawn since the plaza was created. */
	readonly framesDrawn: number;
	/** Frames drawn in the last second. */
	readonly fps: number;
	/** The screen's refresh rate, in Hz, as measured from its recent refreshes. */
	readonly refreshRate: number;
	/** The quality tier it draws at. */
	readonly tier: Tier;
	/** The pixel ratio it draws at: the canvas's pixels per CSS pixel. */
	readonly pixelRatio: number;
}

export interface Plaza {
	/**
	 * Whether the device draws the plaza without its graphics card, on the CPU, as Discord does
	 * with hardware acceleration off: its renderer is one known to draw on the CPU, or the browser
	 * refuses a context without a major performance caveat. On automatic, it then starts on the low
	 * tier.
	 */
	readonly software: boolean;
	stats(): PlazaStats;
	/** Draws a frame on every screen refresh, or as capped. The plaza starts drawing on its own. */
	start(): void;
	/** Draws nothing until it starts again, and then goes on from where it was. */
	stop(): void;
	/**
	 * Walks the player to a free seat at `table`, or with none, to the worst framed one held only by
	 * members who give theirs up, and sits there, while the camera moves to frame
	 * the table for a strip of the shape `setStripShape` says, refit to the host's shape as it
	 * changes. Once the camera is there, the plaza draws on every n-th screen refresh, near 30 fps
	 * on a phone and 60 on a computer. Given `seat`, its place among the table's seats, the player
	 * sits there even if a member does, or past the table's seats, stands by it; at the table
	 * already, they move there, the camera staying.
	 */
	sitAt(table: TableId, seat?: number): void;
	/**
	 * Frames the tables for a strip of `shape` from now on: wide, along the top of the screen; a slim
	 * band there, which frames the faces of those seated; or a column the screen's height at its
	 * left, beside the game, which frames the table in its middle from higher, the seats across its
	 * width. At a table, the camera moves from one to the other on the same blend as every move, unless it's in
	 * close for the end-of-round moment, which then comes back to the new one. Wide until it's told.
	 */
	setStripShape(shape: StripShape): void;
	/**
	 * How many CSS pixels at the foot of the wide strip along the top something covers, such as the
	 * rounded top of the table's panel over it: the strip frames those seated over it, and shows more
	 * of the same picture under it. The band and the column frame the table as they always do. None
	 * until it's set.
	 */
	setStripFoot(pixels: number): void;
	/**
	 * How many CSS pixels at the top of the wide strip along the top something covers, such as the
	 * game screen's buttons over it: the strip keeps the names over those seated under it. The band and
	 * the column frame the table as they always do. None until it's set.
	 */
	setStripTop(pixels: number): void;
	/** The places of `table`'s seats, as its strip shows them from left to right, in any shape. */
	seatsFromLeft(table: TableId): readonly number[];
	/** Stands the player up, while the camera moves back, and draws on every refresh again. */
	standUp(): void;
	/**
	 * From the plaza, moves the camera to `table` as its wide strip frames it, those seated there and
	 * its middle, refit to the host's shape as it changes, as the client shrinks the host into a box
	 * over a sheet; with null, back to the plaza view, as the client grows it back. It frames them
	 * under what `setTopInset` says covers the box's top, and leaves the names over them room there,
	 * so that none goes under it. The player stays where they are. Once the camera is there, the
	 * plaza draws at a strip's capped rate. At a table, the camera stays on its strip, and moves to
	 * what this says once the player stands up.
	 */
	frameTable(table: TableId | null): void;
	/**
	 * Walks the player, sitting at a table or on the way to a seat there, to another seat there that
	 * no member holds, or with none, held only by members who give theirs up, or with none of those
	 * either, to stand by the table: for when a member who keeps the seat sat there too. `onWalk`
	 * tells the new seat.
	 */
	changeSeat(): void;
	/**
	 * Calls `listener` with the player's walk now, and then with each change of where they go: a
	 * tap's destination, once; a new heading while steered; stopping, with where they come to rest,
	 * and once they rest, where they do, if not there; where they step aside to for someone before
	 * them in the room's order (`setOrder`), once there; stopping as the page hides; sitting at a
	 * seat, which the plaza picks free of members who keep theirs, from within `sitAt`, so that those
	 * who sit there once told sit there as the camera sets off; and standing up. Each carries where
	 * the player is. While steered, it also tells the walk again at least once a second, with where
	 * they are then. It tells every change: how often it goes anywhere is the caller's.
	 */
	onWalk(listener: (walk: Walk) => void): () => void;
	/**
	 * Draws the player in the character they chose, or until they choose, in the one their id gives
	 * them, as every screen draws them; with null, as before anyone signs in, in the default look. A
	 * new look shows where they are, as they move.
	 */
	setPlayer(player: PlazaPlayer | null): void;
	/**
	 * Adds member `id` of the room to the plaza, or updates the one there: the name over them, whether
	 * they're away, which dims them and holds them still where they were, until a walk that came
	 * meanwhile is played once they're back, the character they chose, whether they give their seat
	 * up to the player who finds none free, and whether they stroll on their own, off the tables'
	 * seats. Until they choose, their id gives them one, so the
	 * same player looks the same on every screen. A new member shows once
	 * placed, by their first walk, or at the plaza's entrance on the next frame drawn without one.
	 */
	setMember(id: string, member: PlazaMember): void;
	/**
	 * Moves member `id` as `walk` says, from wherever they're drawn: along the plaza's paths, or
	 * steered on at walking pace until the next walk, or to their seat, which the plaza draws as the
	 * walk says, even one someone else holds. Far from it, they walk there quickly, and very far,
	 * they appear there. `since` says how long ago the walk began, in seconds, when that's known: a
	 * member placed for the first time with a walk that began long ago appears where it ends. A
	 * member not in the plaza is left alone.
	 */
	moveMember(id: string, walk: Walk, since?: number): void;
	/** Takes member `id` out of the plaza: they shrink away where they are. */
	removeMember(id: string): void;
	/**
	 * Puts the room's members in the room's `order`, by their ids, the player's included, by the id
	 * `setPlayer` gave: of two who stand closer than personal space, the later one steps aside, the
	 * way their places in it give when they stand on one spot, so that every screen parts them the
	 * same. Stepping aside, the player stands there from then on, and `onWalk` tells it. Until it's
	 * told, and for whoever isn't in it, those who come later step aside.
	 */
	setOrder(order: readonly string[]): void;
	/**
	 * Shows the strip's cues from now on, in place of those before: who points at whom, and whose
	 * turn it is, who rises and turns to the camera. Everyone is named by their id in the room, the
	 * player by the id `setPlayer` gave. Each cue moves an avatar's goals, so it bends the motion
	 * from where it is, and whoever no cue names any more lowers their arm and turns back. Someone
	 * the plaza doesn't have shows nothing, and picks their cue up once they come.
	 */
	setCues(cues: StripCues): void;
	/**
	 * Shows `reaction` on each of `ids` the plaza has, named as in `setCues`, for a moment: a mood,
	 * and unless the player asked for less motion, a gesture.
	 */
	react(ids: readonly string[], reaction: Reaction): void;
	/**
	 * Plays `gesture` on `id`, a member or the player, named as in `setCues`, for a moment, as a
	 * member makes one in the plaza: its arms and body move over its own pose, walking, standing or
	 * seated, and it makes the gesture's face. A new one takes over from one under way. With less
	 * motion, it holds the gesture's shape still. Someone the plaza doesn't have shows nothing.
	 */
	gesture(id: string, gesture: GestureName): void;
	/**
	 * Shows `text` in a bubble over `id`, a member or the player, named as in `setCues`, over their
	 * name where one shows, in place of what it showed, until it's called again; with null, takes it
	 * away. It stays whole within what shows of the plaza, as a strip's top, and shows wherever they
	 * are drawn: someone the plaza doesn't draw, or doesn't have, shows none until they are.
	 */
	say(id: string, text: string | null): void;
	/**
	 * Plays `stunt` on each of those it names, named as in `setCues`, for no longer than `within`
	 * seconds, its motion quickened to fit, or a reaction's time (`REACTION_SECONDS`) when left out:
	 * a short slapstick motion with its sound, drawn over their own pose from where each is as it
	 * starts, so that each ends where the room has them, seated where they sat. With `until`, all of
	 * it is over by `until` seconds, quickened to fit as for `within`. A launch's run back on foot
	 * only sets off within `within`, and goes on after it, back by `until` seconds when given,
	 * quicker if it must be. Everyone else seated at the table of one alone with the crickets
	 * turns to stare at them meanwhile. A new one of a kind takes over from one under way on them,
	 * and one of another kind plays over it. With less motion, it's a still pose for its time, with
	 * its sound.
	 * Someone the plaza doesn't have shows nothing, and neither does a stunt it doesn't draw, nor one
	 * asked while it's stopped or before the stunts' piece has come, after the first frame. Returns
	 * the function that ends it early, easing each back to their own pose.
	 */
	stunt(stunt: Stunt, within?: number, until?: number): () => void;
	/**
	 * Ends the reactions and the stunts under way, each avatar with its own mood and pose back at
	 * once: for a strip let go, which a stopped plaza would otherwise finish whenever it draws again.
	 */
	endReactions(): void;
	/**
	 * At a table, moves the camera in on `id`, named as in `setCues`, who stands out as whose turn it
	 * is, rising and turning to the camera, for the end-of-round moment; with null, back to the
	 * table's strip, and the turn back to the cues'. It moves on the same blend as every move, from
	 * where the camera frames as it's asked, held there while the host grows or shrinks, as the
	 * client grows it to the whole screen for the moment and shrinks it back. Someone the plaza
	 * doesn't have is looked for where they were last, or with nobody, the table. Away from a table,
	 * nothing.
	 */
	closeUp(id: string | null): void;
	/**
	 * Calls `listener` with the table the player stands next to, or null, now and whenever that
	 * changes. Returns the function that stops it.
	 */
	watchNearTable(listener: (table: TableId | null) => void): () => void;
	/**
	 * Calls `listener` with each table that a tap or a click on the canvas lands on, in the plaza
	 * view. At a table, taps do nothing.
	 */
	onTableTap(listener: (table: TableId) => void): () => void;
	/**
	 * Calls `listener` once the WebGL context is lost for good: lost, and not restored within a
	 * grace period while the page shows. At once if it is already. The plaza can't draw again then,
	 * and is to be disposed of. A context restored in time draws the plaza again as it was.
	 */
	onLost(listener: () => void): () => void;
	/** Draws at `quality` from now on: see PlazaOptions. A fixed tier starts at its sharpest. */
	setQuality(quality: QualitySetting): void;
	/**
	 * Draws no better than `tier` until it's called again, or with null, no longer capped: for a
	 * device that runs hot. Below the cap, it goes there at once.
	 */
	capTier(tier: Tier | null): void;
	/**
	 * Calls `listener` once if even the low tier at 1× can't hold 30 fps in the plaza view, for the
	 * client to hide the plaza and say so. It keeps drawing until it's stopped, and it never says so
	 * again.
	 */
	onTooSlow(listener: () => void): () => void;
	/**
	 * Whether the player may walk: off while something covers the plaza, such as a menu, so that
	 * neither the keys, the stick nor a tap moves them behind it, and a walk a tap set off stops
	 * where it is. At a table they don't walk anyway.
	 */
	setWalking(on: boolean): void;
	/**
	 * How many CSS pixels at the top of the host something covers, such as the page's bar and panels
	 * over the plaza: the plaza view keeps the player within the rest, and the table looked at from
	 * the plaza (frameTable) those seated and their names, and each eases there as it changes. None
	 * until it's set. A table's strip frames the table as it always does.
	 */
	setTopInset(pixels: number): void;
	/**
	 * How many CSS pixels at the foot of the host something covers, such as the page's bar and a card
	 * over it: the plaza view keeps the player above it, as under the top's, and eases there as it
	 * changes. None until it's set. A table's strip frames the table as it always does.
	 */
	setBottomInset(pixels: number): void;
	/**
	 * How many CSS pixels at the left of the host something covers, such as a title screen's card on
	 * a computer: the plaza view keeps the player clear of it, at the right, as within the top's and
	 * the foot's, and eases there as it changes. None until it's set. A table's strip, and the table
	 * looked at from the plaza, frame the table as they always do.
	 */
	setLeftInset(pixels: number): void;
	/**
	 * How many of the host's CSS pixels each of the interface's takes, as on a big screen, where the
	 * page draws its interface bigger and the host keeps the screen's own pixels: the names over the
	 * avatars are set that many times bigger, placed at a table as they would be at 1, and the views of
	 * a table that leave them room in pixels, the column's and the box's, leave them that much more.
	 * 1 until it's set.
	 */
	setInterfaceScale(scale: number): void;
	/**
	 * In the plaza, moves the camera in close on the player, who turns to it, framing them whole in
	 * the part of the host that what covers its top and its foot (setTopInset, setBottomInset) and
	 * the `right` CSS pixels at its right leave, as a computer's panel does while the player changes
	 * their character there, or none in the client's box over a phone's sheet; with null, back to the
	 * plaza view. It moves on the same blend as every move, or with less motion, cuts, and follows the
	 * player, and what covers the host, as they change. At a table, or looking at one from the plaza
	 * (frameTable), the camera stays, and moves in once that ends.
	 */
	lookAtPlayer(right: number | null): void;
	/**
	 * Hangs the piñata by the stage as `pinata` says, the room's count, or with null takes it away,
	 * its post too. Its code is a chunk of its own, fetched the first time there's one to hang. With
	 * `by`, a member or the player named as in `setCues`, the change came from their hit: hanging, it
	 * swings away from them and drops the points the count takes, and down, it bursts into candy and
	 * confetti for a few seconds; without, it's drawn as it is, a new one rolling down from its arm.
	 * While the plaza is stopped, a hit is drawn as without, since it would play later as if new. With
	 * less motion, nothing swings or flies: the points drop, and the candy lies on the ground at once.
	 */
	setPinata(pinata: PinataView | null, by?: string): void;
	/**
	 * Calls `listener` with whether the player stands within reach of the piñata hanging, in the
	 * plaza, now and whenever that changes. Returns the function that stops it.
	 */
	watchNearPinata(listener: (near: boolean) => void): () => void;
	/**
	 * Calls `listener` with each tap or click on the piñata hanging while the player stands within its
	 * reach. One from further away walks them to it instead.
	 */
	onPinataTap(listener: () => void): () => void;
	/**
	 * Plays the entrance of one of Partydita's team on `id`, a member or the player, named as in
	 * `setCues`, as they first come into the room: once they're drawn, a beam of light comes down
	 * from the sky on them, stays on them a few seconds as they move and fades, with a burst of
	 * confetti over them and a fanfare as it lands. A new one takes the beam over from one under way.
	 * Its piece comes after the first frame, as the stunts' do. Says whether it draws it: not at a
	 * table, whose strip frames the table rather than where they come in, nor while the plaza is
	 * stopped, for someone it doesn't have, or before its piece has come. With less motion, it draws
	 * nothing, and plays the fanfare.
	 */
	entrance(id: string): boolean;
	/**
	 * Dresses the table for a game, as the dressing `id` says: its props on the table and the
	 * plaza's mood round it, which eases there. A dressing's code and props are a piece of their
	 * own, fetched as it's first asked for, and the table keeps what it has on until it's ready. With
	 * null, back to the plain table, as it first draws: a little of each game round the prize wheel.
	 * On the lowest tier, only a dressing's few props show.
	 */
	dress(id: DressingId | null): void;
	/**
	 * Rolls the plaza's ball as `kick` sends it, from where it was kicked, as it rolls `since` seconds
	 * after the kick (none when left out), in place of how it rolled before: slowing, and bouncing off
	 * the plaza's edges and whatever stands on it, the same way on every device from the same kick.
	 * With null, it rests at its spot. The ball is a piece of its own, fetched as the plaza is built,
	 * which may come after the first frame, and one told before it comes rolls from when it was told.
	 */
	rollBall(kick: BallKick | null, since?: number): void;
	/**
	 * Calls `listener` with each kick the player gives the ball: walking into it, a tap or a click on
	 * it, or Space or a controller's X with it near. One a touch or a press: walking on against it
	 * kicks it again only once they've stood apart. The ball doesn't move by it: whoever listens rolls
	 * it (`rollBall`), as the room has it.
	 */
	onKick(listener: (kick: BallKick) => void): () => void;
	/** Stops, removes the canvas and frees every GPU resource. The plaza can't be used afterwards. */
	dispose(): void;
}

const nextFrame = (): Promise<void> =>
	new Promise((resolve) => {
		requestAnimationFrame(() => resolve());
	});

/** Where an element fills what holds it. */
const WHOLE = { left: '0px', top: '0px', width: '100%', height: '100%' } as const;

/**
 * Set on the host while the plaza's picture moves between the host's shapes: where the picture is,
 * as `inset` takes it, from the host's top, right, foot and left edges, in CSS pixels, for what the
 * page draws over the picture's edges, as a box's rounded corners and its shadow. None at rest.
 */
const FRAME_PROPERTY = '--plaza-frame';

/**
 * How many frames the camera's move between the strip and its band waits for the picture to set off
 * on the page's clock before it goes on its own blend instead: the page changes the host's shape in
 * the frame it tells the plaza, or the next.
 */
const PACE_WAIT = 10;

/**
 * How long the first frame waits, at most, in milliseconds, for what the plaza view shows from the
 * start, once the rest is ready to draw: what isn't in by then comes in as it arrives, so that a slow
 * device isn't held.
 */
const FIRST_WAIT_MS = 1000;

/**
 * The views' move's clock: an animation of `element`'s own, which moves nothing, on the move's
 * length and easing. The page starts it with its own moves set off in the same frame, as the table's
 * panel's, after that frame is drawn, and eases it as it does them, so that the picture's edge keeps
 * to theirs from the first frame. Without a move, each is over at once.
 */
function pageClock(element: HTMLElement, move: PlazaOptions['move']): MoveClock {
	let running: Animation | undefined;
	const stop = (): void => {
		running?.cancel();
		running = undefined;
	};
	return {
		start() {
			stop();
			if (move && move.ms > 0) {
				running = element.animate([], { duration: move.ms, easing: move.easing });
			}
		},
		progress() {
			if (!running || running.playState === 'finished') return 1;
			const progress = running.effect?.getComputedTiming().progress;
			return typeof progress === 'number' ? progress : 0;
		},
		stop,
	};
}

/** Sets `element`'s style to `values`, only those that change. */
const restyle = (element: HTMLElement, values: Readonly<Record<string, string>>): void => {
	for (const [name, value] of Object.entries(values)) {
		if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
	}
};

/** Places `element` at `box` within `within`, both on the page, or where they're one, filling it. */
const placeIn = (element: HTMLElement, box: Rect, within: Rect): void =>
	restyle(
		element,
		sameRect(box, within)
			? WHOLE
			: {
					left: `${box.left - within.left}px`,
					top: `${box.top - within.top}px`,
					width: `${box.width}px`,
					height: `${box.height}px`,
				},
	);

/**
 * Creates the plaza in `host`, which its picture fills and follows as it changes shape, and
 * draws the plaza view, which follows the player as they walk. It resolves once the first frame
 * is drawn, and rejects, leaving nothing behind, if the plaza can't start, such as on a device
 * without WebGL2.
 */
export async function createPlaza(host: HTMLElement, options: PlazaOptions): Promise<Plaza> {
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const reducedMotion = options.reducedMotion ?? motion.matches;
	// Before the plaza's own context, so that the probe's is gone by then.
	const caveat = hasPerformanceCaveat(options.window.document);
	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		powerPreference: 'high-performance',
	});
	const canvas = renderer.domElement;
	const page = options.window.document;
	// The canvas, on the host, or while the picture moves between the host's shapes, round its way
	// (frameMove.ts); and over it, where the picture shows, which holds the names and the bubbles and
	// takes the presses. Neither cuts what it holds: the canvas never draws outside the picture.
	const stage = page.createElement('div');
	const view = page.createElement('div');
	const scene = new THREE.Scene();
	let stopWalking: (() => void) | undefined;
	let stopHiding: (() => void) | undefined;
	let removeLabels: (() => void) | undefined;
	let removeBubbles: (() => void) | undefined;
	let removeRing: (() => void) | undefined;
	// The ball, once its piece has come.
	let ball: Ball | undefined;
	// The stunts, once their piece has come.
	let stunts: Stunts | undefined;
	// The entrances of Partydita's team, once their piece has come.
	let entrances: Entrances | undefined;
	let season: PlazaSeason | null = null;
	let dresser: Dresser<DressingId> | undefined;
	// While the context is lost, three.js draws nothing, and once it's restored, it builds its GPU
	// state again. Lost for good, the plaza only says so.
	const lost = createListeners<void>();
	let lostForGood = false;
	const stopWatching = watchContextLoss(
		{ canvas, document: options.window.document, timers: options.window },
		() => {
			lostForGood = true;
			lost.emit();
		},
	);
	let disposed = false;
	const free = (): void => {
		disposed = true;
		ball?.dispose();
		// Before the scene, so that what it has on is freed apart from what the scene shares.
		dresser?.dispose();
		stopWalking?.();
		stopHiding?.();
		removeLabels?.();
		removeBubbles?.();
		removeRing?.();
		season?.dispose();
		// Before the context is let go below, which the watch would take for a loss.
		stopWatching();
		lost.clear();
		disposeScene(scene);
		renderer.dispose();
		renderer.forceContextLoss();
		stage.remove();
		host.style.removeProperty(FRAME_PROPERTY);
	};
	try {
		const software = caveat || isSoftwareRenderer(rendererName(renderer.getContext()));
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFShadowMap;
		Object.assign(stage.style, { position: 'absolute', pointerEvents: 'none', ...WHOLE });
		Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
		Object.assign(view.style, {
			position: 'absolute',
			pointerEvents: 'auto',
			// A quick second tap walks again, rather than zoom the page. Two fingers still zoom it, and
			// one finger's drag steers, keeping the page from scrolling itself (input/pointer.ts).
			touchAction: 'manipulation',
			...WHOLE,
		});
		stage.append(canvas, view);
		// The plaza is built in slices, with the page taking turns between them, so that a slow phone
		// isn't held for a second or more. Its canvas goes on the page only with its first frame.
		const slices = createSlices({ now: () => performance.now(), nextTask: browserNextTask });

		const root = new THREE.Group();
		scene.add(root);
		const tickers: Ticker[] = [];
		const kit: SceneKit = {
			materials: createMaterials(),
			textures: createSharedTextures(),
			outline: createOutline(),
			retess: createRetess(),
			onFrame: (ticker) => tickers.push(ticker),
			reducedMotion,
		};
		const world = await buildWorld(kit, scene, root, slices.pause);
		// What the plaza view shows from the start comes as the rest is built, and the first frame
		// waits for it (below): the facades' and the logo's textures, and the ball's code. A ball that
		// fails to come is said once, where it's put in the plaza, rather than as unhandled meanwhile.
		const textures = loadLateTextures(world, () => !disposed);
		const ballCode = import('./ball/ball');
		void ballCode.catch(() => undefined);
		await slices.pause();
		// The season's pieces, which start as the rest is built, once the tier is set, and the ground
		// they take up, which the avatars keep off from the start.
		const now = options.now;
		season = now
			? createSeason({
					now,
					setGround: (ground) => avatars.grid.setExtra(ground),
					load: async () =>
						(await import('./seasons/dress')).createDress({
							kit,
							scene,
							parent: root,
							sky: world.sky,
							pause: slices.pause,
						}),
					settle: () => quality.settle(),
				})
			: null;
		const avatars = buildAvatars(
			kit,
			root,
			options.walkers ?? 0,
			() => options.sharedNow?.() ?? Date.now(),
			season?.ground(),
			options.walkersWait,
		);
		const player = avatars.crowd.avatars[LOCAL_PLAYER];
		if (!player) throw new Error('The plaza has no player');
		const quality = createQuality({
			first: firstTier(options.device ?? 'mobile', software),
			setting: options.quality ?? 'auto',
			screenRatio: window.devicePixelRatio || 1,
		});
		const table = tableOf('games');
		const dressing = createDresser({
			load: (id: DressingId) => DRESSINGS[id](),
			build: (data) => buildDressing(data, kit, table.seats, slices.pause),
			show: (dressed) => showDressing(dressed, root),
			drop: (dressed) => dropDressing(dressed, scene),
			fit: fitDressing,
			showPlain: (shown) => {
				world.plain.visible = shown;
			},
			setMood: world.setMood,
			tier: TIERS[quality.rung.tier],
			reducedMotion,
			// Why, for whoever tests on a device: it holds nothing about the player.
			warn: (message, error) => console.warn(message, error),
		});
		dresser = dressing;
		kit.onFrame((dt, time) => dressing.step(dt, time));
		const tiers = createTierSwitch({ scene, sun: world.sun, avatars, dressing });
		const tooSlow = createListeners<void>();
		// The piñata, once its chunk has come, and what the room said of it last.
		let pinata: BuiltPinata | null = null;
		let pinataView: PinataView | null = null;
		let tier: Tier | undefined;
		/** Puts the quality's tier on the scene, if it changed. Its resolution goes with a resize. */
		const applyTier = (): void => {
			if (quality.rung.tier === tier) return;
			tier = quality.rung.tier;
			tiers.apply(TIERS[tier]);
			ball?.setTier(TIERS[tier]);
			stunts?.setTier(tier);
			entrances?.setTier(tier);
			pinata?.setTier(tier);
			season?.setTier(tier);
			// For whoever looks at the page, such as the CSP check or a tester: the tier it draws at.
			canvas.dataset.tier = tier;
		};
		applyTier();
		// Its pieces are built in slices, as the plaza is, and drawn with the plaza's own programs.
		season?.start();
		const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
		const clock = createClock();
		const meter = createFrameMeter();
		const follow = createFollowCamera();
		// How many pixels at the top and at the foot of the host the page covers, which the plaza view
		// keeps the player between, and the box over a sheet the table and its names under; and at its
		// left, which the plaza view keeps the player clear of. Taken as shares of the host's height,
		// or its width, on each frame, as the host resizes.
		let topInset = 0;
		let bottomInset = 0;
		let leftInset = 0;
		const cover = (): number => topInset / height;
		const foot = (): number => bottomInset / height;
		const side = (): number => leftInset / width;
		// How many pixels at the foot of the wide strip the page covers, which the strip frames those
		// seated over: of a picture as wide as it is now, which a phone's strip keeps as the host grows
		// to the whole screen or shrinks back.
		let stripFoot = 0;
		// And at its top, which the names over those seated keep under.
		let stripTop = 0;
		// The strip as the client lays it out: the host's own box, as it last was the strip at a table.
		// The host takes each new shape at once, and its picture moves there: the strip's view frames
		// for this, whatever shape the picture has on its way.
		let stripHome: { width: number; height: number } | undefined;
		// How many of the host's pixels each of the interface's takes, which the names are set at.
		let interfaceScale = 1;
		// Whether the camera is asked to be in close on the player, and how many pixels at the host's
		// right it keeps them clear of: the last it was told, so that the move back sets off from where
		// the close-up framed them.
		let onPlayer = false;
		let rightInset = 0;
		// The plaza view: where the follow camera looks on this frame, framed for the canvas's shape
		// now. The director moves from it and back to it while it goes on following the player, so
		// a move starts and ends wherever that is.
		let plazaShot: Shot | undefined;
		const plazaView: View = (aspect) =>
			(plazaShot ??= follow.update(0, player, aspect, cover(), foot(), side()));
		const director = createDirector(plazaView, () => options.reducedMotion ?? motion.matches);
		const playerClose = playerView(
			() => ({ x: player.x, y: player.height.value, z: player.z }),
			() => ({ top: cover(), bottom: foot(), right: rightInset / width }),
		);
		// The members, created below, are asked only once the player sits somewhere.
		const visit = createTableVisit(
			avatars.crowd,
			director,
			TABLES,
			plazaView,
			(avatar) => members.givesUpSeat(avatar),
			() => ({ height, top: topInset, scale: interfaceScale }),
			() => ({
				width,
				top: stripTop,
				foot: stripFoot,
				scale: interfaceScale,
				...(stripHome ? { home: stripHome } : {}),
			}),
		);
		const nearTable = createListeners<TableId | null>();
		const tableTaps = createListeners<TableId>();
		const nearPinata = createListeners<boolean>();
		const pinataTaps = createListeners<void>();
		let nearIt = false;
		let walkingOn = true;
		// Unless the client covers the plaza, and never at a table.
		const walksNow = (): boolean => walkingOn && visit.table === null;
		const ring = createDragRing(host, reducedMotion);
		removeRing = ring.dispose;
		const marker = buildMarker(kit, root);
		// A tap on the piñata swings at it from within reach, and from further away walks the player
		// there, rather than to the ground behind it.
		const pinataTarget: TapTarget = (raycaster) => {
			if (pinata === null || !pinata.pick(raycaster.ray)) return false;
			if (nearIt) pinataTaps.emit();
			else {
				const goal = avatars.crowd.walkTo(LOCAL_PLAYER, PINATA.x, PINATA.z);
				marker.show(goal.x, goal.z);
			}
			return true;
		};
		const walking = createWalking({
			window: options.window,
			// Where the picture shows: within it, a tap lands where the camera frames it.
			canvas: view,
			camera,
			crowd: avatars.crowd,
			marker,
			ring,
			// A tap on the ball kicks it, or walks to it; one on a table opens it; and none also walks to
			// the ground behind it.
			targets: [
				(raycaster) => ball?.tap(raycaster) ?? false,
				tableTarget(pickBoxes(TABLES), tableTaps.emit),
				pinataTarget,
			],
			followStep: avatars.grid.cell,
			walks: walksNow,
		});
		stopWalking = walking.dispose;
		const walks = createListeners<Walk>();
		const report = createWalkReport(avatars.crowd, LOCAL_PLAYER, TABLES, walks.emit);
		const kicks = createListeners<BallKick>();
		// The ball's last kick it was told of, and when that began on performance.now()'s clock, for
		// the ball once it comes.
		let rolled: { readonly kick: BallKick | null; readonly startedAt: number } = {
			kick: null,
			startedAt: 0,
		};
		const members = createMembers({
			avatars,
			grid: avatars.grid,
			tables: TABLES,
			entrance: PLAYER_START,
			now: () => performance.now() / 1000,
		});
		// The player's id in the room, which the strip's cues name them by.
		let playerId: string | null = null;
		// The room's order, which says who steps aside.
		let order: readonly string[] = [];
		const rankPlayer = (): void => {
			const place = playerId === null ? -1 : order.indexOf(playerId);
			avatars.crowd.rank(LOCAL_PLAYER, place < 0 ? Number.POSITIVE_INFINITY : place);
		};
		stopHiding = stopWhenHidden({
			page,
			window: options.window,
			crowd: avatars.crowd,
			player: LOCAL_PLAYER,
			report,
			walks: () => visit.table === null,
		});
		// Where the camera stands, which whoever stands out turns to: set as it's aimed.
		const eye = { x: 0, z: 0 };
		/** The avatar of the room's `id` in the crowd, a member's or the player's, if there's one. */
		const avatarOf = (id: string): number | undefined =>
			members.avatarOf(id) ?? (id === playerId ? LOCAL_PLAYER : undefined);
		const cues = createCues({
			crowd: avatars.crowd,
			feel: (ids, mood) => avatars.feel(ids, mood),
			avatarOf,
			eye,
			reducedMotion,
		});
		// The game's cues, and whom the camera moves in on, who stands out over them meanwhile.
		let gameCues: StripCues = NO_CUES;
		let closeUpOn: string | null = null;
		const holdCues = (): void =>
			cues.set(closeUpOn === null ? gameCues : { ...gameCues, turn: closeUpOn });
		/**
		 * Where the room's `id` is drawn, on the ground with how high they're lifted, if they're here:
		 * where they stand, or where a stunt flings them.
		 */
		const whereIs = (id: string): { x: number; y: number; z: number } | null => {
			const avatar = avatarOf(id);
			const found = avatar === undefined ? undefined : avatars.crowd.find(avatar);
			if (!found) return null;
			const drawn = avatars.poseOf(found.id);
			return drawn
				? { x: drawn.x, y: drawn.y, z: drawn.z }
				: { x: found.x, y: found.height.value, z: found.z };
		};
		const testRoom = options.testMembers?.length
			? createTestRoom({
					members,
					names: options.testMembers,
					tables: TABLES,
					taken: (seat) => avatars.crowd.avatars.some((a) => a.seat === seat),
				})
			: null;
		// Only the members drawn have their name shown, over wherever they are. In close on someone at
		// a table, only theirs: the moment is about them, and the names over their neighbours would
		// fall by their face. Otherwise, the names of those seated, and at a table everyone's, are
		// placed so that none covers another, a seated one's hung from their seat, so that it holds
		// still as they sway or rise on their turn.
		const labels = createLabels(view, reducedMotion, (show) => {
			const inClose = visit.table !== null && closeUpOn !== null;
			const focus = closeUpOn === null ? undefined : avatarOf(closeUpOn);
			members.each(({ avatar, name, mark, icon, away }) => {
				const a = avatars.crowd.find(avatar);
				if (!a || !avatars.drawn(avatar) || (inClose && avatar !== focus)) return;
				const seat = !inClose && a.seat && a.sit.value > 0.5 ? a.seat : null;
				const stack = !inClose && (seat !== null || visit.table !== null);
				// Where they're drawn, a stunt included.
				const drawn = avatars.poseOf(avatar) ?? { x: a.x, y: a.height.value, z: a.z };
				if (seat)
					show(avatar, name, away, seat.x, seat.height + NAME_HEIGHT, seat.z, stack, mark, icon);
				else show(avatar, name, away, drawn.x, drawn.y + NAME_HEIGHT, drawn.z, stack, mark, icon);
			});
		});
		removeLabels = labels.dispose;
		// Each phrase over whoever said it, where they're drawn: over their name, where one hangs, and
		// from their seat, as their name is, once they sit.
		const bubbles = createBubbles(view, reducedMotion);
		removeBubbles = bubbles.dispose;
		const bubbleAnchor = (id: string): BubbleAnchor | null => {
			const avatar = avatarOf(id);
			const a = avatar === undefined ? undefined : avatars.crowd.find(avatar);
			if (avatar === undefined || !a || !avatars.drawn(avatar)) return null;
			const inClose = visit.table !== null && closeUpOn !== null;
			const named = members.avatarOf(id) !== undefined && (!inClose || id === closeUpOn);
			const band = visit.table !== null && visit.shape.kind === 'band';
			const under = named ? nameTall(band ? BAND_NAME_SIZE : NAME_SIZE) * interfaceScale : 0;
			const seat = a.seat && a.sit.value > 0.5 ? a.seat : null;
			const drawn = avatars.poseOf(avatar) ?? { x: a.x, y: a.height.value, z: a.z };
			return seat
				? { x: seat.x, y: seat.height + NAME_HEIGHT, z: seat.z, under }
				: { x: drawn.x, y: drawn.y + NAME_HEIGHT, z: drawn.z, under };
		};
		// Whether the camera frames a table: the player's, or one it looks at from the plaza.
		const atATable = (): boolean => visit.table !== null || visit.framed !== null;
		// Capped once the camera has arrived at a table, framing those seated there: its moves play
		// on every refresh, as the picture's move between the host's shapes does.
		const pacer = createPacer(
			CAP_FPS[options.device ?? 'mobile'],
			() => atATable() && director.settled && visit.settled && !framed.moving,
		);

		/**
		 * Where the names at a table show: the whole picture, but in the box over a sheet, under what
		 * covers its top, as the camera keeps them. On the band, they're set at its size.
		 */
		const nameArea = (): NameArea => ({
			left: 0,
			right: width,
			top: visit.covered,
			band: visit.table !== null && visit.shape.kind === 'band',
		});

		let near: TableId | null = null;
		// The avatars' detail is picked again for a new size, or for a camera that has arrived.
		let reframe = true;
		// Whether anyone may be set aside for the close-up on the player.
		let settingAside = false;
		if (season) {
			const dressed = season;
			kit.onFrame((dt, time) => dressed.step(dt, time));
		}
		// Registered after the world's and the avatars', so it sees where everyone is this frame.
		kit.onFrame((dt) => {
			// Framed for the host's new shape while the camera moves back to it from a table with the
			// picture: refit to each shape on the way, it turned round halfway (director.ts).
			// Otherwise for the picture's own: as sitting down sets off from it, as framed on the
			// screen, or as a box over a sheet grows.
			const toPlaza = crossing && !director.settled && director.view === plazaView;
			const aspect = framed.moving && toPlaza ? hostAspect : width / height;
			plazaShot = follow.update(dt, player, aspect, cover(), foot(), side());
			const moving = !director.settled || !visit.settled;
			visit.step(dt);
			if (paced && (director.view !== paced.view || director.settled)) paced = undefined;
			if (!paced) director.step(dt);
			else if (framed.moving) {
				paced.moving = true;
				director.pace(moveClock.progress());
			} else if (paced.moving || ++paced.waited > PACE_WAIT) {
				// Arrived with the picture, or the picture never set off: on its own blend from here.
				if (paced.moving) director.pace(1);
				paced = undefined;
			}
			if (moving && director.settled && visit.settled) reframe = true;
			const next = tableNear(TABLES, player.x, player.z);
			if (next !== near) {
				near = next;
				nearTable.emit(near);
			}
			const reaches = pinata !== null && visit.table === null && pinata.near(player.x, player.z);
			if (reaches !== nearIt) {
				nearIt = reaches;
				nearPinata.emit(nearIt);
			}
			// While the camera is in close on the player, or on its way there, whoever stands before
			// them in its way, or near it, steps aside, as they come and go; and all come back as it
			// moves out. So does whoever
			// stands, not sat down, before whom it's in close on at a table, between them and the camera.
			const close = director.view === playerClose;
			const atTable = visit.table !== null && closeUpOn !== null ? whereIs(closeUpOn) : null;
			const focus = closeUpOn === null ? undefined : avatarOf(closeUpOn);
			if (close || atTable || settingAside) {
				settingAside = close || atTable !== null;
				for (const a of avatars.crowd.avatars)
					avatars.setAside(
						a.id,
						close
							? standsBefore(player, a, eye)
							: atTable !== null && focus !== undefined && stepsAside(focus, atTable, a, eye),
					);
			}
		});

		// The picture's size, which the camera frames, the names show in and the covers are shares of.
		let width = 0;
		let height = 0;
		const buffer = createBufferHold(software);
		// On the CPU, a new drawing buffer holds the page for a tenth of a second or more, and drawing
		// at the whole screen's size costs each frame as much: a picture growing there stretches the
		// buffer it has, a little blurry, until the move ends.
		const moveClock = pageClock(view, options.move);
		const frames = createFrameMove(moveClock, software);
		// Where the plaza draws now: its canvas, and its picture within it.
		let framed: Framed = {
			canvas: { left: 0, top: 0, width: 1, height: 1 },
			frame: { left: 0, top: 0, width: 1, height: 1 },
			moving: false,
		};
		// The window's size as last seen: a new one is a resize, which the picture follows at once.
		let windowSize = '';
		// Whether the loop draws, once it's there: a picture not drawn has nothing to move.
		let drawing = (): boolean => false;
		// The canvas's size, in CSS pixels, its drawing buffer was made at: the canvas's own, or while
		// that buffer is held, stretched over it, the one before.
		let drawn = { width: 1, height: 1 };
		// The host's shape, width over height, which the picture has or moves to.
		let hostAspect = 1;
		// Whether the camera moves between the plaza and a table, the player sitting down from the
		// plaza or getting up, or at a table between the strip along the top and its band, until it
		// arrives: then it moves to its view as framed for the host's new shape (director.ts). A new
		// shape at a table between the strip and a computer's column refits both views instead.
		let crossing = false;
		// While the camera moves between the strip along the top and its band, the view it moves to,
		// on the page's clock rather than its own blend, as the picture moves to the host's new shape,
		// so that the two set off and arrive together: the camera held still until the picture sets
		// off, a few frames at most, then as far along its way as the picture is along its own. On its
		// own blend, which runs on after the picture has arrived, those seated moved back up the band
		// by a few pixels once it had.
		let paced: { view: View; waited: number; moving: boolean } | undefined;
		/**
		 * Follows the host's shape, the screen's density and the quality's resolution; says whether
		 * anything changed. The picture moves to a new shape on the views' move, or takes it at once,
		 * and the canvas round it takes a new size once a move (frameMove.ts), or as the window
		 * resizes, when `buffer` says, stretched meanwhile. The host is placed by its layout,
		 * whatever moves it, as it slides out of sight.
		 */
		const resize = (): boolean => {
			const box: Rect = {
				left: host.offsetLeft,
				top: host.offsetTop,
				width: Math.max(1, Math.round(host.clientWidth)),
				height: Math.max(1, Math.round(host.clientHeight)),
			};
			const seen = `${options.window.innerWidth}x${options.window.innerHeight}`;
			const cut = seen !== windowSize || !drawing() || (options.reducedMotion ?? motion.matches);
			windowSize = seen;
			hostAspect = box.width / box.height;
			if (visit.table !== null && visit.shape.kind === 'wide') {
				stripHome = { width: box.width, height: box.height };
			}
			const was = framed;
			framed = frames.at(box, cut);
			const { canvas: around, frame } = framed;
			placeIn(stage, around, box);
			placeIn(view, frame, around);
			if (sameRect(frame, box)) host.style.removeProperty(FRAME_PROPERTY);
			else {
				const inset = [
					frame.top - box.top,
					box.left + box.width - frame.left - frame.width,
					box.top + box.height - frame.top - frame.height,
					frame.left - box.left,
				];
				host.style.setProperty(FRAME_PROPERTY, inset.map((px) => `${px}px`).join(' '));
			}
			quality.fit(window.devicePixelRatio || 1);
			applyTier();
			const ratio = quality.rung.pixelRatio;
			const sized = frame.width !== width || frame.height !== height;
			if (sized) {
				width = frame.width;
				height = frame.height;
				world.sky.resize(width, height);
				kit.outline.scale.value = thickFor(height);
				plazaShot = undefined;
				reframe = true;
			}
			const made = buffer.due(
				{ width: around.width, height: around.height, ratio },
				performance.now(),
			);
			if (made) {
				renderer.setPixelRatio(ratio);
				renderer.setSize(around.width, around.height, false);
				drawn = { width: around.width, height: around.height };
			}
			// A new size draws at another pace for a moment, which says nothing of the device.
			if (sized || made) quality.settle();
			return sized || made || !sameRect(around, was.canvas);
		};
		/** Points the camera for this frame. */
		const aim = (): void => {
			const aspect = width / height;
			if (director.settled) crossing = false;
			// While the picture moves to the host's new shape between the plaza and a table, the
			// camera's move goes to its view as framed there.
			const toward = crossing && framed.moving ? hostAspect : aspect;
			applyShot(camera, director.shot(aspect, toward), aspect);
			eye.x = camera.position.x;
			eye.z = camera.position.z;
			if (reframe) {
				avatars.frame(camera, height);
				reframe = false;
			}
		};
		// The test build's film: where each one's mouth showed on the frame drawn, the player's and the
		// room's members', in the canvas's pixels, as the picture lies within it.
		const body = new THREE.Matrix4();
		const mouths = (): MouthSpot[] => {
			const spots: MouthSpot[] = [];
			const { canvas: around, frame } = framed;
			const add = (id: string, avatar: number): void => {
				const pose = avatars.drawn(avatar) ? avatars.poseOf(avatar) : undefined;
				const spot = pose && mouthSpot(id, bodyFrame(pose, body), camera, width, height);
				if (!spot) return;
				spots.push({
					...spot,
					x: spot.x + frame.left - around.left,
					y: spot.y + frame.top - around.top,
				});
			};
			if (playerId !== null) add(playerId, LOCAL_PLAYER);
			members.each(({ id, avatar }) => add(id, avatar));
			return spots;
		};
		const draw = (now: number): void => {
			const { dt, time } = clock.tick(now);
			walking.update();
			// The members' walks are played before the crowd moves, and the player's told after.
			testRoom?.step(dt);
			members.step(dt);
			cues.step(dt);
			for (const ticker of tickers) ticker(dt, time);
			report.update(dt);
			aim();
			// The picture, in its part of the canvas, counted from its foot as WebGL counts, as a share of
			// the drawing buffer, which may be stretched over it; and the rest cleared, in the host's own
			// color, as the host shows where nothing's drawn.
			const { canvas: around, frame } = framed;
			const across = drawn.width / around.width;
			const down = drawn.height / around.height;
			const left = (frame.left - around.left) * across;
			const bottom = (around.top + around.height - frame.top - frame.height) * down;
			const part = !sameRect(frame, around);
			renderer.setViewport(left, bottom, width * across, height * down);
			if (part) {
				renderer.setScissorTest(false);
				renderer.clear();
				renderer.setScissor(left, bottom, width * across, height * down);
				renderer.setScissorTest(true);
			}
			renderer.autoClear = !part;
			renderer.render(scene, camera);
			if (part) renderer.setScissorTest(false);
			const area = nameArea();
			labels.update(camera, width, height, dt, area);
			bubbles.update(camera, width, height, area, bubbleAnchor);
			if (options.testMouths) canvas.dataset.mouths = JSON.stringify(mouths());
			meter.record(now);
		};
		/**
		 * Tells the quality of a frame drawn by the loop. Only the plaza view, at full rate and with
		 * the camera at rest, says how the device keeps up: a table framed is capped, the close-up on
		 * the player draws less of the plaza, and a view on its way draws what it passes.
		 */
		const judge = (now: number): void => {
			if (atATable() || onPlayer || !director.settled || framed.moving) {
				quality.settle();
				return;
			}
			const verdict = quality.frame(now);
			if (verdict === 'step') applyTier();
			else if (verdict === 'tooSlow') tooSlow.emit();
		};

		/** Puts the ball, a piece of its own, in the plaza, rolling as it was last told. */
		const loadBall = async (): Promise<void> => {
			const { createBall } = await ballCode;
			if (disposed) return;
			const made = createBall({
				kit,
				window: options.window,
				crowd: avatars.crowd,
				player: LOCAL_PLAYER,
				ground: () => season?.ground() ?? [],
				walks: walksNow,
				walkTo: (x, z) => {
					const goal = avatars.crowd.walkTo(LOCAL_PLAYER, x, z);
					marker.show(goal.x, goal.z);
				},
				onKick: kicks.emit,
				now: () => performance.now(),
			});
			ball = made;
			made.setTier(TIERS[quality.rung.tier]);
			made.roll(rolled.kick, rolled.startedAt);
			// Its program compiled before it shows, rather than on the frame it first shows in.
			await renderer.compileAsync(made.object, camera, scene).catch(() => undefined);
			if (!disposed) root.add(made.object);
		};
		const ballIn = loadBall().catch((error: unknown) => {
			// The plaza goes on without it. Why, for whoever tests on a device: nothing about the player.
			if (!disposed) console.warn('The plaza could not load its ball:', error);
		});

		resize();
		aim();
		await slices.pause();
		// The first frame waits for what the plaza view shows from the start, so that nothing pops in
		// once the plaza shows, but no longer than FIRST_WAIT_MS: what comes later comes in then, as
		// it arrives. Each is said once it's in or has failed, and none of them rejects.
		await Promise.race([
			Promise.all([textures, ballIn, season?.ready()]),
			new Promise<void>((resolve) => options.window.setTimeout(resolve, FIRST_WAIT_MS)),
		]);
		// Compiled before the first frame, so the lights are set up before the first shadow pass:
		// otherwise three.js compiles the shadow programs twice. Every avatar part is shown for it,
		// so that a member who comes wearing one nobody wore yet stalls no frame.
		avatars.whileAllShown(() => renderer.compile(scene, camera));
		await slices.pause();
		// A program's first use reads back how its link went, which waits for whatever the graphics
		// card still has to draw: here, with nothing drawn yet, rather than on the first frame that
		// draws something out of the plaza view's sight, as at a table, where it held the page for
		// half a second when drawing on the CPU.
		for (const program of renderer.info.programs ?? []) program.getUniforms();
		await slices.pause();
		// Where nothing's drawn on the canvas, as the picture moves within it, the host's own color.
		const color = options.window.getComputedStyle(host).backgroundColor;
		if (color.startsWith('rgb(')) renderer.setClearColor(color);
		host.append(stage);
		draw(performance.now());
		await nextFrame();

		// A host that a transition resizes is followed in the frame itself, rather than drawn at the
		// old size and drawn again once the observer tells.
		const loop = createLoop(
			(now) => {
				resize();
				draw(now);
				judge(now);
			},
			browserScheduler,
			pacer,
		);
		drawing = () => loop.running;
		// Set when the canvas was resized, and so cleared, while the loop was stopped.
		let stale = false;
		// A resized canvas is cleared, so it's drawn again at once rather than show a blank frame.
		const observer = new ResizeObserver(() => {
			if (!resize()) return;
			if (loop.running) draw(performance.now());
			else stale = true;
		});
		observer.observe(host);
		// A hidden page draws nothing, and the frames that follow it say nothing of the device.
		const onVisibility = (): void => quality.settle();
		page.addEventListener('visibilitychange', onVisibility);
		loop.start();
		/** The test build's show's cast: the player, then the room's members, then the walkers. */
		const showCast = (): number[] => {
			const cast = [LOCAL_PLAYER];
			members.each(({ avatar }) => void cast.push(avatar));
			for (const a of avatars.crowd.avatars) if (a.wanders) cast.push(a.id);
			return cast.slice(0, SHOW_CAST);
		};
		/**
		 * Fetches the stunts, a piece of their own, and puts what they draw in the plaza: until then,
		 * a stunt asked for plays nothing.
		 */
		const loadStunts = async (): Promise<void> => {
			const { createStunts } = await import('./stunts/stunts');
			if (disposed) return;
			const made = createStunts({
				kit,
				avatars,
				ground: groundHeight,
				sound: options.sound,
				eye,
				tier: quality.rung.tier,
				// For whoever looks at the page, as for the tier: the stunts playing, by name.
				onChange: (names) => {
					if (names.length > 0) canvas.dataset.stunts = names.join(' ');
					else delete canvas.dataset.stunts;
				},
				grid: avatars.grid,
			});
			stunts = made;
			if (options.testStunts?.length) {
				// Each over before the next plays, a launch's run back too.
				const show = createShow(options.testStunts, (move) =>
					made.play(showCast(), move, Number.POSITIVE_INFINITY, { until: showTime(move) - 0.2 }),
				);
				kit.onFrame((dt) => show(dt));
			}
			// Nothing of it shows until a stunt plays, and it draws with programs the plaza has compiled
			// already: there's nothing to compile ahead.
			root.add(made.object);
		};
		void loadStunts().catch((error: unknown) => {
			// The plaza goes on without them. Why, for whoever tests on a device: nothing about the player.
			if (!disposed) console.warn('The plaza could not load its stunts:', error);
		});
		/**
		 * Fetches the entrances of Partydita's team, a piece of their own, and puts what they draw in
		 * the plaza: until then, an entrance asked for plays nothing.
		 */
		const loadEntrances = async (): Promise<void> => {
			const { createEntrances } = await import('./entrance/entrance');
			if (disposed) return;
			const made = createEntrances({
				kit,
				where: (id) => {
					const avatar = avatarOf(id);
					return avatar !== undefined && avatars.drawn(avatar) ? whereIs(id) : null;
				},
				sound: options.sound,
				tier: quality.rung.tier,
			});
			// Its beam's program compiled before it first shows, rather than on that frame: nothing
			// else may have drawn with it yet, as the dressings' beams.
			await renderer.compileAsync(made.object, camera, scene).catch(() => undefined);
			if (disposed) return;
			entrances = made;
			root.add(made.object);
		};
		void loadEntrances().catch((error: unknown) => {
			// The plaza goes on without them. Why, for whoever tests on a device: nothing about the player.
			if (!disposed) console.warn('The plaza could not load its entrances:', error);
		});
		// Once the textures are in, by the first frame or after it, and while uploading them may stall
		// a frame or two anyway, the programs of the other tiers are compiled, in the background where
		// the browser can.
		void textures.then(() => {
			if (disposed) return;
			if (warmsOtherTiers(software))
				tiers.warm(() =>
					avatars.whileAllShown(() => void renderer.compileAsync(scene, camera).catch(() => {})),
				);
			quality.settle();
		});

		/** For whoever looks at the page, as for the tier: the piñata drawn, its count or down. */
		const markPinata = (): void => {
			const view = pinata === null ? null : pinataView;
			if (view === null) delete canvas.dataset.pinata;
			else canvas.dataset.pinata = view.hanging ? `${view.hits}/${view.of}` : 'down';
		};
		let pinataComing = false;
		/** Fetches the piñata's chunk and builds it, once, then draws it as the room said last. */
		const loadPinata = (): void => {
			if (pinataComing) return;
			pinataComing = true;
			void import('./pinata/pinata').then(
				({ buildPinata }) => {
					if (disposed) return;
					pinata = buildPinata(kit, root, quality.rung.tier);
					pinata.set(pinataView);
					markPinata();
				},
				() => {
					// Asked for again with the next piñata the room hangs.
					pinataComing = false;
				},
			);
		};

		return {
			software,
			stats: () => {
				const now = performance.now();
				return {
					framesDrawn: meter.drawn,
					fps: meter.perSecond(now),
					refreshRate: pacer.refreshRate,
					tier: quality.rung.tier,
					pixelRatio: renderer.getPixelRatio(),
				};
			},
			start: () => {
				if (disposed || loop.running) return;
				if (stale) {
					stale = false;
					draw(performance.now());
				}
				loop.start();
			},
			stop: () => {
				loop.stop();
				clock.pause();
				quality.settle();
				// Nor does one under way go on where it was, once the plaza shows again.
				avatars.endGestures();
				stunts?.endAll();
				entrances?.end();
			},
			sitAt: (table, seat) => {
				crossing = visit.table === null;
				visit.sitAt(table, seat);
				// Told now rather than after the camera's first step: whoever sits there once told, as
				// the room's bots at the host's table, is seated by then, which frames them at once.
				report.tellNow();
			},
			setStripShape: (shape) => {
				const was = visit.shape;
				const view = director.view;
				visit.setShape(shape);
				// Only where the camera moves to the new strip's view: in close for the round's moment,
				// it stays, and comes back to it as the moment ends.
				if (director.view !== view && framesAhead(was, shape) && !director.settled) {
					crossing = true;
					paced = { view: director.view, waited: 0, moving: false };
				}
			},
			setStripFoot: (pixels) => {
				stripFoot = pixels;
			},
			setStripTop: (pixels) => {
				stripTop = pixels;
			},
			seatsFromLeft: (table) => seatsFromLeft(tableOf(table)),
			standUp: () => {
				crossing = visit.table !== null;
				visit.standUp();
			},
			frameTable: (table) => visit.frameTable(table),
			changeSeat: () => visit.changeSeat(),
			onWalk: (listener) => {
				listener(report.now());
				return walks.add(listener);
			},
			setPlayer: (who) => {
				playerId = who?.id ?? null;
				rankPlayer();
				avatars.redress(LOCAL_PLAYER, who ? designFor(who.id, who.character) : PLAYER);
			},
			setMember: (id, member) => members.set(id, member),
			moveMember: (id, walk, since) => members.move(id, walk, since),
			removeMember: (id) => members.remove(id),
			setOrder: (ids) => {
				order = ids;
				members.order(ids);
				rankPlayer();
			},
			setCues: (next) => {
				gameCues = next;
				holdCues();
			},
			react: (ids, reaction) => cues.react(ids, reaction),
			gesture: (id, gesture) => {
				// A gesture is of its moment: while the plaza is stopped, as hidden, its clock stands
				// still, and one played then would show minutes later as if new.
				if (!loop.running) return;
				const avatar = avatarOf(id);
				if (avatar !== undefined) avatars.gesture(avatar, gesture);
			},
			say: (id, text) => bubbles.say(id, text),
			stunt: (stunt, within = REACTION_SECONDS, until) => {
				const move = stuntMove(stunt);
				// A stunt is of its moment, as a gesture is.
				if (move === null || stunts === undefined || !loop.running) return () => {};
				const cast = stunt.ids.flatMap((id) => {
					const avatar = avatarOf(id);
					return avatar === undefined ? [] : [avatar];
				});
				if (cast.length === 0) return () => {};
				// A launch plays to the side the close-up looks at each from, at the table they're at, so
				// that it shows them, not the fountain: from where the crowd has them, the same on every
				// screen.
				const shownTo = (avatar: number): number | null => {
					const a = avatars.crowd.find(avatar);
					const table = a ? tableNear(TABLES, a.x, a.z) : null;
					return a && table
						? closeUpFacing(tableOf(table), { x: a.x, y: a.height.value, z: a.z })
						: null;
				};
				// Those at the table of one alone with the crickets turn to stare at them: everyone
				// else seated at it, as the crowd seats them, the same on every screen.
				const onlookers = (avatar: number): number[] => {
					const seat = avatars.crowd.find(avatar)?.seat;
					const table = seat ? TABLES.find((t) => t.seats.includes(seat)) : undefined;
					if (!table) return [];
					return avatars.crowd.avatars
						.filter((a) => a.id !== avatar && a.seat !== null && table.seats.includes(a.seat))
						.map((a) => a.id);
				};
				// Over by `until`, what a moment shows of it too, as a stunt asked as news with a deadline.
				const shown = until === undefined ? within : Math.min(within, until);
				return stunts.play(cast, move, shown, {
					...(move.stunt === 'launched' ? { shownTo } : {}),
					...(move.stunt === 'crickets' ? { onlookers } : {}),
					...(until === undefined ? {} : { until }),
				});
			},
			endReactions: () => {
				cues.endReactions();
				stunts?.endAll();
			},
			closeUp: (id) => {
				closeUpOn = id;
				holdCues();
				const at = visit.table;
				if (at === null) return;
				const view = id === null ? null : closeUpView(tableOf(at), () => whereIs(id));
				visit.closeUp(view, width / height);
			},
			watchNearTable: (listener) => {
				listener(near);
				return nearTable.add(listener);
			},
			onTableTap: (listener) => tableTaps.add(listener),
			onLost: (listener) => {
				if (!lostForGood) return lost.add(listener);
				listener();
				return () => {};
			},
			setQuality: (setting) => {
				quality.set(setting);
				applyTier();
			},
			capTier: (cap) => {
				quality.cap(cap);
				applyTier();
			},
			onTooSlow: (listener) => tooSlow.add(listener),
			setWalking: (on) => {
				walkingOn = on;
				// A walk a tap set off stops too: nothing walks the player behind what covers the
				// plaza. At a table, the walk is to its seat, which goes on.
				if (!on && visit.table === null) avatars.crowd.stop(LOCAL_PLAYER);
			},
			setTopInset: (pixels) => {
				topInset = pixels;
			},
			setBottomInset: (pixels) => {
				bottomInset = pixels;
			},
			setLeftInset: (pixels) => {
				leftInset = pixels;
			},
			setInterfaceScale: (scale) => {
				interfaceScale = scale;
				labels.setScale(scale);
				bubbles.setScale(scale);
			},
			rollBall: (kick, since = 0) => {
				const after = Number.isFinite(since) ? Math.max(0, since) : 0;
				rolled = { kick, startedAt: performance.now() - after * 1000 };
				ball?.roll(rolled.kick, rolled.startedAt);
			},
			onKick: (listener) => kicks.add(listener),
			dress: (id) => dressing.dress(id),
			lookAtPlayer: (right) => {
				if (right !== null) rightInset = right;
				const on = right !== null;
				if (on === onPlayer) return;
				onPlayer = on;
				if (on) avatars.crowd.face(LOCAL_PLAYER, TO_CAMERA);
				visit.closeUpAway(on ? playerClose : null);
			},
			setPinata: (view, by) => {
				pinataView = view;
				if (pinata === null) {
					if (view !== null) loadPinata();
					return;
				}
				// A hit is of its moment, as a gesture is.
				const hit = by === undefined || !loop.running ? undefined : { from: whereIs(by) };
				pinata.set(view, hit);
				markPinata();
			},
			watchNearPinata: (listener) => {
				listener(nearIt);
				return nearPinata.add(listener);
			},
			onPinataTap: (listener) => pinataTaps.add(listener),
			entrance: (id) => {
				// Of its moment, as a gesture is; and at a table, its strip frames the table.
				if (entrances === undefined || !loop.running || visit.table !== null) return false;
				if (avatarOf(id) === undefined) return false;
				return entrances.play(id);
			},
			dispose: () => {
				if (disposed) return;
				loop.stop();
				observer.disconnect();
				page.removeEventListener('visibilitychange', onVisibility);
				nearTable.clear();
				tableTaps.clear();
				nearPinata.clear();
				pinataTaps.clear();
				tooSlow.clear();
				walks.clear();
				kicks.clear();
				free();
			},
		};
	} catch (error) {
		free();
		throw error;
	}
}
