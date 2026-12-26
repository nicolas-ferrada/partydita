<script lang="ts">
	// The first screen, the page's splash under it as its look, with nothing to press over it but
	// the sign-in's way on where it stopped: screen readers hear the app's name, that it connects to
	// the platform while it gets ready there, or couldn't, and that the plaza loads. The plaza loads
	// behind it, and once it draws, it fills the screen with its controls over it, each on a surface
	// of its own, with nothing else over it but the notices. At the top, in a room, the room's chip,
	// with its code and how many are in it, and on a computer the faces of the first few, which
	// opens the room's panel, the one way there, the chip's shape holding its place while the room
	// comes; or where home couldn't come, the Daily Trivia's chip in its place; and while streamer
	// mode is on, its chip beside them,
	// which opens its sheet, the mode's switch and the games' for the secret card; and the gear,
	// alone at the other end, which opens the settings menu, with the language, the sound, the
	// graphics, the interface's size and, wherever the player is signed in, streamer mode, and at
	// its foot the build's version and commit, so that a tester names what they ran. At the foot,
	// within the screen's safe area, the bar: Invite, Play and Profile, which hides at a table and
	// under anything over the plaza; on a computer, the dock at the bottom left with Invite and
	// Profile, and Play at the bottom right with a key's hint while the keyboard or a controller is
	// in use, which stay in view under a panel or a question, out of reach. Invite, where the player
	// may invite, as the room's panel's, invites friends to the room at once, the platform's own way,
	// waiting out of reach while the room isn't there, and a note among the notices says how it went
	// where the platform doesn't; from a public room, to the player's own room, which it takes them
	// to, waiting out of reach while that room comes, and with a game running, once the game ends,
	// which a notice says meanwhile. Friends, the room's panel from the room's chip, or where home
	// couldn't come, why, with the ways into a room, in a sheet, opens by itself where they say what
	// the player has to see. Play sits the player at their room's table from anywhere in the plaza,
	// as a tap on it does, at once while the room is still on its way, which the table's panel says,
	// going home again meanwhile where home couldn't come, with a tip over it until the player first
	// sits on the device. Profile opens "Your profile", as the player's own row in the room's panel
	// does. Where home couldn't come, the Daily Trivia's chip at the top opens its screen, which
	// covers everything as "Your profile" does, its
	// code coming as it first opens. The 3D plaza's camera keeps the player between the controls at
	// the top, with their notices, and the bar or the dock at the foot, as they change, and on a
	// computer, clear of the entry's card at the left; and while Emotes, "Your profile" or the Shop
	// shows there, it comes in close on the player at the left of its panel, which then lets the plaza
	// show unshaded, and the
	// plaza dresses the player in each pick before it's saved, and plays each gesture picked on them,
	// wherever it draws them. On a
	// phone held upright, a sheet over the plaza pushes it, 3D or 2D, into a framed box above it, the
	// 3D one's camera on the table and who sits there, or in close on the player under those three,
	// and it grows back as the sheet closes; the box
	// steps out of sight while the phone's keyboard covers part of the page. At a table, the plaza
	// shrinks to a strip along the top, and the table's panel takes the rest under it, its top
	// corners rounded, and the strip further to a
	// slim band while the game there needs the screen's height or the player types in it; or on a
	// computer, the plaza shrinks to a column at the left, and the table's panel takes the rest
	// beside it; or the plaza hides, and the table's panel takes the screen. Where the 3D plaza
	// can't draw, is turned off or hid itself for being too slow, the 2D one fills the screen
	// instead, with the same controls over it, and a table's panel all of it. The settings and
	// streamer mode's sheet cover everything but that box. Where the 3D plaza draws without the
	// graphics card, a notice under the chip and the gear says how to turn hardware acceleration on,
	// once. Once a newer version is out, a notice there says so in the plaza, never at a table.
	// Where the platform
	// signs a player in on an entry and there's no session, the entry, a sheet that stays until
	// they're in, sits over the plaza under the gear, which holds still behind it: on a computer, a
	// title screen's card at the left, the plaza alive at its right; its "Play" sits the player at the
	// table of the public room it starts them in, and its way with friends takes the
	// player to their own room, where Friends opens on Invite. Where the platform
	// signs the player in by itself, a notice says how it goes until they're in, and "Before you
	// play" sits over the plaza as the entry does while the sign-in waits for the terms. Where a provider's sign-in takes the whole page there and
	// back, the page that comes back says the same while it picks up the session, or waits for the
	// terms, and the entry shows why it failed; where the page goes on to the account screen once
	// the player is in, the entry says so over the providers' buttons, and after the player deleted
	// their account, it says it's done. "Your profile" covers everything under the maintenance
	// screen, as the settings menu does, its code coming as it first opens; the Shop shows in its
	// place, and its "Edit your account"
	// opens the account screen over it, which covers everything under the maintenance screen the
	// same way, and shows why a sign-in that came back to it failed, and closing that comes back to
	// the profile. A signed-in session that doesn't carry the current terms gets "Before you play"
	// once the start is over, and after "Not now" a note under the gear shows them again. Once the
	// player may play, they're always in a room, their own or the Activity's unless a link names
	// another: Friends shows it and who's in it, under why the player was taken home to it where they
	// didn't choose to come, or where home couldn't come, why, with "Try again" and a room's code,
	// its code coming once the player is in a room or opens Friends,
	// with the Daily Trivia's card while the room waits for players, its screen covering the room,
	// which goes on under it, and "Leave", where it goes anywhere new, which asks first in a dialog
	// that covers everything as the settings menu does, and offers watching from the audience instead,
	// and takes the player home, Friends closing behind it; "Join with a code", whose room takes the
	// player there in one step, Friends closing behind it too, asking first in a dialog that covers
	// everything the same way where someone else is in the room they'd leave, as a private room's ways
	// to a public room ask too; a member's menu, from their
	// row, with their card, its code coming with the room's panel; and the host's list of the room's
	// audience, from its count, its code coming once the player hosts a room; which cover everything
	// the same way, Friends included.
	// A room that put the player in its audience shows them its card, and its "Leave" leaves at once.
	// In a room, the 3D plaza draws its members and sends the player's walks, and the 2D one lists
	// who's there, at which table, and the game running. The 3D plaza's table dresses for the game
	// the room picked or plays, and stands plain at the choice. For one of the room's members, Emotes,
	// in the bar, the dock or among the table's buttons, opens the gestures and quick phrases in a
	// sheet, which covers everything as the sound menu does: a pick closes it, plays on the player's
	// avatar at once and goes to the room, whose others' play on theirs, a phrase in a bubble over
	// them, in the player's language, and by their name in the 2D plaza; a gesture the player doesn't
	// own opens the Shop over the sheet instead, on that gesture, its code coming as it first opens,
	// and its Back, Escape and B go back to the sheet, the focus on that gesture. The ball the room shares
	// rolls in the 3D plaza, where the player kicks it, and nowhere else. While the room takes more than a moment to
	// reconnect, a quiet note under the chip and the gear says so, in the plaza. As the room's host
	// changes, a notice says who hosts it now for a few seconds, among the notices in the plaza, and
	// over the game's screen or the table's panel at a table, which screen readers hear once,
	// wherever it shows. As one of Partydita's team first comes into the room, a notice says so the
	// same way, with their entrance in the 3D plaza where it draws it, and elsewhere confetti over
	// the screen, a chunk of its own, fetched as it first falls. As the room goes live with the player
	// in it, a notice there says who streams, until "Got it", and waits for the plaza at a table,
	// where the game's screen marks the
	// room as live. Turning streamer mode off where it would end the room's stream with someone
	// watching, and bring them in, asks first in a dialog over the switch, the settings or the
	// camera's sheet waiting behind it; and as a stream ends, a notice tells those it brings in from
	// the audience for a few seconds, where the host's does and as screen readers hear it. While the player streams there, "Your profile" leaves out who they played with.
	// While a game this app has runs, its screen takes the place of its table's panel, and its
	// speaker opens the sound menu, which covers everything as the settings menu does. Where the room
	// names a game this app doesn't have, running or picked, a notice in the plaza, and on the table's
	// panel, says so with the platform's way to a version that has it, its button taking the focus
	// as the notice first comes within reach. The end-of-round moment a game asks for grows the plaza
	// to the whole screen and back, pushing the game's panel out of its way, or shows as a card.
	// While the server is in maintenance, its screen covers everything. Where the platform couldn't
	// get ready, as a Discord Activity whose handshake never came, its error covers everything, the
	// maintenance screen too, with the platform's way out. Where the stay in a room stopped and won't
	// open it again by itself, as where the player opened the room on another device, a pause covers
	// everything but those two, the room still behind it as it last was, the plaza's members and the
	// table's state, with why, the press that opens the room again, and "Leave" where it goes
	// anywhere; Back doesn't put it away.
	// Once the plaza shows, 3D or 2D, the characters' portraits render, in 3D where the 3D plaza drew
	// on the graphics card, and flat elsewhere. After a game, a card at the top says for a few
	// seconds what it gave the player and who else went up a level, over everything but the menus,
	// the dialogs and the maintenance screen. In a public room, the settings offer a public room in the
	// language picked, under the picker, while it isn't the room's, and the room's panel a public room
	// in each other language and the player's own room.
	// From the room's audience, the game takes the screen as with the plaza hidden, with no strip and
	// the plaza drawing nothing, and in the plaza, "Watch the game" in the room's panel goes back to it.
	// A game's "Share" opens the dialog that shares its result as an image, over the game, which covers
	// everything as "Your profile" does, its code coming as it first opens.
	// A controller's A on a link to a new tab that the browser won't open from it shows the link's
	// address in a dialog over the screen it was on, under the maintenance screen.
	import {
		localeTag,
		type InviteOutcome,
		type Platform,
		type Session,
		type VersionCheck,
	} from '@partydita/core';
	import type { Readable } from '@partydita/game-kit';
	import { WIDE_COLUMN_WIDTH } from '@partydita/game-kit/column';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import type { Plaza, TableId } from '@partydita/plaza';
	import { stayInRoom, type Arrival, type Character, type PlazaGesture } from '@partydita/protocol';
	import {
		borderHeight,
		Button,
		ChunkFailureNote,
		createSheetRoom,
		IconButton,
		inertWhile,
		Notice,
		provideSheetRoom,
		Sheet,
		Skeleton,
		swipeDown,
		Wait,
		type I18n,
		type SheetBox,
		type WithLaterTexts,
	} from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fromStore, toStore } from 'svelte/store';
	import type { AccountWay } from './accountReturn';
	import AccountScreen from './AccountScreen.svelte';
	import { characterCover } from './characterCamera';
	// Only its type: the list's code comes in a chunk of its own, never in the entry.
	import type AudienceListType from './AudienceList.svelte';
	import AudienceShape from './AudienceShape.svelte';
	import type { ActivitySignIn } from './activitySignIn';
	import BeforeYouPlay from './BeforeYouPlay.svelte';
	import BlockedLinkDialog from './BlockedLinkDialog.svelte';
	import type { BlockedLink } from './blockedLink';
	import type { CallReturn } from './callReturn';
	import CallReturnNotice from './CallReturnNotice.svelte';
	import { stillWhileCovered } from './coveredWalking';
	import type { DeletedNotice } from './deletedNotice';
	import Entry from './Entry.svelte';
	import { hasEntry, invitedRoom, showsEntry } from './entry';
	import Friends from './Friends.svelte';
	import type { FriendsStart } from './friendsStart';
	// The app's own Roboto, the page's type below and every game's.
	import './fonts/roboto.css';
	import type GameLobbyType from './gameHost/GameLobby.svelte';
	import GameScreen from './gameHost/GameScreen.svelte';
	import type { GameHost } from './gameHost/host';
	import type { LobbyLauncher } from './gameHost/lobby';
	import MissingGame from './gameHost/MissingGame.svelte';
	import MomentLayer from './gameHost/MomentLayer.svelte';
	import {
		gameEntry,
		gameNameOf,
		listedGames,
		namesMissingGame,
		secretCardGames,
		type GameRegistry,
	} from './gameHost/registry';
	import type { GestureShop } from './gestureShop';
	import { qualityOf } from './graphics';
	import type { GraphicsSetting } from './graphicsSetting.svelte';
	import HostNotice from './HostNotice.svelte';
	import type { InterfaceSizeSetting } from './interfaceSizeSetting.svelte';
	import type { HostNote } from './hostNote';
	import { inviteWords, offersInvite, type InviteNotes } from './invites';
	import JoinRoom from './JoinRoom.svelte';
	import type { LastRoom } from './lastRoom';
	import LeaveRoom from './LeaveRoom.svelte';
	import type { LiveEnd } from './liveEnd';
	import type { LiveNote } from './liveNote';
	import LiveNotice from './LiveNotice.svelte';
	import LiveOff from './LiveOff.svelte';
	import { turnStreamerMode } from './liveOff';
	import { isLive, streamsHere } from './liveRoom';
	import type { Maintenance } from './maintenance';
	import MaintenanceScreen from './MaintenanceScreen.svelte';
	import PauseLayer from './PauseLayer.svelte';
	import type { CommunityCards } from './communityCards';
	import type { CommunityLinks } from './communityLinks';
	import { nightBubble, nightPhase, type NightCloses } from './communityNight';
	import type { ActivityInstance } from './daily/activityInstance';
	import type { DailyChannel } from './daily/dailyChannel';
	import DailyChip from './daily/DailyChip.svelte';
	import DailyFrame from './daily/DailyFrame.svelte';
	import type { DailyShareWays } from './daily/dailySharing';
	import type { DailyStatusStore } from './daily/dailyStatus';
	import { createMemberCard } from './memberCard';
	import type { Menu } from './menu';
	import type { MomentsShop } from './momentsShop';
	import { MOVE_EASE, MOVE_MS } from './move';
	import MoveNotice from './MoveNotice.svelte';
	import { moveFor, moveText } from './publicMove';
	import PlatformFailed from './PlatformFailed.svelte';
	import type { PublicInvite } from './publicInvite';
	import type { PeopleWatch } from './publicPeople';
	import type { PublicWays } from './publicWays';
	import type { PublicOffer } from './publicOffer';
	import PublicOfferCard from './PublicOfferCard.svelte';
	import type { PageLayout } from './pageLayout';
	import { loadPlaza, type PlazaLoader, type PlazaState } from './plaza';
	import MomentsSheet from './MomentsSheet.svelte';
	import Plaza2D, { type Flat } from './Plaza2D.svelte';
	import PlazaBar from './PlazaBar.svelte';
	import type { PlazaBall } from './plazaBall';
	import { plazaJoin } from './plazaJoin';
	import { PHRASE_WORDS, type PlazaMoments } from './plazaMoments';
	import type { PlazaPinata } from './plazaPinata';
	import type { PlazaRoom } from './plazaRoom';
	import type { Play } from './play';
	import type { PlayTip } from './playTip';
	import type { PublicCountdown } from './publicCountdown';
	import { dressPlayer } from './playerLook';
	import type { PagePortraits } from './portraits';
	import type { AfterGame } from './profile/afterGame';
	import AfterGameLayer from './profile/AfterGameLayer.svelte';
	import { afterGamePlace } from './profile/afterGamePlace';
	import type PlayerCard from './profile/PlayerCard.svelte';
	// Its type alone: its code is a chunk of its own, fetched as it first opens (below).
	import type ProfileScreenType from './profile/ProfileScreen.svelte';
	import ProfileShape from './profile/ProfileShape.svelte';
	import type { ProfileStep } from './profile/ProfileView.svelte';
	import { profileShape, profileWaits } from './profile/profileWait';
	// Its type alone: its code is a chunk of its own, fetched as the Shop first opens over the
	// gestures' sheet (below).
	import type ShopStepType from './profile/ShopStep.svelte';
	import type { ShowReadout } from './readout/start';
	import ReconnectingNotice from './ReconnectingNotice.svelte';
	import RoomShape from './RoomShape.svelte';
	import type { ReconnectingNote } from './reconnectingNote';
	import { chipCrowd } from './roomChip';
	import RoomChip from './RoomChip.svelte';
	// Only their types: their code comes in a chunk of its own, never in the entry.
	import type * as RoomParts from './roomParts';
	import RoomQr from './RoomQr.svelte';
	import type { RoomMove } from './roomMove';
	import type { RoomProfile } from './roomProfile';
	import type { RoomPause } from './roomPause';
	import { othersHere, type Rooms } from './rooms';
	import { runningGame, sayGame } from './runningGame';
	import type { SecretGames } from './secretGames';
	import type { SessionConsent } from './sessionConsent';
	import SettingsMenu from './SettingsMenu.svelte';
	// Its type alone: what the share dialog holds is a chunk of its own, fetched as it first opens.
	import ImagePlace from './share/ImagePlace.svelte';
	import type ShareImageType from './share/ShareImage.svelte';
	import type { Sharing } from './share/sharing';
	import { imageSizeOf } from './share/sizes';
	import ShopShape from './ShopShape.svelte';
	import SignInStatus from './SignInStatus.svelte';
	import type { OpenPage } from './siteLinks';
	import SoftwareNotice from './SoftwareNotice.svelte';
	import { dismissNotice, noticeDismissed } from './softwareNotice';
	import SoundMenu from './sound/SoundMenu.svelte';
	import type { VolumeSetting } from './sound/volumeSetting.svelte';
	import StreamerChip from './StreamerChip.svelte';
	import type { StreamerMode } from './streamerMode';
	import StreamerSheet from './StreamerSheet.svelte';
	import { stripFoot } from './stripFoot';
	// Its type alone: its code is a chunk of its own, fetched as a suspension first comes (below).
	import type SuspendedScreenType from './suspended/SuspendedScreen.svelte';
	import { stripTop } from './stripTop';
	import { stripShape } from './stripShape';
	import { dressingOf } from './tableDressing';
	import { TABLE } from './tables';
	import TablePanel from './TablePanel.svelte';
	import type { TeamEntrances } from './teamEntrance';
	import TermsNotice from './TermsNotice.svelte';
	import { capWhileHot } from './thermal';
	import { titleCardCover } from './titleCard';
	import { createChunk } from './version/chunk.svelte';
	import type { VersionWatch } from './version/watch';
	import VersionNotice from './VersionNotice.svelte';
	import type { View, Views } from './views';
	import type { WebSignIn } from './webSignIn';

	let {
		platform,
		i18n,
		withLaterTexts,
		build,
		plazaLoader,
		readout,
		views,
		pageLayout,
		film = false,
		graphics,
		interfaceSize,
		menu,
		volume,
		soundMenu,
		streamerSheet,
		streamerMode,
		liveOff,
		secretGames,
		myProfile,
		account,
		deletedNotice,
		daily,
		maintenance,
		platformFailure,
		onLeaveFailed,
		pause,
		showSplash,
		version,
		session,
		arrival,
		consent,
		signIn,
		webSignIn,
		signInWith,
		toAccount,
		rooms,
		plazaRoom,
		moments,
		ball,
		pinata,
		reconnecting,
		liveNote,
		hostNote,
		activity,
		publicWays,
		teamEntrance,
		liveEnd,
		leaving,
		blockedLink,
		friends,
		friendsStart,
		play,
		playTip,
		countdown,
		inRoom,
		afterGame,
		games,
		launchLobby,
		preloadGames,
		host,
		sharing,
		portraits,
		openPage,
		community,
	}: {
		platform: Platform;
		i18n: I18n;
		/**
		 * Makes a chunk's fetch wait for the texts that come after the first screen too: every chunk of
		 * the app's code fetched from here, and from the screens the entry carries, that shows one.
		 */
		withLaterTexts: WithLaterTexts;
		/** What the build says it is: the app's version and the commit it was made from. */
		build: { readonly version: string; readonly commit: string };
		/** Fetches the plaza and creates it, with the build's options. */
		plazaLoader: PlazaLoader;
		/**
		 * Shows how the plaza draws and how the page loaded, for a manual test: the test build's
		 * alone.
		 */
		readout: ShowReadout | undefined;
		/** What the player looks at, the plaza or a table, and the moves between them. */
		views: Views;
		/**
		 * What the page is laid out for: a computer, whose plaza goes in a column beside a table's
		 * panel, or a phone, whose plaza goes in a strip along the top.
		 */
		pageLayout: PageLayout;
		/**
		 * Whether the page films the plaza, for videos made from the test build: the plaza alone, on
		 * the whole screen at a table too, framing those seated for it, with nothing covering its top
		 * or its foot. Not when left out.
		 */
		film?: boolean;
		/** The player's graphics setting: how the 3D plaza draws, or off for the 2D one. */
		graphics: GraphicsSetting;
		/** How big the player makes the interface, over the size it draws at by itself. */
		interfaceSize: InterfaceSizeSetting;
		/** Whether the settings menu is open. */
		menu: Menu;
		/** The player's volume for every sound, off included: the settings' and the game's speaker's. */
		volume: VolumeSetting;
		/** Whether the sound menu is open. */
		soundMenu: Menu;
		/** Whether streamer mode's sheet, from its chip, is open. */
		streamerSheet: Menu;
		/** The device's streamer mode, which its chip shows, and its sheet and the settings turn. */
		streamerMode: StreamerMode;
		/**
		 * Whether the question before streamer mode goes off, where it would end the room's stream with
		 * someone watching, is open.
		 */
		liveOff: Menu;
		/** The games whose secrets go into the secret card in streamer mode, which its sheet turns. */
		secretGames: SecretGames;
		/** Whether "Your profile" is open. */
		myProfile: Menu;
		/** Whether the account screen is open. */
		account: Menu;
		/** Whether the entry says the player just deleted their account, and the deletion's word. */
		deletedNotice: DeletedNotice;
		/**
		 * Today's Daily Trivia, which its card shows, whether its screen is open, what sharing its
		 * result needs, the Activity's instance a start sends, and the offer to bring it to the
		 * Activity's channel.
		 */
		daily: {
			readonly status: DailyStatusStore;
			readonly screen: Menu;
			readonly share: DailyShareWays;
			readonly instance: ActivityInstance;
			readonly channel: DailyChannel;
		};
		/** Whether a step met the server's maintenance, whose screen then covers everything. */
		maintenance: Maintenance;
		/** Whether the platform couldn't get ready, whose error then covers everything. */
		platformFailure: Readable<boolean>;
		/** Takes the platform's way out of its error. */
		onLeaveFailed: () => void;
		/** Where the stay in a room stopped, the pause, which then covers everything else. */
		pause: RoomPause;
		/** Shows the page's splash under the first screen, as its look, or hides it. */
		showSplash: (shown: boolean) => void;
		/** Whether a newer version of the app is out. */
		version: VersionWatch;
		/** The signed-in player, or none, and their sign-in. */
		session: Session;
		/** Where the player plays and the source of the link that brought them, which a guest's sends. */
		arrival: Arrival;
		/** Asking a signed-in session that doesn't carry the current terms to accept them. */
		consent: SessionConsent;
		/** Where the platform signs the player in by itself, that sign-in. */
		signIn: ActivitySignIn | undefined;
		/** Where a provider's sign-in takes the whole page there and back, that sign-in. */
		webSignIn: WebSignIn | undefined;
		/** Starts that sign-in, coming back to the room the player is in or waits to get into. */
		signInWith: WebSignIn['signInWith'] | undefined;
		/** Where the page goes on to the account screen, whether that still waits for the player. */
		toAccount: AccountWay | undefined;
		/** The player's way into a room, and their stay there. */
		rooms: Rooms;
		/** The room the player is in, drawn in a 3D plaza that's there, and who's in it. */
		plazaRoom: PlazaRoom;
		/**
		 * The gestures and quick phrases of the room the player is in, whether their sheet is open, the
		 * account's shop, which the Shop keeps up to date and buys with too: the gestures it sells, and
		 * the player's coins, which the bar's Profile shows too; and the Shop over the sheet, on a
		 * gesture the player doesn't own pressed there.
		 */
		moments: {
			readonly room: PlazaMoments;
			readonly menu: Menu;
			readonly shop: GestureShop;
			readonly shopSheet: MomentsShop;
		};
		/** The plaza's ball, as the room the player is in shares it. */
		ball: PlazaBall;
		/** The piñata the room breaks together in the 3D plaza, and the player's swings at it. */
		pinata: PlazaPinata;
		/** Whether the note that the room is reconnecting shows, once that takes a while. */
		reconnecting: ReconnectingNote;
		/** Who streams, while the notice that the room is live shows. */
		liveNote: LiveNote;
		/**
		 * Who hosts the room, while the notice that says it shows: as the player came in, or as the
		 * role changed hands.
		 */
		hostNote: Readable<HostNote | null>;
		/**
		 * Inside an Activity: the offer of a public room to a player alone in its room, while it shows,
		 * and the way back to its room from a public room, while its notice counts down.
		 */
		activity: { readonly offer: PublicOffer; readonly back: CallReturn };
		/**
		 * In a public room, the ways out of it, which the settings and the room's panel offer, and how
		 * many play in public rooms in each language, which the panel shows beside its ways.
		 */
		publicWays: { readonly ways: PublicWays; readonly people: PeopleWatch };
		/** One of Partydita's team coming into the room, while its notice shows. */
		teamEntrance: TeamEntrances;
		/** What the room's stream ending brings the player to, while its notice shows. */
		liveEnd: Readable<LiveEnd | null>;
		/** Whether the dialog that asks to confirm leaving the room is open. */
		leaving: Menu;
		/**
		 * The address of a link to a new tab that a controller pressed, where the browser wouldn't open
		 * it, while its dialog shows it.
		 */
		blockedLink: BlockedLink;
		/** Whether Friends is open: the room's panel, or where home couldn't come, the ways in. */
		friends: Menu;
		/**
		 * The entry's way with friends, which its press chooses, and whether Friends opened for the
		 * player to invite, which puts its Invite first.
		 */
		friendsStart: Pick<FriendsStart, 'subscribe' | 'state' | 'choose' | 'chosen'>;
		/**
		 * Play: it sits the player at their room's table, while it's on its way too, as a tap on the
		 * table and the 2D plaza's button do through it.
		 */
		play: Play;
		/** Whether the first-time tip over Play shows. */
		playTip: PlayTip;
		/**
		 * A public room's countdown to start the game by itself, which the chip that takes the tip's
		 * place offers to join.
		 */
		countdown: Readable<PublicCountdown | null>;
		/** What the room's panel and the bar's Invite need besides the stay. */
		inRoom: {
			/** Whether a member's menu is open. */
			readonly members: Menu;
			/** Whether the host's list of the room's audience is open. */
			readonly audience: Menu;
			/** Whether the room's link shows as a QR code. */
			readonly qr: Menu;
			/** Invites friends to a room by its code, where the platform can. */
			readonly invite: ((code: string) => Promise<InviteOutcome>) | undefined;
			/** Copies a room's link alone, by its code, where the platform invites by that link. */
			readonly copyLink: ((code: string) => Promise<boolean>) | undefined;
			/** How the bar's Invite went, while its note shows. */
			readonly invited: InviteNotes;
			/** A room's link, by its code, which its QR code carries: the one an invite sends. */
			readonly linkTo: (code: string) => string;
			/** Whether the room took the player's own nickname and avatar. */
			readonly profile: RoomProfile;
			/** The room as the stay last had it, for once it's over. */
			readonly lastRoom: LastRoom;
			/** A code typed for another room, and the question before going there. */
			readonly move: RoomMove;
			/** How Invite goes from a public room: to the player's own room, which it takes them to. */
			readonly publicInvite: PublicInvite;
		};
		/** What a game gave the player and who else went up a level, for its card. */
		afterGame: AfterGame;
		/** The games this app has: their names, and the plaza's tables they're launched from. */
		games: GameRegistry;
		/** Launches a game's lobby where it's launched from, for a stay in a room. */
		launchLobby: LobbyLauncher;
		/** Loads every game's module ahead, once, however often it's called. */
		preloadGames: () => void;
		/** The game running in the room, mounted at its table while it's one this app has. */
		host: GameHost;
		/** The game's result the player shares as an image, while its dialog shows. */
		sharing: Sharing;
		/** The characters' portraits, which every avatar shows, told how to render them. */
		portraits: PagePortraits;
		/** Opens the site's pages, such as the terms, where a plain link can't. */
		openPage: OpenPage | undefined;
		/**
		 * The ways to the community: its links, and the room's cards and the bubble of its game night,
		 * which the device closes.
		 */
		community: {
			readonly cards: CommunityCards;
			readonly links: CommunityLinks;
			readonly night: NightCloses;
		};
	} = $props();

	// How long the views take to move, and how, which the styles below read, from their one source,
	// which the end-of-round moment counts on too.
	document.body.style.setProperty('--move-length', `${MOVE_MS}ms`);
	document.body.style.setProperty('--move-ease', MOVE_EASE);
	// The widest a game's column reads well, which it grows to in a computer's panel.
	document.body.style.setProperty('--wide-column', `${WIDE_COLUMN_WIDTH}px`);

	const where = $derived(i18n.t(platform.name));
	// The same promise on every read. The screen shows how it's going and never waits for it.
	const ready = $derived(platform.lifecycle.available ? platform.lifecycle.ready() : undefined);

	let plaza = $state.raw<PlazaState>({ kind: 'loading' });
	const drawn = $derived(plaza.kind === 'drawn');
	// The 3D plaza that drew hid itself in the plaza view, too slow on this device, and the 2D one
	// shows until the player brings it back.
	let tooSlow = $state(false);
	// The same, at a table, where it hid as the player would hide it: the view it hid in, which
	// showing the plaza again or leaving the table ends.
	let hiddenTooSlow = $state.raw<View>();
	let showAgain: (() => void) | undefined;
	// Whether the 3D plaza shows: it drew, and it hasn't hidden itself.
	const shown = $derived(drawn && !tooSlow);
	const flat = $derived(plaza.kind === '2d' || tooSlow);
	const threeD = $derived(graphics.current !== 'off');
	const why: Flat = $derived(!threeD ? 'off' : tooSlow ? 'tooSlow' : 'unavailable');
	const menuState = $derived(fromStore(menu));
	const menuOpen = $derived(menuState.current);
	const soundMenuState = $derived(fromStore(soundMenu));
	const soundOpen = $derived(soundMenuState.current);
	const streamerSheetState = $derived(fromStore(streamerSheet));
	const streamerState = $derived(fromStore(streamerMode));
	const streaming = $derived(streamerState.current);
	const myProfileState = $derived(fromStore(myProfile));
	const accountState = $derived(fromStore(account));
	const dailyScreenState = $derived(fromStore(daily.screen));
	const consentState = $derived(fromStore(consent));
	const maintenanceState = $derived(fromStore(maintenance));
	const down = $derived(maintenanceState.current.shown);
	const failureState = $derived(fromStore(platformFailure));
	const failed = $derived(failureState.current);
	const pauseState = $derived(fromStore(pause));
	const paused = $derived(pauseState.current);
	// The maintenance screen, the platform's error or the pause covers everything: the menus wait
	// behind it.
	const halted = $derived(down || failed || paused !== null);
	const blockedLinkState = $derived(fromStore(blockedLink));
	const blockedAddress = $derived(blockedLinkState.current);
	// Copying that address, where the platform copies.
	const copyText = $derived.by(() => {
		const { clipboard } = platform;
		return clipboard.available ? (text: string) => clipboard.copy(text) : undefined;
	});
	const sessionState = $derived(fromStore(session));
	const signInState = $derived(signIn ? fromStore(signIn) : undefined);
	const signing = $derived(signInState?.current);
	const webSignInState = $derived(webSignIn ? fromStore(webSignIn) : undefined);
	const back = $derived(webSignInState?.current);
	const toAccountState = $derived(toAccount ? fromStore(toAccount) : undefined);
	const deletedState = $derived(fromStore(deletedNotice));
	// Picking up the session a provider's sign-in left: the screen says so in the player's place.
	const pickingUp = $derived(back?.kind === 'signingIn');
	// Where the platform signs the player in by itself, a session kept on the device counts only
	// once the server says it's alive.
	const player = $derived(
		(signing === undefined || signing.kind === 'in') && !pickingUp
			? sessionState.current?.user
			: undefined,
	);
	// "Your profile" and the account screen, for a player who's in.
	const profileOpen = $derived(myProfileState.current && player !== undefined);
	const accountOpen = $derived(accountState.current && player !== undefined);
	const dailyOpen = $derived(dailyScreenState.current && player !== undefined);
	// Streamer mode's sheet, for a player who's in, as its chip and its row in the settings are.
	const streamerOpen = $derived(streamerSheetState.current && player !== undefined);
	const liveOffState = $derived(fromStore(liveOff));
	// The question before streamer mode goes off, for a player who's in, as the switch that asks it.
	const liveOffOpen = $derived(liveOffState.current && player !== undefined);
	// Streamer mode as its switches turn it: at once, but off where it would end the room's stream
	// with someone watching, which asks first.
	const turnStreamer = (on: boolean) =>
		turnStreamerMode(on, stayRoom, streamerMode, () => liveOff.setOpen(true));
	// "Your profile"'s code, a chunk of its own, which the entry never carries: fetched as it first
	// opens, and again as it opens or on "Try again" after it failed to come. From the press until
	// that code and the profile are both there, its frame says it's loading, with the profile's one
	// shape where that lasts; or why the code didn't come (version/chunk.svelte.ts): a new version
	// is ready, or the device couldn't connect. Each chunk asks the page's version watch, which lives
	// as long as the page.
	const versionCheck: VersionCheck = { checkNow: () => version.checkNow() };
	// And each waits for the texts that come after the first screen too, which it shows.
	const withTexts: WithLaterTexts = (load) => () => withLaterTexts(load)();
	const profileCode = createChunk(
		withTexts(
			(): Promise<{ default: typeof ProfileScreenType }> =>
				import('./profile/ProfileScreen.svelte'),
		),
		versionCheck,
	);
	const ProfileScreen = $derived(profileCode.module?.default);
	const fetchProfile = profileCode.fetch;
	// Whether the profile says what it shows is still on its way: undefined until it says, as it
	// mounts under the shape. And whether the shape still stands for what it shows, which stays a
	// least time once it showed: until the code and what it shows are both there. Each opening
	// starts over.
	let profileComing = $state<boolean>();
	let profileCovered = $state(true);
	$effect(() => {
		if (profileOpen) untrack(fetchProfile);
		else {
			profileComing = undefined;
			profileCovered = true;
		}
	});
	// Whether the profile is on its way, which its frame tells screen readers.
	let profileLoading = $state(false);
	// The step the profile shows in its place, its achievements, while it does: its frame's head
	// says it, with a round Back in Close's place.
	let profileStep = $state.raw<ProfileStep>();
	// The character the Shop shows the player in while it does, picked or as saved, which the 3D
	// plaza dresses them in meanwhile; null while it doesn't show.
	let wearing = $state.raw<Character | null>(null);
	const tryingOn = toStore(() => wearing);
	// A gesture picked in the Shop, which the 3D plaza plays on the player, on their screen alone:
	// nothing goes to the room. On a computer, the camera is in close on them meanwhile.
	const playOnPlayer = (gesture: PlazaGesture) => {
		if (plaza.kind === 'drawn' && player) plaza.plaza.gesture(player.id, gesture);
	};
	// The sign-in, or the signed-in session, waiting for the terms, which "Before you play" answers.
	const asker = $derived(
		signing?.kind === 'terms'
			? signIn
			: back?.kind === 'terms'
				? webSignIn
				: consentState.current.kind === 'terms'
					? consent
					: undefined,
	);
	const terms = $derived(asker !== undefined);
	// "We updated the terms" only for a session that accepted earlier ones; a sign-in waiting for
	// them gets "Before you play", as a session that accepted none does.
	const termsChanged = $derived(
		asker === consent && consentState.current.kind === 'terms' && consentState.current.changed,
	);
	// Whether the entry stays after its Play got the player in, until the table opens ready.
	const enteringState = $derived(fromStore(play.entering));
	// Not while a provider's sign-in that came back is still on its way in.
	const entry = $derived(
		(showsEntry(platform.identity, sessionState.current) || enteringState.current) &&
			!pickingUp &&
			!terms,
	);
	// What the screen says in the player's place until they're in, but under "Before you play".
	const signingStatus = $derived(
		signing && signing.kind !== 'in' && signing.kind !== 'terms'
			? signing
			: pickingUp
				? ({ kind: 'signingIn' } as const)
				: undefined,
	);
	const roomsState = $derived(fromStore(rooms));
	const roomsNow = $derived(roomsState.current);
	// Who's in the room, for the 2D plaza: it changes as members come, go or sit, not as they walk.
	const rosterState = $derived(fromStore(plazaRoom));
	// The stay in the room, for the game running there, which the 2D plaza names over its list.
	const stayState = $derived(roomsNow.kind === 'room' ? fromStore(roomsNow.connection) : undefined);
	// As the stay last had it under the pause, so that nothing behind it empties or waits.
	const stayRoom = $derived(
		stayState && 'room' in stayState.current ? stayState.current.room : paused?.room,
	);
	const game = $derived(stayRoom && runningGame(stayRoom, games));
	// Whether anyone in the room streams, which the game's screen marks, and whether the player does,
	// whose profile then leaves out who they played with.
	const roomLive = $derived(isLive(stayRoom));
	// Whether the game running is the night's final, which the game's screen marks.
	const finalOn = $derived(
		stayRoom !== undefined && stayRoom.view.game !== null && stayRoom.view.session.final === true,
	);
	const youLive = $derived(streamsHere(stayRoom));
	const leavingState = $derived(fromStore(leaving));
	// Only from a room.
	const leavingOpen = $derived(leavingState.current && roomsNow.kind === 'room');
	const qrState = $derived(fromStore(inRoom.qr));
	// Only from a room, too.
	const qrOpen = $derived(qrState.current && roomsNow.kind === 'room');
	const membersState = $derived(fromStore(inRoom.members));
	// The member whose menu was opened last, from their row.
	let member = $state<string>();
	// Their card, which their menu asks for as it opens, and the code that draws it, which comes in a
	// chunk of its own the first time, never with the entry.
	const cardOf = (id: string) =>
		createMemberCard<typeof PlayerCard>({
			member: id,
			session,
			loadView: withTexts(async () => (await import('./profile/PlayerCard.svelte')).default),
			version,
			onMaintenance: (step) => maintenance.report(step),
		});
	// Only from a room, too.
	const memberOpen = $derived(
		membersState.current && roomsNow.kind === 'room' && member !== undefined,
	);
	const audienceState = $derived(fromStore(inRoom.audience));
	// Only from a room, as well.
	const audienceOpen = $derived(audienceState.current && roomsNow.kind === 'room');
	const friendsState = $derived(fromStore(friends));
	// For a player who's in, once they may play.
	const friendsOpen = $derived(
		friendsState.current && player !== undefined && roomsNow.kind !== 'waiting',
	);
	// The gestures and quick phrases: their button, in the bar, the dock or at the table, for one of
	// the room's members, and their sheet, which it opens, once the player is in.
	const momentsState = $derived(fromStore(moments.room));
	const momentsMenuState = $derived(fromStore(moments.menu));
	const gestureShopState = $derived(fromStore(moments.shop));
	const momentsOpen = $derived(
		momentsMenuState.current && momentsState.current.open && player !== undefined,
	);
	const momentsButton = $derived(
		momentsState.current.open
			? { open: momentsOpen, onOpen: () => moments.menu.setOpen(true) }
			: undefined,
	);
	// The gesture the Shop shows over the sheet, opened on it from there, while it does.
	const shopSheetState = $derived(fromStore(moments.shopSheet));
	const shopGesture = $derived(momentsOpen ? (shopSheetState.current ?? undefined) : undefined);
	// The Shop's code over the sheet, the chunk "Your profile" shares it from, which the entry never
	// carries: fetched as it first opens there, and again as it opens or on "Try again" after it
	// failed to come. Meanwhile, its frame shows the Shop's shape, or says why it didn't come; and
	// where that shape showed, the Shop takes it on at once, so that it shows one shape throughout.
	const shopCode = createChunk(
		withTexts((): Promise<{ default: typeof ShopStepType }> => import('./profile/ShopStep.svelte')),
		versionCheck,
	);
	const ShopStep = $derived(shopCode.module?.default);
	let shopShaped = $state(false);
	const fetchShop = shopCode.fetch;
	// Each opening starts over.
	$effect(() => {
		if (shopGesture === undefined) return;
		untrack(() => {
			shopShaped = false;
			fetchShop();
		});
	});
	// The piñata's swing, in the bar or the dock, while the player stands within its reach.
	const pinataState = $derived(fromStore(pinata));
	const swing = $derived(pinataState.current.near ? pinata.swing : undefined);
	// The code of the room's panel, which Friends holds in a room, and of a member's menu, from its
	// rows: a chunk of its own, which the entry never carries, fetched once the player is in a room or
	// opens Friends, so that it's there as the panel shows, and again as Friends opens or on "Try
	// again" after it failed to come. Meanwhile, Friends says the room is on its way, or why it didn't
	// come.
	const roomCode = createChunk(
		withTexts((): Promise<typeof RoomParts> => import('./roomParts')),
		versionCheck,
	);
	const roomParts = $derived(roomCode.module);
	const fetchRoomParts = roomCode.fetch;
	// The question before going to another room, from a code typed in the room's panel, or a private
	// room's way there to a public room, whose code it comes in: only from a room.
	const moveState = $derived(fromStore(inRoom.move));
	const moveAsking = $derived(
		moveState.current.kind === 'asking' && roomsNow.kind === 'room' && roomParts !== undefined,
	);
	// What it says besides asking: that the player leaves someone, and inside an Activity, before a
	// public room, the nickname they'd play under, which going confirms. A code's says the first.
	const moveSays = $derived.by(() => {
		const now = moveState.current;
		return now.kind === 'asking' && 'then' in now ? now : { leaving: true, named: false };
	});
	// Whether the player is in a room, which changes only as a stay starts or ends, unlike the room's
	// state, so that what follows it isn't run again on every change the room tells.
	const inARoom = $derived(roomsNow.kind === 'room');
	// Not again by itself after it failed, but as Friends opens.
	$effect(() => {
		const opening = friendsOpen;
		const staying = inARoom;
		untrack(() => {
			if (opening || (staying && roomCode.failed === undefined)) fetchRoomParts();
		});
	});
	// How many are in the room's audience, which the game's screen shows.
	const audienceCount = $derived(stayRoom?.view.audience.count ?? 0);
	// The host's audience list's code, a chunk of its own, which the entry never carries: fetched
	// once the player hosts a room, so that it's there as they open it, and again as it opens or on
	// "Try again" after it failed to come. Meanwhile, a frame says it's loading, or why it didn't
	// come.
	const hosting = $derived(stayRoom !== undefined && stayRoom.view.hostId === stayRoom.you);
	const audienceCode = createChunk(
		withTexts((): Promise<{ default: typeof AudienceListType }> => import('./AudienceList.svelte')),
		versionCheck,
	);
	const AudienceList = $derived(audienceCode.module?.default);
	const fetchAudienceList = audienceCode.fetch;
	// Not again by itself after it failed, but as the list opens.
	$effect(() => {
		const opening = audienceOpen;
		const host = hosting;
		untrack(() => {
			if (opening || (host && audienceCode.failed === undefined)) fetchAudienceList();
		});
	});
	// The game's result the player shares as an image, while its dialog shows over the game. What
	// the dialog holds, which draws the image and offers it, is a chunk of its own, which the entry
	// never carries: fetched as it first opens, and again as it opens or on "Try again" after it
	// failed to come. Meanwhile, the dialog says the image is on its way. Where it didn't come, the
	// dialog says why once the version watch has answered: that a new version is ready, with the
	// platform's relaunch, since this page can no longer fetch it (version/chunk.svelte.ts), or that
	// it couldn't connect, with "Try again".
	const sharingState = $derived(fromStore(sharing));
	const shared = $derived(sharingState.current);
	const shareCode = createChunk(
		withTexts(
			(): Promise<{ default: typeof ShareImageType }> => import('./share/ShareImage.svelte'),
		),
		versionCheck,
	);
	const ShareImage = $derived(shareCode.module?.default);
	const fetchShare = shareCode.fetch;
	$effect(() => {
		if (shared !== null) untrack(fetchShare);
	});
	// The player's suspension, as a way into a room or a stay's ticket said it: its screen covers the
	// plaza instead of the room, and the sheets it opens go over it. Its code is a chunk of its own,
	// with the texts after the first screen, fetched as a suspension first comes; where it couldn't
	// come, a frame in its place says why.
	const suspension = $derived(roomsNow.kind === 'suspended' ? roomsNow.ban : undefined);
	const suspendedCode = createChunk(
		withTexts(
			(): Promise<{ default: typeof SuspendedScreenType }> =>
				import('./suspended/SuspendedScreen.svelte'),
		),
		versionCheck,
	);
	const SuspendedScreen = $derived(suspendedCode.module?.default);
	$effect(() => {
		if (suspension) untrack(suspendedCode.fetch);
	});
	// Whether the settings menu, the sound menu, streamer mode's sheet, the question before it goes
	// off, "Your profile", the account screen, the Daily Trivia, the dialog that asks to confirm leaving the room, the room's QR code, a
	// member's menu, the host's audience list, the gestures and quick phrases, the dialog that shares a
	// game's result, the dialog with a link's address, the maintenance screen or the platform's error covers the screen, Friends left
	// out: over Friends, which opens most of them, they keep it out of reach.
	const layered = $derived(
		blockedAddress !== undefined ||
			menuOpen ||
			soundOpen ||
			streamerOpen ||
			liveOffOpen ||
			profileOpen ||
			accountOpen ||
			dailyOpen ||
			leavingOpen ||
			moveAsking ||
			qrOpen ||
			memberOpen ||
			audienceOpen ||
			momentsOpen ||
			shared !== null ||
			halted,
	);
	// Whether any of them, Friends or the suspended screen covers the screen: what's under it is
	// inert, and the player stands still.
	const covered = $derived(layered || friendsOpen || suspension !== undefined);
	// Whether the entry or "Before you play" covers the plaza, but not the chip and the gear.
	const asking = $derived(entry || terms);
	// The player stands still behind them too.
	const covering = toStore(() => covered || asking);
	// The height of the row of the chip and the gear, which the 2D plaza leaves clear and the notices
	// show under. This one and the heights below come from the browser's resize observer alone, as it
	// lays the page out (`ui`'s `borderHeight`): a `bind:clientHeight` also measures as the page
	// mounts, which holds the first screen's task to lay the whole page out then.
	let barHeight = $state(0);
	// Where the row's own top is, under the screen's inset within its safe area. On a phone, the box
	// over a sheet starts there too, as both insets are a phone's, so the row and the notices cover
	// that much less of the box than of the screen.
	let barTop = $state(0);
	const measureBar = (element: HTMLElement) =>
		borderHeight((height) => {
			barHeight = height;
			barTop = Number.parseFloat(getComputedStyle(element).paddingTop) || 0;
		})(element);
	// The plaza's controls over it, 3D or 2D, once it shows or the entry does: the chip and the gear
	// at the top, and the notices under them.
	const over = $derived(drawn || flat || asking);
	// Until then, the splash is the first screen's look: from the page's first paint, and again
	// while the 3D plaza loads once it's turned back on. It goes in the same frame as they show.
	$effect(() => {
		showSplash(!over);
	});

	const viewState = $derived(fromStore(views));
	const view = $derived(viewState.current.view);
	const atTable = $derived(view.kind === 'table');
	const layoutState = $derived(fromStore(pageLayout));
	// A phone's bar at the plaza's foot, or a computer's dock and Play; and at a table, the plaza in a
	// strip along the top, or a column at the left.
	const layout = $derived(layoutState.current.layout);
	// How many of the screen's CSS pixels each of the interface's takes: on a big computer's screen,
	// the page draws scaled to it, but the 3D plaza's host doesn't, so that its canvas keeps the
	// screen's own resolution. What the interface covers of it, the plaza is told in its own pixels.
	const scale = $derived(layoutState.current.scale);
	const inPlaza = (pixels: number): number => pixels * scale;
	const plazaHidden = $derived(view.kind === 'table' && view.plazaHidden);
	// The player watches the game from the room's audience, with no seat at its table: the game takes
	// the screen as with the plaza hidden, which draws nothing meanwhile, and has no strip.
	const watching = $derived(view.kind === 'table' && view.audience);
	const tooSlowAtTable = $derived(hiddenTooSlow !== undefined && view === hiddenTooSlow);
	// Dismissed in this session: the device may not remember it.
	let softwareDismissed = $state(false);
	// While a 3D plaza that drew on the CPU is there, until it's dismissed on this device: over it,
	// or over the 2D plaza it hid itself behind for being too slow, which the notice explains. Not
	// at a table, where it would cover the strip or the panel.
	const softwareNotice = $derived(
		plaza.kind === 'drawn' &&
			plaza.plaza.software &&
			!atTable &&
			!softwareDismissed &&
			!noticeDismissed(platform.storage),
	);
	const versionState = $derived(fromStore(version));
	// Not at a table, where a game will be played.
	const versionNotice = $derived(versionState.current && !atTable);
	// After "Not now", for a player who's in, but not at a table, as the version's.
	const termsNotice = $derived(
		consentState.current.kind === 'notNow' && player !== undefined && !atTable,
	);
	const reconnectingState = $derived(fromStore(reconnecting));
	// Not at a table either, where the chip and the gear it shows under are out of the way.
	const reconnectingNotice = $derived(reconnectingState.current && !atTable);
	const liveNoteState = $derived(fromStore(liveNote));
	// Not at a table, where the game's screen marks the room as live: it waits for the plaza.
	const streamers = $derived(atTable ? undefined : liveNoteState.current);
	const hostNoteState = $derived(fromStore(hostNote));
	// What the notice of who hosts the room says while it shows, or nothing: in the plaza among the
	// other notices, and at a table, where they hide, over the game's screen.
	const newHost = $derived.by(() => {
		const now = hostNoteState.current;
		if (now === null) return '';
		if (now.you) return i18n.t(now.changed ? 'room.hostNowYou' : 'room.hostIsYou');
		return i18n.t(now.changed ? 'room.hostNow' : 'room.hostIs', { name: now.name });
	});
	const liveEndState = $derived(fromStore(liveEnd));
	// What the notice that the room's stream ended says while it shows, or nothing, where the host's
	// shows.
	const liveEndText = $derived(
		liveEndState.current === null
			? ''
			: i18n.t(liveEndState.current === 'seated' ? 'liveOff.seated' : 'liveOff.later'),
	);
	const teamState = $derived(fromStore(teamEntrance));
	// What the notice that one of Partydita's team came in says while it shows, or nothing, where the
	// host's shows.
	const teamText = $derived(teamState.current === null ? '' : i18n.t('team.joined'));
	// The entrance whose confetti falls over the screen, where the 3D plaza doesn't draw it.
	const teamConfetti = $derived(
		teamState.current === null || teamState.current.drawn ? undefined : teamState.current.count,
	);
	// The notices' height, which the 2D plaza leaves clear under the chip and the gear while they show.
	let noticeHeight = $state(0);
	// The bar at the foot, for a player who's in, in the plaza: not at a table, nor under the entry or
	// "Before you play". Under a sheet or a dialog, it hides on a phone, and shows on a computer, out
	// of reach, but stays, so that what in it opened them takes the focus back as they close, and the
	// plaza's camera holds still under them.
	const barShown = $derived(over && player !== undefined && !atTable && !asking);
	const dailyState = $derived(fromStore(daily.status));
	// The Daily Trivia where home couldn't come, while the server has one for today: its chip in the
	// room's chip's place, at the top, which covers nothing more of the plaza. In a room, its card on
	// the room's panel while the room waits for players.
	const dailyShown = $derived(
		barShown && roomsNow.kind === 'failed' && dailyState.current.kind === 'today',
	);
	// How much of the plaza's top the chip, the gear and the notices cover, which the 2D plaza leaves
	// clear, and the 3D plaza's camera keeps the player below. The camera's is nothing at a table,
	// where they rise out of the strip's way.
	const topCover = $derived(barHeight + noticeHeight);
	const coveredTop = $derived(atTable ? 0 : topCover);
	// The height of the bar, or of a computer's dock and Play, which the plaza's camera keeps the
	// player above, and the 2D plaza leaves clear.
	let footHeight = $state(0);
	const coveredFoot = $derived(barShown ? footHeight : 0);
	// The player's room on its way, which Play waits for.
	const playing = $derived(roomsNow.kind === 'finding');
	// Whether the room the table waits for is one the player creates and hosts: only their own. A
	// public room may hold others already, and so may a link's; and before the player may play, the
	// start may go either way. "Try again", where home couldn't come, goes home.
	const creating = $derived(
		roomsNow.kind === 'room' || roomsNow.kind === 'finding'
			? roomsNow.way === 'mine'
			: roomsNow.kind === 'failed' && rooms.home === 'mine',
	);
	const tipState = $derived(fromStore(playTip));
	const countdownState = $derived(fromStore(countdown));
	// In a public room, the way to its game over Play: its countdown, or its game running, to join or,
	// from its audience, to watch.
	const join = $derived(plazaJoin(stayRoom, countdownState.current));
	// The community's game night over Play, while the room's view carries it, in any room: its phase
	// on the server's clock, which is read only then, and so changes only as the night starts or
	// ends; and nothing where the device closed it in that phase.
	const night = $derived(stayRoom?.view.communityNight);
	const nightClock = serverNow({
		now: () => (roomsNow.kind === 'room' ? roomsNow.connection.clock.now() : null),
	});
	const nightNow = $derived(night && nightPhase(night, nightClock.now));
	const nightClosed = $derived(fromStore(community.night));
	const nightOver = $derived.by(() => {
		const bubble = nightBubble(night, nightNow, nightClosed.current);
		return (
			bubble && {
				bubble,
				links: community.links,
				onClose: () => community.night.close(bubble),
			}
		);
	});
	// The room's chip: its code, and who's in it once the stay has the room, and whether it's public,
	// with the online dot while the room has the player. Its faces, by the page's layout, as the plaza's camera reads it: the
	// chip's markup is a phone's and a computer's alike, but a phone, which shows no faces, mounts
	// none, so that a cheap phone never renders portraits or loads photos for faces it never shows.
	const chipRoom = $derived(roomsNow.kind === 'room' ? roomsNow.room : undefined);
	// Why the player was taken home to the room they're in, over its panel, where they were.
	const homeNote = $derived(
		roomsNow.kind === 'room' && roomsNow.back !== undefined ? i18n.t(roomsNow.back) : undefined,
	);
	// Leaving takes the player home, Friends closing behind it: home is another room, which its chip
	// shows coming.
	const leaveRoom = () => {
		friends.setOpen(false);
		rooms.leave();
	};
	// The pause's "Leave", from the plaza, as Leave goes from there.
	const leavePaused = () => {
		friends.setOpen(false);
		if (atTable) views.back();
		pause.leave();
	};
	const crowd = $derived(stayRoom && chipCrowd(stayRoom, layout));
	const online = $derived(stayState?.current.phase === 'in');
	const roomPublic = $derived(stayRoom?.view.public === true);
	// "I have a code" beside the room's chip, while the player isn't with friends yet: in a public
	// room, or with nobody else in theirs. Not in an Activity, whose friends are in the call. It opens
	// Friends with the code's field taking the focus.
	const codeOffered = $derived(
		barShown &&
			rooms.home === 'mine' &&
			stayRoom !== undefined &&
			(roomPublic || !othersHere(stayRoom)),
	);
	let codeFirst = $state(false);
	$effect(() => {
		if (!friendsOpen) codeFirst = false;
	});
	// A public room about to take its people to a fuller one, while the player is in it, with "Stay":
	// among the notices in the plaza, and over the table's panel at a table, where the room's lobby
	// may be.
	const roomMove = $derived(online ? moveFor(stayRoom) : undefined);
	// Screen readers hear it from the page's own status at a table, where the panel shows it outside
	// the notices' status.
	const roomMoveText = $derived(roomMove && atTable ? moveText(i18n.t, roomMove.people) : '');
	const stayHere = () => {
		if (roomsNow.kind === 'room') void roomsNow.connection.act(stayInRoom());
	};
	// Inside an Activity, the offer of a public room to a player alone in its room, and the way back
	// to it from a public room: among the notices in the plaza, and over the table's panel at a table,
	// where the room's lobby may be.
	const offerState = $derived(fromStore(activity.offer));
	const offer = $derived(
		player && offerState.current.kind !== 'hidden' ? offerState.current : undefined,
	);
	const backState = $derived(fromStore(activity.back));
	const goingBack = $derived(
		backState.current.kind === 'counting' ? backState.current.until : undefined,
	);
	// Screen readers hear them from the page's own status at a table, as a public room's move.
	const activityText = $derived.by(() => {
		if (!atTable) return '';
		if (goingBack !== undefined) return i18n.t('activity.returnTitle');
		return offer ? i18n.t('activity.offerTitle') : '';
	});
	// How Invite goes from the room: from a public room, to the player's own, the press taking them
	// there, which the bar's and the room's panel's share.
	const inviteWay = $derived(fromStore(inRoom.publicInvite));
	// Whether Friends opened for the player to invite, as after the entry's way with friends.
	const inviteFirst = $derived(fromStore(friendsStart));
	// The player's own room a move waits for a game's end to take them to, after Invite's press.
	const movingTo = $derived(
		inviteWay.current.kind === 'mine' && inviteWay.current.after
			? inviteWay.current.room
			: undefined,
	);
	// The bar's Invite, in a room, where the platform invites and the player may, as the room's
	// panel's: called straight from the press, which a browser needs to share or copy, its note
	// showing how it went.
	const inviteFromBar = $derived.by(() => {
		const { invite, invited, lastRoom, publicInvite } = inRoom;
		if (roomsNow.kind !== 'room' || !stayState || !invite) return undefined;
		const room = stayRoom ?? lastRoom.of(roomsNow.connection);
		if (!offersInvite(stayState.current.phase, room)) return undefined;
		const way = inviteWay.current.kind;
		if (way === 'mine') return publicInvite.go;
		if (way === 'coming') return undefined;
		const { code } = roomsNow.room;
		return () => invited.follow(code, invite(code));
	});
	// Invite waits, out of reach, while the player's room isn't there, so that nothing in the bar moves
	// as it comes, and from a public room, while their own room comes.
	const inviteWaits = $derived(
		inRoom.invite !== undefined &&
			(roomsNow.kind !== 'room' || inviteWay.current.kind === 'coming'),
	);
	const invitedState = $derived(fromStore(inRoom.invited));
	// How it went, among the notices, while the player is in the room it invited to, or waits to go
	// there, and not at a table, where the notices hide.
	const invitedNote = $derived.by(() => {
		const note = invitedState.current;
		return note && !atTable && (note.code === chipRoom?.code || note.code === movingTo?.code)
			? inviteWords(i18n, note.outcome, note.code)
			: '';
	});
	const dismissSoftware = () => {
		softwareDismissed = true;
		dismissNotice(platform.storage);
	};

	// The table whose panel shows, kept while the panel slides away so that it doesn't go blank, and
	// Play's, as the panel opens unseen to be painted (below), or is there closed under the entry.
	let lastTable: TableId | null = null;
	const panelTable = $derived.by(() => {
		if (view.kind === 'table') lastTable = view.table;
		else if (warm === 'painting' || underEntry) lastTable ??= play.table;
		return lastTable;
	});
	const hostState = $derived(fromStore(host));
	const hosted = $derived(hostState.current);
	// The table of the game this app has running, where its screen takes the table panel's place.
	const gameTable = $derived('table' in hosted ? hosted.table : undefined);
	const gameShown = $derived(gameTable !== undefined && panelTable === gameTable);
	// Whether the room names a game this app doesn't have, running or picked.
	const missingGame = $derived(stayRoom !== undefined && namesMissingGame(stayRoom.view, games));
	// The same, for the player to watch from the room's audience: none once it ended, as its exit plays.
	const watchable = $derived(
		stayRoom?.audience !== undefined && hosted.kind !== 'ending' ? gameTable : undefined,
	);
	// The end-of-round moment that plays over the game's screen, which only plays while the player
	// looks at it: the plaza grows over the whole screen for it, unless it's a card.
	const momentState = $derived(fromStore(host.moment));
	const moment = $derived(momentState.current);
	const grown = $derived(atTable && moment?.grow === true);
	// Whether the table's panel, or the game in its place, is within reach: the player is at the
	// table, and nothing covers it, the end-of-round moment over the game included, so that A and
	// Enter skip the moment rather than press a control under it.
	const tableReached = $derived(atTable && !covered && !asking && moment === null);
	// On a phone, a finger's swipe down on the table's panel takes the player back to the plaza, as its
	// "Back to the plaza" does: at the game choice and a game's lobby, never while a game runs there,
	// where a swipe must not take the player out of it. Not on a computer's layout, as a tablet's
	// turned sideways, where the panel goes back to the right rather than down.
	const panelSwipes = $derived(
		layout === 'phone' &&
			atTable &&
			panelTable !== null &&
			!gameShown &&
			(stayRoom?.view.game ?? null) === null,
	);
	// On a phone turned sideways, a game has the screen to itself, whose height it needs whole: the
	// plaza steps aside, as it does hidden, and the game's screen's buttons go at its sides.
	const gameAlone = $derived(layoutState.current.sideways && atTable && gameShown);
	// The table, which follows the finger as it swipes, and slides on down from there as it closes.
	let tableBox = $state<HTMLElement>();
	$effect(() => {
		host.showGame(view.kind === 'table' && view.table === gameTable);
	});

	// Whether the strip shows over the game, at its table.
	const gameStrip = $derived(
		view.kind === 'table' &&
			view.table === gameTable &&
			!plazaHidden &&
			!watching &&
			!gameAlone &&
			shown,
	);
	// The strip over the game, while it shows: the game lines its players up with it, and the plaza
	// draws the cues the game asks of it.
	$effect(() => {
		host.showStrip(
			gameStrip && view.kind === 'table' && plaza.kind === 'drawn'
				? { fromLeft: plaza.plaza.seatsFromLeft(view.table), cues: plaza.plaza }
				: null,
		);
	});
	// Whether the player types in the game, in a field the device's keyboard writes in.
	let typing = $state(false);
	// While the game needs the screen's height, or the player types in it, its strip along the top
	// shrinks to a slim band; a computer's column has the screen's height already, and nothing changes.
	const heightState = $derived(fromStore(host.height));
	const shape = $derived(stripShape(layout, gameStrip && (heightState.current || typing), film));
	const band = $derived(shape.kind === 'band');
	// Whether the 3D plaza shows beside the table, as a strip or a column: the table's panel then goes
	// over it, and lets the rest of the screen show it.
	const beside = $derived(shown && !plazaHidden && !watching && !gameAlone);
	const column = $derived(beside && layout === 'computer');
	// While the player types in the game where the visible part of the page is tight, as on most phones
	// with their keyboard open, how far down the page that part starts, or null. There, the strip and
	// the buttons beside it step aside at once, and the game shows from that part's top, so that what
	// the player types in, what it answers and what sends it fit in what the keyboard leaves. Beside a
	// computer's column, nothing moves.
	let tight = $state<number | null>(null);
	const typingAside = $derived(tight !== null && gameShown && atTable && layout === 'phone');
	// The plaza that drew frames the tables for it, as the page resizes, which can move the game, and
	// as the game needs the height or lets it go.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setStripShape(shape);
	});
	// What the table's panel covers of the strip's foot, which the plaza's camera keeps those seated
	// over, in the plaza's own pixels.
	const stripCover = $derived(film ? 0 : inPlaza(stripFoot(layout)));
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setStripFoot(stripCover);
	});
	// And what the buttons over it cover of its top, in the row of the room's chip and the gear's place,
	// which the camera keeps the names over those seated under.
	const stripRow = $derived(film ? 0 : inPlaza(stripTop(layout, barHeight)));
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setStripTop(stripRow);
	});

	// On a phone held upright, a sheet over the plaza, 3D or 2D, pushes it into a box above it,
	// which frames the table, or the player in close under a sheet about them (below): the sheets
	// tell how tall they stand, and the box takes what they leave. Not at a table, where a game keeps
	// its strip, nor on a screen in landscape, as a phone turned sideways, where the sheet comes over
	// its veil. While a phone's keyboard covers part of the page, as the player types in a sheet, the
	// box steps out of sight, and what shows is the sheet's.
	const upright = new MediaQuery('(orientation: portrait)');
	// While the 3D plaza is in close on the player beside a computer's panel (below), the sheets let it
	// show through their veil. The box shows through them anyway, and a sheet over another still
	// shades it.
	const sheets = createSheetRoom(
		() => box,
		() => characterSide !== null && !boxed,
	);
	provideSheetRoom(sheets);
	const sheetStand = $derived(sheets.stand);
	const box: SheetBox = $derived(
		sheetStand === undefined || !upright.current || atTable || !(shown || flat)
			? 'none'
			: sheetStand.keyboard
				? 'away'
				: 'shown',
	);
	const boxed = $derived(box !== 'none');
	// What covers the box from its top: the row and the notices under it, which the plaza's camera
	// keeps the table and the names over it under.
	const boxCover = $derived(Math.max(0, topCover - barTop));
	// The plaza that drew looks at the table while it's boxed, unless it's in close on the player
	// there, and at the plaza again as it grows back.
	$effect(() => {
		if (plaza.kind === 'drawn')
			plaza.plaza.frameTable(boxed && characterSide === null ? TABLE : null);
	});

	/**
	 * Drives a plaza that drew: it frames the tables for the strip's shape, the views move it, it
	 * holds its low tier while the device runs hot, it draws the player as their session says, it
	 * follows the room the player is in, its moments, its ball and its piñata, and when it's too slow,
	 * it hides as the views allow. Returns the function that lets it go.
	 * as the views allow. Returns the function that lets it go.
	 */
	const drive = (created: Plaza): (() => void) => {
		// Before the views, so that a table they take it to is framed for the strip it rests in, and
		// what covers its foot. Then it's told again as the strip changes shape, or the game's width,
		// and as the layout changes, above.
		created.setStripShape(untrack(() => shape));
		created.setStripFoot(untrack(() => stripCover));
		created.setStripTop(untrack(() => stripRow));
		let disconnect: (() => void) | undefined = views.connect(created, play.sit);
		// Hidden for being too slow too, so that it shows again capped while the device runs hot.
		const stopCapping = capWhileHot(platform.thermal, created);
		const stopHolding = stillWhileCovered(covering, created);
		const stopDressing = dressPlayer(session, tryingOn, created);
		// Hidden too: the room's walks wait in it, and play aged once it shows again.
		const stopFollowing = plazaRoom.attach(created);
		// Each phrase in the language on screen as it's said.
		const stopMoments = moments.room.attach(created, (phrase) => i18n.t(PHRASE_WORDS[phrase]));
		// Hidden too: the room's kicks roll it on, and it shows where they have it once it shows again.
		const stopBall = ball.attach(created);
		const stopPinata = pinata.attach(created);
		// Hidden too: it then draws none, and the confetti falls over the screen instead.
		const stopEntrances = teamEntrance.attach(created);
		const stopWatching = created.onTooSlow(() => {
			if (views.state.view.kind === 'table') {
				views.setPlazaHidden(true);
				hiddenTooSlow = views.state.view;
				return;
			}
			// Let go by the views while it's hidden, so that a table opened from the 2D plaza
			// doesn't wake it.
			disconnect?.();
			disconnect = undefined;
			created.stop();
			tooSlow = true;
			showAgain = () => {
				showAgain = undefined;
				tooSlow = false;
				disconnect = views.connect(created, play.sit);
				created.start();
			};
		});
		return () => {
			stopWatching();
			stopCapping();
			stopHolding();
			stopDressing();
			stopFollowing();
			stopMoments();
			stopBall();
			stopPinata();
			stopEntrances();
			disconnect?.();
			showAgain = undefined;
		};
	};

	const attachPlaza = (host: HTMLElement) => {
		// Only turning the plaza off or on runs this again: another quality goes to the plaza
		// that's there (below).
		const on = threeD;
		const quality = untrack(() => qualityOf(graphics.current));
		tooSlow = false;
		// Off, the 3D plaza isn't loaded: turning it off frees it, and on loads it again.
		if (!on || quality === undefined) {
			plaza = { kind: '2d' };
			return;
		}
		plaza = { kind: 'loading' };
		let release: (() => void) | undefined;
		const close = loadPlaza(host, plazaLoader, quality, (state) => {
			// A plaza that drew may fall back to the 2D one, and is let go first.
			release?.();
			release = undefined;
			tooSlow = false;
			plaza = state;
			if (state.kind === 'drawn') release = drive(state.plaza);
		});
		return () => {
			release?.();
			close();
		};
	};

	// Once the plaza has come, drawn or in 2D, or the player sits at a table, the games' modules load
	// ahead, so that none waits for its module as it opens: after the plaza, whose load they'd slow on
	// a slow network, unless the player is at a table already, where a game is what they wait for; and
	// from the entry on, out of a room too, since the entry's Play seats a new player at a table whose
	// Zapping starts by itself a few seconds later.
	$effect(() => {
		if (plaza.kind !== 'loading' || atTable) preloadGames();
	});

	// Whether the player is in a room.
	const inStay = $derived(stayRoom !== undefined);

	// The table's games before one starts, its choice and a game's lobby, a chunk of its own, which
	// the entry never carries: fetched once the player is in a room or at the table, so that it's
	// there as the panel first paints, and again as the table opens or on "Try again" after it failed
	// to come. Meanwhile, the panel shows the table's shape, or why it didn't come.
	const lobbyCode = createChunk(
		withTexts(
			(): Promise<{ default: typeof GameLobbyType }> => import('./gameHost/GameLobby.svelte'),
		),
		versionCheck,
	);
	const GameLobby = $derived(lobbyCode.module?.default);
	const fetchLobby = lobbyCode.fetch;
	// The entry's Play: the table's code starts coming with the press, its lobby's and the games',
	// the Zapping first, rather than once the plaza came, and the entry stays until the room has the
	// player and the code of what it shows first came, the game it runs or picked, and the table's
	// panel, closed under the entry, shows its lobby, its wait over, so that the table opens on it
	// rather than on its shape. A game running shows on its own screen, which the panel doesn't wait
	// for: a frame for it. What didn't come shows at the table, as it would.
	let underEntry = $state(false);
	let tableReady = false;
	let tableCame: (() => void) | undefined;
	const readyTable = (ready: boolean): void => {
		tableReady = ready;
		if (ready) tableCame?.();
	};
	const playFromEntry = (): void => {
		preloadGames();
		void fetchLobby();
		play.pressFromEntry(({ view }) =>
			Promise.all([
				fetchLobby(),
				gameEntry(games, view.game?.id ?? view.selectedGame?.id ?? '')?.load(),
			]).then(() => {
				underEntry = true;
				return new Promise<void>((came) => {
					if (view.game) requestAnimationFrame(() => came());
					else if (tableReady) came();
					else tableCame = came;
				});
			}),
		);
	};
	// Not again by itself after it failed, but as the table opens.
	$effect(() => {
		const opening = atTable;
		const staying = inStay;
		untrack(() => {
			if (opening || (staying && lobbyCode.failed === undefined)) fetchLobby();
		});
	});

	// The first paint of what the table's panel holds keeps the graphics card busy for about a tenth
	// of a second, which in the move to the table makes the plaza's picture, its camera and the panel
	// all jump ahead. So at the same moment, or once what it holds came, the panel opens once unseen:
	// at its open place, nearly transparent, what it holds in it, for the browser to paint, and closes
	// at once, with no move either way and nothing else changing. The browser keeps what it painted
	// for the panel's first real open, as it does for every open after the first.
	let warm = $state<'cold' | 'painting' | 'closing' | 'done'>('cold');
	$effect(() => {
		if (warm !== 'cold' || !inStay || plaza.kind === 'loading' || atTable) return;
		if (GameLobby === undefined) return;
		warm = 'painting';
		// Painted in the next frame: the one after begins only once the graphics card is done.
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				warm = 'closing';
				requestAnimationFrame(() => (warm = 'done'));
			}),
		);
	});
	// A player who opens the table meanwhile sees it as it opens.
	const warming = $derived(warm === 'painting' && !atTable);
	const cooling = $derived(warm === 'closing' && !atTable);

	// The table wears the dressing of the game the room picked or plays, or stands plain.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.dress(dressingOf(stayRoom?.view, games));
	});

	// A new pick goes to the plaza that's drawn. Off unloads it instead, above.
	$effect(() => {
		const quality = qualityOf(graphics.current);
		if (plaza.kind === 'drawn' && quality !== undefined) plaza.plaza.setQuality(quality);
	});

	// While the 2D plaza shows in place of the 3D one, the room is told where it has the player: at
	// the table open, or in the plaza, where they stand while they watch from the audience, with no
	// seat. Not while a 3D plaza walks them, nor while one loads.
	$effect(() => {
		plazaRoom.setFlat(flat ? (view.kind === 'table' && !watching ? view.table : null) : undefined);
	});

	// Of the host's top: the screen's, or the box's while it's boxed.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setTopInset(inPlaza(boxed ? boxCover : coveredTop));
	});

	// Of its foot: the screen's, or nothing while it's boxed, since the bar hides under the sheet.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setBottomInset(inPlaza(boxed ? 0 : coveredFoot));
	});

	// On a computer, the entry and "Before you play" are a title card at the screen's left, which the
	// camera keeps the player clear of; on a phone, the box over the sheet clears it.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setLeftInset(inPlaza(titleCardCover(layout, asking)));
	});

	// The names over the avatars grow with the interface, though the plaza keeps the screen's pixels.
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.setInterfaceScale(scale);
	});

	// The sheets about the player: Emotes, "Your profile" with its steps, and the Shop, over Emotes or
	// in the profile's place. While one shows in the plaza, the 3D plaza's camera comes in close on
	// the player, turned to it, where they see each gesture and each pick on their avatar: on a
	// computer, clear of the panel at the right, and on a phone held upright, in the box over the
	// sheet, in the table's place. It goes back as the sheet closes, and at a table, nothing changes.
	// Without the 3D plaza, the Shop's own preview is all there is.
	const aboutPlayer = $derived(momentsOpen || profileOpen || wearing !== null);
	const characterSide = $derived.by(() => {
		const side = characterCover(layout, aboutPlayer && shown && !atTable, boxed);
		return side === null ? null : inPlaza(side);
	});
	$effect(() => {
		if (plaza.kind === 'drawn') plaza.plaza.lookAtPlayer(characterSide);
	});

	// Not before the plaza shows, which comes after the first screen. A plaza that draws on the CPU
	// would stall compiling the renderer's programs too, and the flat portrait costs it nothing.
	$effect(() => {
		portraits.setMode(
			plaza.kind === 'loading'
				? 'wait'
				: plaza.kind === 'drawn' && !plaza.plaza.software
					? '3d'
					: 'flat',
		);
	});

	$effect(() => {
		document.documentElement.lang = localeTag(i18n.locale);
	});

	// A part of the screen that goes away gives up the focus. It's inert as it goes, but browsers
	// without inert would keep a control in it focused, for Enter to press.
	const giveUpFocus = (away: boolean) => (element: HTMLElement) => {
		const focused = document.activeElement;
		if (away && focused instanceof HTMLElement && element.contains(focused)) focused.blur();
	};

	// What had the focus as the player sat at a table, as Play or the 2D plaza's button, takes it back
	// as they come back to the plaza, as a layer gives it back to what opened it: once the plaza is
	// within reach again, and only while nothing else has it. Play in its new self, since the bar
	// draws it anew. So where the player is taken back under Friends, which opens to say why, as when
	// the server refuses Play's room, Play takes it once Friends closes: nothing had the focus as
	// Friends opened, the table having taken it from Play, so Friends gives it back to nothing.
	let playButton = $state<HTMLButtonElement>();
	let seatedFrom: { readonly focused: Element | null; readonly play: boolean } | undefined;
	$effect.pre(() => {
		if (!atTable) return;
		// Before the plaza's controls give the focus up, as the table opens.
		untrack(() => {
			const focused = document.activeElement;
			seatedFrom = { focused, play: focused !== null && focused === playButton };
		});
	});
	$effect(() => {
		if (atTable || covered || asking || seatedFrom === undefined) return;
		const { focused, play } = seatedFrom;
		seatedFrom = undefined;
		// Once what comes back within reach is, as a layer gives the focus back once it closed.
		void tick().then(() => {
			const back = play ? playButton : focused;
			const now = document.activeElement;
			if (now !== null && now !== document.body) return;
			if (back instanceof HTMLElement && back !== document.body && back.isConnected) back.focus();
		});
	});
</script>

<!-- At a table, the sky under everything, which shows where the plaza moves away from the table's
     panel over it; and around the plaza's box over a sheet. -->
<div class={{ backdrop: true, open: atTable || boxed }}></div>

<!-- data-plaza says how the plaza is going: loading, drawn, or 2d once the 2D plaza shows. -->
<div
	class={{
		plaza: true,
		strip: atTable,
		column: layout === 'computer',
		band,
		moment: grown,
		stowed: plazaHidden || watching || tooSlow || typingAside || gameAlone,
		typing: typingAside,
		boxed: boxed && shown,
		aside: box === 'away',
	}}
	style:--sheet-stand="{sheetStand?.height ?? 0}px"
	data-plaza={plaza.kind}
	{@attach attachPlaza}
></div>

<!-- Over the plaza, the row of the room's chip, or the Daily Trivia's chip, and the gear, which the
     page's heading names, unseen; or before the plaza shows, the first screen over the splash,
     unseen but for the sign-in's way on where it stopped, at its top, as over the plaza: nothing
     that can't be pressed yet, or that would go as the plaza comes. Screen readers hear how it
     loads. -->
<main
	class={{ over, away: atTable }}
	{@attach inertWhile(atTable || covered)}
	{@attach measureBar}
	{@attach giveUpFocus(atTable)}
>
	<h1>{i18n.t('app.name')}</h1>
	{#if over}
		<div class="chips">
			<!-- While the player's room comes, as their own as the page opens, or as they go home, the
			     chip's shape holds its place, and the chip fades in where it stood. -->
			<!-- Not under the entry, which says the player gets in on its own "Play". -->
			<Wait
				value={entry ? undefined : chipRoom}
				waiting={roomsNow.kind === 'finding' && !entry}
				label={i18n.t('room.loading')}
			>
				{#snippet shape()}
					<span class="chip-shape">
						<Skeleton surface height="var(--ui-size-float)" radius="float" />
					</span>
				{/snippet}
				{#snippet children(room)}
					<RoomChip
						{i18n}
						code={room.code}
						{crowd}
						{online}
						public={roomPublic}
						open={friendsOpen}
						onclick={() => friends.setOpen(true)}
					/>
				{/snippet}
			</Wait>
			{#if codeOffered}
				<Button
					variant="secondary"
					small
					haspopup="dialog"
					onclick={() => {
						codeFirst = true;
						friends.setOpen(true);
					}}
				>
					{i18n.t('room.haveCode')}
				</Button>
			{/if}
			{#if dailyShown}
				<DailyChip
					{i18n}
					status={daily.status}
					open={dailyOpen}
					onPlay={() => daily.screen.setOpen(true)}
				/>
			{/if}
			{#if player && streaming}
				<StreamerChip {i18n} open={streamerOpen} onclick={() => streamerSheet.setOpen(true)} />
			{/if}
		</div>
		<div class="settings">
			<IconButton
				icon="gear"
				floating
				label={i18n.t('settings.title')}
				haspopup="dialog"
				expanded={menuOpen}
				onclick={() => menu.setOpen(true)}
			/>
		</div>
	{:else}
		<!-- The same notice as it changes, so that a screen reader reads each change: heard while it
		     signs in, which the splash's dots show, and seen once it stopped. -->
		{#if signingStatus}
			<div class={{ signing: true, unseen: signingStatus.kind === 'signingIn' }}>
				<SignInStatus {i18n} state={signingStatus} onRetry={() => void signIn?.retry()} />
			</div>
		{/if}
		<div class="about">
			<!-- Empty once the platform is ready: the screen never says where the app runs. -->
			{#if ready}
				<p role="status">
					{#await ready}
						{i18n.t('status.loading', { platform: where })}
					{:catch}
						{i18n.t('status.error', { platform: where })}
					{/await}
				</p>
			{/if}
			{#if plaza.kind === 'loading'}
				<p role="status">{i18n.t('plaza.loading')}</p>
			{/if}
		</div>
	{/if}
</main>

<!-- Over everything but the notices and what covers the screen, and taking no press: falling once,
     where the 3D plaza doesn't draw the entrance of one of Partydita's team, with less motion not at
     all. -->
{#if teamConfetti !== undefined}
	<div class="team-confetti" aria-hidden="true">
		{#key teamConfetti}
			{#await import('@partydita/game-kit/Confetti') then { default: Confetti }}
				<Confetti />
			{/await}
		{/key}
	</div>
{/if}

<!-- There before the notice, so that a screen reader reads it as it shows, and the focus stays put.
     Over the plaza, that the platform is getting ready, and how the player's sign-in goes, as the
     first screen says them, come first. -->
<div
	class="notices"
	role="status"
	style:top="{barHeight}px"
	{@attach inertWhile(covered)}
	{@attach borderHeight((height) => (noticeHeight = height))}
>
	{#if over}
		{#if ready}
			{#await ready}
				<Notice icon="reload" title={i18n.t('status.loading', { platform: where })} />
			{:catch}
				<Notice icon="help" title={i18n.t('status.error', { platform: where })} />
			{/await}
		{/if}
		{#if !player && signingStatus}
			<SignInStatus {i18n} state={signingStatus} own={false} onRetry={() => void signIn?.retry()} />
		{/if}
	{/if}
	{#if versionNotice}
		<VersionNotice {i18n} relaunch={platform.relaunch} />
	{/if}
	{#if softwareNotice}
		<SoftwareNotice {i18n} help={platform.hardwareAccelerationHelp} onDismiss={dismissSoftware} />
	{/if}
	{#if termsNotice}
		<TermsNotice {i18n} onReview={consent.review} />
	{/if}
	{#if streamers}
		<LiveNotice {i18n} names={streamers} onDismiss={liveNote.dismiss} />
	{/if}
	{#if reconnectingNotice}
		<ReconnectingNotice {i18n} />
	{/if}
	{#if roomMove && !atTable && roomsNow.kind === 'room'}
		<MoveNotice {i18n} move={roomMove} clock={roomsNow.connection.clock} onStay={stayHere} />
	{/if}
	{#if !atTable}
		{@render activityNotices()}
	{/if}
	{#if newHost && !atTable}
		<HostNotice text={newHost} />
	{/if}
	{#if liveEndText && !atTable}
		<Notice aria-hidden="true" icon="camera" title={liveEndText} />
	{/if}
	{#if teamText && !atTable}
		<Notice aria-hidden="true" icon="party" title={teamText} />
	{/if}
	{#if movingTo && !atTable}
		<!-- Until the game ends, where Invite's move goes, over how the invite went. -->
		<Notice icon="lock" title={i18n.t('room.inviteAfterGame')} line={invitedNote || undefined} />
	{:else if invitedNote}
		<Notice icon="share" title={invitedNote} />
	{/if}
	{#if missingGame && !atTable && !asking}
		<MissingGame {i18n} relaunch={platform.relaunch} reached={!covered} />
	{/if}
</div>

<!-- Who hosts the room, for screen readers, here alone, so that they hear it once wherever it shows,
     and as the player sits or stands up meanwhile. There before it, and never inert. -->
<p class="spoken" role="status">{newHost}</p>
<!-- The same for the notice that the room's stream ended. -->
<p class="spoken" role="status">{liveEndText}</p>
<!-- And for the notice that one of Partydita's team came in. -->
<p class="spoken" role="status">{teamText}</p>
<!-- And for a public room's move, at a table. -->
<p class="spoken" role="status">{roomMoveText}</p>
<!-- And for the offer of a public room in an Activity, and the way back from one, at a table. -->
<p class="spoken" role="status">{activityText}</p>

{#if flat}
	<!-- What the chips, the gear, their notices and the bar at the foot cover is left out of where the
	     focus, or a scroll into view, brings a control of the plaza, so that it never lands under
	     them. -->
	<div
		class={{ flat: true, boxed, aside: box === 'away' }}
		style:--sheet-stand="{sheetStand?.height ?? 0}px"
		style:scroll-padding-top="{topCover}px"
		style:scroll-padding-bottom="{coveredFoot}px"
		{@attach inertWhile(atTable || covered || asking)}
		{@attach giveUpFocus(atTable)}
	>
		<!-- Clear of the chip and the gear, and of the notices under them while they show, and of the
		     bar at the foot, which hides under the sheet that boxes it. -->
		<Plaza2D
			{i18n}
			bar={topCover}
			foot={boxed ? 0 : coveredFoot}
			{why}
			members={rosterState.current}
			said={momentsState.current.said}
			game={game && sayGame(i18n, game.name)}
			onSit={play.sit}
			onShow={why === 'off'
				? () => graphics.set('auto')
				: why === 'tooSlow'
					? () => showAgain?.()
					: undefined}
		/>
	</div>
{/if}

<!-- At the plaza's foot, over the plaza, 3D or 2D: the bar; or on a computer, the dock and Play. Only
     they take presses: around them, the plaza does. -->
{#if barShown && player}
	<div
		class={{ 'plaza-foot': true, under: covered }}
		{@attach inertWhile(covered)}
		{@attach borderHeight((height) => (footHeight = height))}
	>
		<div class="dock">
			<PlazaBar
				{i18n}
				{layout}
				{player}
				coins={gestureShopState.current.shop?.coins}
				canPlay={roomsNow.kind !== 'waiting'}
				busy={playing}
				tip={tipState.current}
				{join}
				night={nightOver}
				invite={inviteFromBar}
				{inviteWaits}
				{profileOpen}
				moments={momentsButton}
				pinata={swing}
				onPlay={play.press}
				onProfile={() => myProfile.setOpen(true)}
				onCloseTip={playTip.close}
				bind:playElement={playButton}
			/>
		</div>
	</div>
{/if}

<!-- Under the strip, or beside its band, or beside a computer's column, over the plaza, or the whole
     screen when there's no plaza to show. Out of reach while the end-of-round moment plays over it,
     so that A and Enter skip the moment rather than press a control under it. A swipe down on the
     table's panel, as tall as what shows of it, moves the whole table, whose own move takes it
     back up, or on down to the plaza. -->
<div
	bind:this={tableBox}
	class={{
		table: true,
		open: atTable || warming,
		over: (atTable || warming) && beside,
		warming,
		cooling,
		column,
		band,
		full: !beside,
		moment: grown,
		typing: typingAside,
	}}
	style:--visible-top={typingAside ? `${tight}px` : undefined}
	{@attach inertWhile(!tableReached)}
	{@attach giveUpFocus(!atTable || moment !== null)}
>
	<div
		class="region"
		{@attach swipeDown({ close: views.back, can: () => panelSwipes, moves: () => tableBox })}
	>
		<!-- At the top of what shows of the game's screen, or the table's panel, over it, and letting
		     every press through to it: over its header, never its foot, where a phone's field and
		     buttons are fixed. -->
		{#if (newHost || liveEndText || teamText) && atTable}
			<div class="over-table">
				<div class="stack">
					{#if newHost}
						<HostNotice text={newHost} />
					{/if}
					{#if liveEndText}
						<Notice aria-hidden="true" icon="camera" title={liveEndText} />
					{/if}
					{#if teamText}
						<Notice aria-hidden="true" icon="party" title={teamText} />
					{/if}
				</div>
			</div>
		{/if}
		<GameScreen
			{i18n}
			{host}
			state={hosted}
			shown={gameShown}
			strip={gameStrip ? shape.kind : null}
			alone={gameAlone}
			canHide={shown && !watching && !gameAlone}
			{plazaHidden}
			tooSlow={tooSlowAtTable}
			live={roomLive}
			audience={audienceCount}
			final={finalOn}
			watching={game?.watching ?? false}
			nextRound={game?.nextRound ?? false}
			muted={volume.current === 'off'}
			{soundOpen}
			bind:typing
			bind:tight
			aside={typingAside}
			onBack={views.back}
			onTogglePlaza={() => views.setPlazaHidden(!plazaHidden)}
			onSound={() => soundMenu.setOpen(true)}
			moments={momentsButton}
			relaunch={platform.relaunch}
		/>
		{#if panelTable && !gameShown}
			<TablePanel
				games={listedGames(games)}
				{i18n}
				connection={roomsNow.kind === 'room' ? roomsNow.connection : undefined}
				kept={paused?.room}
				{creating}
				launch={launchLobby}
				lobby={GameLobby}
				lobbyFailed={lobbyCode.failed}
				onRetryLobby={fetchLobby}
				{daily}
				relaunch={platform.relaunch}
				canHide={shown && !watching}
				{plazaHidden}
				{beside}
				tooSlow={tooSlowAtTable}
				onBack={views.back}
				onTogglePlaza={() => views.setPlazaHidden(!plazaHidden)}
				moments={momentsButton}
				notice={missingGame || roomMove || offer || goingBack !== undefined
					? atTableNotices
					: undefined}
				onReady={readyTable}
			/>
		{/if}
	</div>
</div>

{#snippet atTableNotices()}
	{#if missingGame}
		<MissingGame {i18n} relaunch={platform.relaunch} reached={tableReached} />
	{/if}
	{#if roomMove && roomsNow.kind === 'room'}
		<MoveNotice {i18n} move={roomMove} clock={roomsNow.connection.clock} onStay={stayHere} />
	{/if}
	{@render activityNotices()}
{/snippet}

<!-- Inside an Activity: the offer of a public room, with the nickname the player would play under,
     whose Change opens the account screen; and the way back to the Activity's room. -->
{#snippet activityNotices()}
	{#if offer && player}
		<PublicOfferCard
			{i18n}
			{offer}
			name={player.name}
			onGo={() => void activity.offer.go()}
			onChange={() => account.setOpen(true)}
			onClose={activity.offer.close}
		/>
	{/if}
	{#if goingBack !== undefined}
		<CallReturnNotice
			{i18n}
			until={goingBack}
			now={activity.back.now}
			onStay={activity.back.stay}
		/>
	{/if}
{/snippet}

<!-- After the table's panel, so that where it goes over the plaza, they still cover it as it goes. -->
{#if entry}
	<div {@attach inertWhile(covered)}>
		<!-- Clear of the gear, and of the notices under it while they show. -->
		<Entry
			{i18n}
			{withLaterTexts}
			{session}
			{arrival}
			invited={invitedRoom(roomsNow)}
			{openPage}
			top={barHeight + noticeHeight}
			{signInWith}
			signInFailure={back?.kind === 'failed' ? back : undefined}
			pickUpAgain={webSignIn?.pickUpAgain}
			toAccount={toAccountState?.current ?? false}
			deleted={deletedState.current}
			onMaintenance={(step) => maintenance.report(step)}
			onOutdated={() => version.outdated()}
			relaunch={platform.relaunch}
			chooseStart={friendsStart.choose}
			friendsChosen={friendsStart.chosen}
			onPlay={playFromEntry}
			{rooms}
			threeD={shown}
		/>
	</div>
{:else if asker}
	<div {@attach inertWhile(covered)}>
		<!-- Clear of the gear, and of the notices under it while they show. -->
		<BeforeYouPlay
			{i18n}
			{openPage}
			top={barHeight + noticeHeight}
			changed={termsChanged}
			onAccept={asker.accept}
			onNotNow={asker.notNow}
			onMaintenance={(step) => maintenance.report(step)}
		/>
	</div>
{/if}

<MomentLayer {i18n} {moment} onSkip={() => host.skipMoment()} />

<!-- After the bar, so that it goes over it, and before the menus and dialogs, which go over it. A
     guest keeps what they play by signing in where the platform can sign them in here. At a
     computer's table, at the screen's left foot, clear of the table's strip and controls. -->
<AfterGameLayer
	{i18n}
	{withLaterTexts}
	{afterGame}
	guest={player?.kind === 'guest' && signInWith !== undefined}
	{covered}
	place={afterGamePlace(layout, atTable, beside)}
/>

<!-- Friends: the room's panel, from the room's chip, or where home couldn't come, why, with the ways
     into a room, which no longer sits over the plaza. Under what it opens, which keeps it out of
     reach while it shows, as a member's menu, "Leave" or the QR code, and kept behind the
     maintenance screen, so that what the player typed stays. -->
{#if friendsOpen}
	<Friends
		{i18n}
		room={roomsNow.kind === 'room' ? roomsNow : undefined}
		lastRoom={inRoom.lastRoom}
		covered={layered}
		busy={roomsNow.kind === 'room' && roomParts === undefined && roomCode.failed === undefined}
		note={homeNote}
		onLeave={() => leaving.setOpen(true)}
		onLeaveNow={leaveRoom}
		onClose={() => friends.setOpen(false)}
	>
		<!-- A block, so that the panel in it is as wide as the sheet, which its own margins would
		     otherwise shrink to what it holds. -->
		<div>
			{#if roomsNow.kind === 'room' && roomParts}
				<roomParts.RoomPanel
					{i18n}
					room={roomsNow.room}
					connection={roomsNow.connection}
					{games}
					invite={inRoom.invite}
					copyLink={inRoom.copyLink}
					publicInvite={inRoom.publicInvite}
					inviteFirst={inviteFirst.current}
					{codeFirst}
					profile={inRoom.profile}
					lastRoom={inRoom.lastRoom}
					{community}
					daily={daily.status}
					roster={rosterState.current}
					move={inRoom.move}
					elsewhere={{ ways: publicWays.ways, people: publicWays.people, home: rooms.home }}
					onDaily={() => daily.screen.setOpen(true)}
					onMember={(id) => {
						member = id;
						inRoom.members.setOpen(true);
					}}
					onProfile={() => myProfile.setOpen(true)}
					onAudience={() => inRoom.audience.setOpen(true)}
					onQr={() => inRoom.qr.setOpen(true)}
					onLeaveNow={leaveRoom}
					onWatch={watchable === undefined ? undefined : () => views.watch(watchable)}
					{version}
					relaunch={platform.relaunch}
				/>
			{:else if roomsNow.kind === 'room' && roomCode.failed}
				<ChunkFailureNote
					{i18n}
					failed={roomCode.failed}
					relaunch={platform.relaunch}
					onRetry={fetchRoomParts}
				/>
			{:else if roomsNow.kind === 'failed' || (roomsNow.kind === 'finding' && !roomsNow.back)}
				<!-- Where home couldn't come, and as the player tries again from here. -->
				<JoinRoom
					{i18n}
					standing={roomsNow}
					onRetry={() => void rooms.retry()}
					onJoin={rooms.join}
				/>
			{:else if roomsNow.kind !== 'waiting'}
				<Wait waiting label={i18n.t('room.loading')}>
					{#snippet shape()}
						<RoomShape />
					{/snippet}
				</Wait>
			{/if}
		</div>
	</Friends>
{/if}

<!-- While the maintenance screen or the platform's error shows, the menu waits behind it, out of the
     controls' reach; and behind the question before streamer mode goes off, inert. -->
{#if menuOpen && !halted}
	<div {@attach inertWhile(liveOffOpen)}>
		<SettingsMenu
			{i18n}
			relaunch={platform.relaunch}
			{graphics}
			size={interfaceSize.available ? interfaceSize : undefined}
			{volume}
			{build}
			streamer={player === undefined
				? undefined
				: {
						mode: streamerMode,
						turn: turnStreamer,
						secrets: secretGames,
						games: secretCardGames(games),
					}}
			community={community.links}
			{openPage}
			ways={publicWays.ways}
			claimBack={menu.claimBack}
			onClose={() => menu.setOpen(false)}
		/>
	</div>
{/if}

{#if soundOpen && !halted}
	<SoundMenu {i18n} {volume} onClose={() => soundMenu.setOpen(false)} />
{/if}

<!-- Open through a pick, for the next one, while the plaza shows the player making it. Kept behind
     the Shop opened from it, inert, and with the Shop behind the maintenance screen, so that the Shop
     closes back to the gesture it was opened on. -->
{#if momentsOpen && (!halted || shopGesture !== undefined)}
	<div {@attach inertWhile(halted || shopGesture !== undefined)}>
		<MomentsSheet
			{i18n}
			shop={gestureShopState.current.shop}
			refused={gestureShopState.current.refused}
			onGesture={(gesture) => moments.room.gesture(gesture)}
			onPhrase={(phrase) => moments.room.phrase(phrase)}
			onShop={moments.shopSheet.open}
			onClose={() => moments.menu.setOpen(false)}
		/>
	</div>
{/if}

<!-- Over the gestures' sheet, on the gesture pressed there, whose tab it opens on: Back, Escape, B,
     a tap outside and a save go back to the sheet. Kept behind the maintenance screen, inert, so that
     a purchase that met it is what that screen's "Try again" runs again. -->
{#if shopGesture !== undefined && player}
	<div {@attach inertWhile(halted)}>
		<Sheet
			title={i18n.t('shop.title')}
			close={i18n.t('shop.close')}
			back={i18n.t('shop.backToMoments')}
			onBack={moments.shopSheet.close}
			fills
			busy={ShopStep === undefined && shopCode.failed === undefined}
			onClose={moments.shopSheet.close}
		>
			{#if shopCode.failed}
				<ChunkFailureNote
					{i18n}
					failed={shopCode.failed}
					relaunch={platform.relaunch}
					onRetry={fetchShop}
				/>
			{:else if ShopStep}
				<ShopStep
					{i18n}
					{session}
					{player}
					threeD={plaza.kind !== '2d'}
					shop={moments.shop}
					opensOn="gestures"
					picks={shopGesture}
					shown={shopShaped}
					onSaved={moments.shopSheet.close}
					onTry={(character) => (wearing = character)}
					onPlay={playOnPlayer}
					onMaintenance={(step) => maintenance.report(step)}
				/>
			{:else}
				<Wait
					waiting
					label={i18n.t('shop.loading')}
					onLook={(look) => (shopShaped = look === 'shape')}
				>
					{#snippet shape()}
						<ShopShape />
					{/snippet}
				</Wait>
			{/if}
		</Sheet>
	</div>
{/if}

<!-- Behind the question before streamer mode goes off, inert. -->
{#if streamerOpen && !halted}
	<div {@attach inertWhile(liveOffOpen)}>
		<StreamerSheet
			{i18n}
			mode={streamerMode}
			onTurn={turnStreamer}
			secrets={secretGames}
			games={secretCardGames(games)}
			onClose={() => streamerSheet.setOpen(false)}
		/>
	</div>
{/if}

<!-- Over the switch that asked it, in the settings or streamer mode's sheet. -->
{#if liveOffOpen && !halted}
	<LiveOff
		{i18n}
		room={stayRoom}
		onTurnOff={() => {
			liveOff.setOpen(false);
			streamerMode.set(false);
		}}
		onCancel={() => liveOff.setOpen(false)}
	/>
{/if}

{#if leavingOpen && !halted && roomsNow.kind === 'room'}
	<LeaveRoom
		{i18n}
		connection={roomsNow.connection}
		onStay={() => leaving.setOpen(false)}
		onLeave={() => {
			leaving.setOpen(false);
			leaveRoom();
		}}
	/>
{/if}

{#if moveAsking && !halted && roomParts}
	<roomParts.MoveRoom
		{i18n}
		name={moveSays.named ? player?.name : undefined}
		leaving={moveSays.leaving}
		onGo={inRoom.move.go}
		onStay={() => inRoom.move.back()}
	/>
{/if}

{#if qrOpen && !halted && roomsNow.kind === 'room'}
	<RoomQr
		{i18n}
		code={roomsNow.room.code}
		link={inRoom.linkTo(roomsNow.room.code)}
		{version}
		relaunch={platform.relaunch}
		onClose={() => inRoom.qr.setOpen(false)}
	/>
{/if}

<!-- Kept behind the maintenance screen, inert, so that the card it asked for is what that screen's
     "Try again" asks for again: unmounted, it would stop asking, and come back to ask anew. Its code
     came with the room's panel, from whose rows it opens. -->
{#if memberOpen && member !== undefined && roomsNow.kind === 'room' && roomParts}
	<div {@attach inertWhile(halted)}>
		<roomParts.MemberMenu
			{i18n}
			connection={roomsNow.connection}
			{member}
			{games}
			{cardOf}
			claimBack={inRoom.members.claimBack}
			covered={halted}
			relaunch={platform.relaunch}
			onClose={() => inRoom.members.setOpen(false)}
		/>
	</div>
{/if}

<!-- Kept behind the maintenance screen, inert, as a member's menu is. Until its code is there, a
     sheet with the list's own head says it's on its way, or that it couldn't come. -->
{#if audienceOpen && roomsNow.kind === 'room'}
	<div {@attach inertWhile(halted)}>
		{#if AudienceList}
			<AudienceList
				{i18n}
				connection={roomsNow.connection}
				claimBack={inRoom.audience.claimBack}
				covered={halted}
				onClose={() => inRoom.audience.setOpen(false)}
			/>
		{:else}
			<Sheet
				title={i18n.t('roomAudience.count', { count: audienceCount })}
				icon="eye"
				back={i18n.t('roomAudience.back')}
				onBack={() => inRoom.audience.setOpen(false)}
				close={i18n.t('member.close')}
				busy={audienceCode.failed === undefined}
				onClose={() => inRoom.audience.setOpen(false)}
			>
				{#if audienceCode.failed}
					<ChunkFailureNote
						{i18n}
						failed={audienceCode.failed}
						relaunch={platform.relaunch}
						onRetry={fetchAudienceList}
					/>
				{:else}
					<Wait waiting label={i18n.t('roomAudience.loading')}>
						{#snippet shape()}
							<AudienceShape />
						{/snippet}
					</Wait>
				{/if}
			</Sheet>
		{/if}
	</div>
{/if}

<!-- Kept behind the account screen opened from it, the dialog with a link's address and the
     maintenance screen, inert. -->
{#if profileOpen && player}
	<div {@attach inertWhile(halted || accountOpen || blockedAddress !== undefined)}>
		<Sheet
			title={profileStep?.title ?? i18n.t('profile.title')}
			close={i18n.t('profile.close')}
			back={profileStep && i18n.t('profile.backToProfile')}
			onBack={profileStep?.back}
			fills={profileStep?.fills ?? false}
			busy={(ProfileScreen === undefined && profileCode.failed === undefined) || profileLoading}
			onClose={() => myProfile.setOpen(false)}
		>
			{#if profileCode.failed}
				<ChunkFailureNote
					{i18n}
					failed={profileCode.failed}
					relaunch={platform.relaunch}
					onRetry={fetchProfile}
				/>
			{:else}
				<!-- One shape, from the press until the profile's code and what it shows are both there:
				     the profile mounts under it as its code comes, to ask for itself, and draws nothing
				     until the shape goes. -->
				<Wait
					waiting={profileWaits(ProfileScreen !== undefined, profileCovered, profileComing)}
					label={i18n.t('profile.loading')}
					onLook={(look) => (profileCovered = look !== 'over')}
				>
					{#snippet shape()}
						<ProfileShape shape={profileShape(player, signInWith !== undefined)} />
					{/snippet}
				</Wait>
				{#if ProfileScreen}
					<ProfileScreen
						{i18n}
						{session}
						{player}
						{games}
						threeD={plaza.kind !== '2d'}
						{signInWith}
						editing={accountOpen}
						onEdit={() => account.setOpen(true)}
						onMaintenance={(step) => maintenance.report(step)}
						onLoading={(loading) => (profileLoading = loading)}
						live={youLive}
						links={community.links}
						claimBack={myProfile.claimBack}
						onStep={(step) => (profileStep = step)}
						onTry={(character) => (wearing = character)}
						onPlay={playOnPlayer}
						shop={moments.shop}
						onComing={(coming) => (profileComing = coming)}
						covered={profileCovered}
					/>
				{/if}
			{/if}
		</Sheet>
	</div>
{/if}

<!-- Kept behind the maintenance screen, inert, so that a call that met it is what that screen's
     "Try again" runs again. -->
{#if dailyOpen}
	<div {@attach inertWhile(halted)}>
		<DailyFrame
			{i18n}
			{withLaterTexts}
			{session}
			shop={moments.shop}
			status={daily.status}
			share={daily.share}
			instance={daily.instance}
			channel={daily.channel}
			claimBack={daily.screen.claimBack}
			{version}
			relaunch={platform.relaunch}
			onClose={() => daily.screen.setOpen(false)}
			onMaintenance={(step) => maintenance.report(step)}
			onTerms={() => {
				daily.screen.setOpen(false);
				consent.refused();
			}}
		/>
	</div>
{/if}

<!-- Over the game, and kept behind the maintenance screen, inert, as the Daily Trivia is. A new
     result shared is drawn anew. -->
{#if shared !== null}
	<div {@attach inertWhile(halted)}>
		<Sheet
			title={i18n.t('share.share')}
			close={i18n.t('shareImage.close')}
			busy={ShareImage === undefined && shareCode.failed === undefined}
			onClose={() => sharing.close()}
		>
			<!-- While its code comes, the image's shape, in its place. -->
			<Wait
				value={ShareImage}
				waiting={shareCode.failed === undefined}
				label={i18n.t('shareImage.drawing')}
			>
				{#snippet shape()}
					<div class="image-shape">
						<ImagePlace size={imageSizeOf(shared.result)}>
							<Skeleton surface height="100%" radius="card" />
						</ImagePlace>
					</div>
				{/snippet}
				{#snippet children(Image)}
					{#key shared}
						<Image
							{i18n}
							{shared}
							game={sayGame(i18n, gameNameOf(games, shared.game))}
							imageShare={platform.imageShare}
							{portraits}
							onShared={() => sharing.close()}
						/>
					{/key}
				{/snippet}
			</Wait>
			{#if shareCode.failed}
				<ChunkFailureNote
					{i18n}
					failed={shareCode.failed}
					relaunch={platform.relaunch}
					onRetry={fetchShare}
				/>
			{/if}
		</Sheet>
	</div>
{/if}

<!-- Kept behind the maintenance screen, inert, so that what the player wrote there stays, and behind
     the dialog with the address of one of its links. -->
{#if accountOpen}
	<div {@attach inertWhile(halted || blockedAddress !== undefined)}>
		<AccountScreen
			{i18n}
			{withLaterTexts}
			{session}
			entry={hasEntry(platform.identity)}
			fromProfile={profileOpen}
			{signInWith}
			signInFailure={back?.kind === 'failed' && webSignIn?.destination.open === 'account'
				? back
				: undefined}
			pickUpAgain={webSignIn?.pickUpAgain}
			claimBack={account.claimBack}
			{openPage}
			{version}
			relaunch={platform.relaunch}
			onClose={() => account.setOpen(false)}
			onDeleted={deletedNotice.deleted}
			onMaintenance={(step) => maintenance.report(step)}
		/>
	</div>
{/if}

<!-- Over the screen whose link a controller pressed: the entry, "Before you play", the room's panel,
     "Your profile" or the account screen, which wait behind it, inert. -->
{#if blockedAddress !== undefined && !halted}
	<BlockedLinkDialog
		{i18n}
		address={blockedAddress}
		copy={copyText}
		onClose={() => blockedLink.close()}
	/>
{/if}

<!-- Over the plaza and its controls, under the sheets and dialogs, which it opens, and kept out of
     reach while any of them shows. -->
{#if suspension}
	<div {@attach inertWhile(layered)}>
		{#if SuspendedScreen}
			<SuspendedScreen
				{i18n}
				ban={suspension}
				open={community.links.open}
				onDaily={dailyState.current.kind === 'today' ? () => daily.screen.setOpen(true) : undefined}
				onAccount={() => account.setOpen(true)}
			/>
		{:else if suspendedCode.failed}
			<div class="suspended-failed">
				<ChunkFailureNote
					{i18n}
					failed={suspendedCode.failed}
					relaunch={platform.relaunch}
					onRetry={suspendedCode.fetch}
				/>
			</div>
		{/if}
	</div>
{/if}

{#if down && !failed}
	<MaintenanceScreen
		{i18n}
		trying={maintenanceState.current.trying}
		onRetry={() => void maintenance.retry()}
	/>
{:else if paused && !failed}
	<PauseLayer {i18n} {paused} onAgain={pause.again} onLeave={leavePaused} />
{/if}

{#if failed && platform.lifecycle.available}
	<PlatformFailed
		{i18n}
		platform={where}
		failure={platform.lifecycle.failure}
		onLeave={onLeaveFailed}
	/>
{/if}

{#if readout && plaza.kind === 'drawn'}
	<div class="readout" style:--foot="{coveredFoot}px" {@attach readout(plaza.plaza)}></div>
{/if}

<style>
	/* The theme's sky behind everything, at least as tall as the screen, its foot's color going on
	   under a page longer than that, and its words. One theme, a dark one, for the browser's own
	   controls too. Roboto, the app's own, as every game's theme draws in: the system's font only
	   while it comes, or for a character it lacks. On a big computer's screen, the whole interface
	   drawn scaled to it, by the page's zoom: laid out, it's the size it grows past, so that every
	   piece keeps its proportions and every measure and press agrees with what's drawn; but the
	   screen's viewport units are the screen's, which the interface divides by it. The 3D plaza and
	   the splash keep the screen's own pixels (below). */
	:global(html) {
		zoom: var(--ui-scale);
		min-height: 100%;
		background-color: var(--ui-sky-bottom);
		background-image: var(--ui-sky);
		background-repeat: no-repeat;
		color: var(--ui-text);
		color-scheme: dark;
		font-family: var(--ui-font);
		line-height: 1.4;
		-webkit-text-size-adjust: 100%;
		text-size-adjust: 100%;
	}

	:global(body) {
		margin: 0;
		/* The strip's height at a table: the same share of every screen's height. It's a height in
		   viewport units because the panel's padding reads it too, and a padding's percentage is of
		   the width. Safari before 15.4 has no dvh and keeps vh. */
		--strip: calc(30vh / var(--ui-scale));
		/* How the views move into each other: the strip and the panel share it, and it's about as
		   long as the plaza's camera takes to move. Its length, --move-length, and its easing,
		   --move-ease, are set from the script. --move-time is how long it takes now: none with less
		   motion (below). */
		--move-time: var(--move-length);
		--move: var(--move-time) var(--move-ease);
		/* The slim band the strip along the top shrinks to while a game needs the screen's height: as
		   tall as the game's screen's buttons stacked two to a side, which take --band-side on each
		   side of it. */
		--band: 100px;
		--band-side: 60px;
	}

	/* The splash keeps the screen's own pixels too, as it drew before the page's zoom came. */
	:global(.splash) {
		zoom: calc(1 / var(--ui-scale));
	}

	@supports (height: 1dvh) {
		:global(body) {
			--strip: calc(30dvh / var(--ui-scale));
		}
	}

	/* With less motion, nothing slides: the views change at once, and what waits for their move's end
	   doesn't wait. The plaza's camera cuts to its new view as they do, so the two change in the
	   same frame. */
	@media (prefers-reduced-motion: reduce) {
		:global(body) {
			--move-time: 0s;
		}
	}

	/* Hidden until its first frame: the screen shows it whole or not at all. At a table it shrinks
	   to the strip, under the table's panel, and further to the band while a game needs the height,
	   or on a computer to a column at the left, beside the panel, and hidden it moves out of sight
	   past the screen's top, its canvas kept. Under a sheet on a phone held upright, it shrinks into
	   a box over the sheet (below). It takes each shape at once, and the plaza moves its picture
	   there on the views' move, in a canvas that keeps the larger shape until the move ends, so that
	   it's made once a move rather than on every frame of it (the plaza's `move`). Nothing cuts or
	   masks it: a mask over its canvas is composited differently by each graphics card and driver,
	   and what goes over it is drawn on top, as the panel's rounded corners over a phone's strip.
	   While its WebGL context is lost, the canvas is clear, and the sky's top shows through it rather
	   than a blank page. */
	.plaza {
		/* The screen's own pixels, which the page's zoom on a big screen would grow: its canvas draws
		   at the screen's resolution, and its names, its drag's ring and its camera all measure in
		   them. Its column and what covers it, laid out in the interface's pixels, are told it grown. */
		zoom: calc(1 / var(--ui-scale));
		position: fixed;
		z-index: 1;
		top: 0;
		right: 0;
		width: 100%;
		height: 100%;
		background: var(--ui-sky-top);
		transition:
			transform var(--move),
			visibility 0s;
	}

	/* On a phone held upright, under a sheet, the plaza's box, 3D or 2D: the screen's inset inside its
	   sides and its top, within its safe area, and over the sheet, as tall as that leaves it, which
	   is never under its least under the row of the chip and the gear over its top, since the sheet
	   keeps it clear; its corners rounded, and its shadow. The 3D plaza's is the renderer's own size,
	   with its camera on the table under that row: nothing cuts or masks its canvas, and its corners
	   are pieces in the color around it, drawn over the canvas's. The 2D one is the page's own, and
	   its corners cut what it holds. */
	.plaza.boxed,
	.flat.boxed {
		top: calc(var(--ui-size-inset) + env(safe-area-inset-top));
		right: calc(var(--ui-size-inset) + env(safe-area-inset-right));
		width: calc(
			100% - 2 * var(--ui-size-inset) - env(safe-area-inset-left) - env(safe-area-inset-right)
		);
		height: max(
			var(--ui-size-float) + var(--ui-size-box),
			calc(100% - var(--sheet-stand) - 2 * var(--ui-size-inset) - env(safe-area-inset-top))
		);
	}

	/* The 3D box's corners over the canvas's, in the color around it, the backdrop's, from as it
	   shrinks into the box until it has grown back; and its shadow, round them, over them. Over the
	   names too. They're where the plaza's picture is as it moves into the box and out of it, which
	   the plaza says (--plaza-frame), and on the host once it's there. */
	.plaza::before,
	.plaza::after {
		content: '';
		position: absolute;
		z-index: 1;
		inset: var(--plaza-frame, 0);
		visibility: hidden;
		pointer-events: none;
		transition: visibility 0s var(--move-time);
	}

	/* Clear inside the corner's curve, in the backdrop's color outside it: from its own color with no
	   alpha, rather than `transparent`, which older browsers blend through black at the edge. */
	.plaza::before {
		--round: var(--ui-radius-box);
		--outside:
			rgb(var(--ui-sky-top-rgb) / 0%) calc(var(--round) - 0.5px), var(--ui-sky-top) var(--round);
		background:
			radial-gradient(circle at 100% 100%, var(--outside)) left top / var(--round) var(--round)
				no-repeat,
			radial-gradient(circle at 0 100%, var(--outside)) right top / var(--round) var(--round)
				no-repeat,
			radial-gradient(circle at 100% 0, var(--outside)) left bottom / var(--round) var(--round)
				no-repeat,
			radial-gradient(circle at 0 0, var(--outside)) right bottom / var(--round) var(--round)
				no-repeat;
	}

	.plaza::after {
		border-radius: var(--ui-radius-box);
		box-shadow: var(--ui-lift-2);
	}

	/* As the box shows, or not, as while it's out of sight. */
	.plaza.boxed::before,
	.plaza.boxed::after {
		visibility: inherit;
		transition: visibility 0s;
	}

	/* Out of sight at once while a phone's keyboard covers part of the page, past the screen's top,
	   and back on the views' move as it closes. */
	.plaza.boxed.aside,
	.flat.boxed.aside {
		transform: translateY(calc(-100% - var(--ui-size-inset) - env(safe-area-inset-top)));
		visibility: hidden;
		transition: none;
	}

	.plaza.strip {
		height: var(--strip);
	}

	/* The test build's film of the plaza: the plaza alone, on the whole screen at a table too, and
	   everything else on the page where it would be, unseen. */
	:global(html[data-film]) .plaza.strip {
		right: 0;
		width: 100%;
		height: 100%;
	}

	:global(html[data-film] body > :not(.plaza)) {
		opacity: 0;
	}

	/* While the game needs the screen's height, the strip along the top shrinks to a slim band,
	   between the game's screen's buttons, which take its sides within the screen's safe area: the
	   band goes up to the screen's edge, as the buttons' foot is a band's height under the area's
	   top. */
	.plaza.strip.band {
		right: calc(var(--band-side) + env(safe-area-inset-right));
		width: calc(
			100% - 2 * var(--band-side) - env(safe-area-inset-left) - env(safe-area-inset-right)
		);
		height: calc(var(--band) + env(safe-area-inset-top));
	}

	/* On a computer, a column at the left, the screen's height, as wide as one constant says, beside
	   the table's panel: it shrinks from the plaza's whole screen with its left edge in place. */
	.plaza.strip.column {
		right: calc(100% - var(--ui-size-plaza-column) * var(--ui-scale));
		width: calc(var(--ui-size-plaza-column) * var(--ui-scale));
		height: 100%;
	}

	/* The end-of-round moment: the strip, its band or the column grows to the whole screen, and back,
	   the table's panel moving out of its way (below). */
	.plaza.strip.moment {
		right: 0;
		width: 100%;
		height: 100%;
	}

	.plaza.stowed {
		transform: translateY(-100%);
		visibility: hidden;
		transition:
			transform var(--move),
			visibility 0s var(--move-time);
	}

	/* Out of the way of the player typing at once, as the keyboard opens, and back on the views' move
	   as it closes. */
	.plaza.typing {
		transition: none;
	}

	.plaza:not([data-plaza='drawn']) {
		visibility: hidden;
	}

	/* On its first frame, the 3D plaza fades in over the splash, which fades out under it, and so
	   does the 2D one as it first shows: its opacity alone, at once with less motion. */
	.plaza[data-plaza='drawn'],
	.flat {
		animation: plaza-in var(--ui-fade) ease-out;
	}

	@keyframes plaza-in {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plaza[data-plaza='drawn'],
		.flat {
			animation: none;
		}
	}

	/* The first screen, over the splash: what it shows, at its top. */
	main {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		/* Safari before 15.4 has no dvh and keeps vh; dvh leaves out a phone's browser bars. */
		min-height: calc(100vh / var(--ui-scale));
		min-height: calc(100dvh / var(--ui-scale));
		/* Within the screen's safe area, clear of a notch, its rounded corners and the home
		   indicator, which the page reaches under (viewport-fit=cover), as everything with controls
		   or words near the screen's edges is. Only what's drawn, as the plaza and the backdrops,
		   goes under them. */
		padding: calc(24px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right))
			calc(24px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
	}

	p {
		margin: 0;
	}

	/* The shared result while its code comes, where its image will say it's drawn. */
	/* As the shared image lays itself out, centered in the sheet (ShareImage.svelte). */
	.image-shape {
		display: grid;
		justify-items: center;
	}

	/* Over the plaza: a row along the top, the room's chip and streamer mode's at its start, and the
	   gear at its end, each on its own surface over the plaza, which shows around them and takes the
	   presses there. Where the chips don't fit beside each other, the second goes under the first.
	   At a table, it rises out of the strip's way. */
	main.over {
		position: fixed;
		z-index: 2;
		inset: 0 0 auto;
		flex-direction: row;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--ui-space-2);
		min-height: 0;
		padding: calc(var(--ui-size-inset-top) + env(safe-area-inset-top))
			calc(var(--ui-size-inset-top) + env(safe-area-inset-right)) 0
			calc(var(--ui-size-inset-top) + env(safe-area-inset-left));
		pointer-events: none;
		transition:
			transform var(--move),
			visibility 0s;
	}

	main.over > * {
		pointer-events: auto;
	}

	main.over.away {
		transform: translateY(-100%);
		visibility: hidden;
		transition:
			transform var(--move),
			visibility 0s var(--move-time);
	}

	/* Kept for screen readers, which announce the page by it: the stage's sign shows the name, and the
	   splash's logo before it. And on the first screen, how it loads, which the splash shows. */
	h1,
	.about,
	.unseen {
		position: absolute;
		margin: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	/* Taps between the chips go through to the plaza too. */
	main.over .chips {
		pointer-events: none;
	}

	.chips > :global(*) {
		pointer-events: auto;
	}

	/* The room's chip's shape, as tall as the chip and about as wide as a room's code and count in its
	   words' type, and on a computer with the face the chip shows of a player alone. */
	.chip-shape {
		display: flex;
		width: 10em;
		font: var(--ui-text-label);
	}

	:global([data-layout='computer']) .chip-shape {
		width: 13em;
	}

	/* The 2D plaza fills the screen under the chip, the gear and the bar, as the 3D one does, and
	   scrolls where it doesn't fit; and as the 3D one does, it shrinks into the box over a sheet, and
	   grows back. A table's panel covers it. */
	.flat {
		position: fixed;
		top: 0;
		right: 0;
		width: 100%;
		height: 100%;
		overflow-y: auto;
		transition:
			height var(--move),
			width var(--move),
			top var(--move),
			right var(--move),
			border-radius var(--move),
			box-shadow var(--move),
			transform var(--move),
			visibility 0s;
	}

	.flat.boxed {
		border-radius: var(--ui-radius-box);
		box-shadow: var(--ui-lift-2);
	}

	/* Under the chip and the gear, over the plaza, 3D or 2D, and as tall as what it holds: none at all
	   when empty.
	   Fixed, it holds its notice's margin, so its height is all that it covers. Taps on its sides
	   go through to the plaza. Each notice is as wide as it leaves on a phone, and on a computer in
	   its middle, as wide as its words. */
	.notices {
		position: fixed;
		z-index: 3;
		right: 0;
		left: 0;
		padding: 0 calc(var(--ui-size-inset) + env(safe-area-inset-right)) 0
			calc(var(--ui-size-inset) + env(safe-area-inset-left));
		pointer-events: none;
	}

	.notices > :global(*) {
		pointer-events: auto;
	}

	/* The whole screen, under the notices, which it falls behind. */
	.team-confetti {
		position: fixed;
		z-index: 3;
		inset: 0;
		pointer-events: none;
	}

	/* Heard, never seen, and out of the page's flow. */
	.spoken {
		position: fixed;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* At the plaza's foot, within the screen's safe area, the bar, or a computer's dock and Play, with
	   nothing over them. Only they take presses: around them, the plaza does. */
	.plaza-foot {
		position: fixed;
		z-index: 3;
		right: 0;
		bottom: 0;
		left: 0;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		padding: 0 calc(var(--ui-size-inset) + env(safe-area-inset-right))
			calc(var(--ui-size-inset) + env(safe-area-inset-bottom))
			calc(var(--ui-size-inset) + env(safe-area-inset-left));
		pointer-events: none;
	}

	.plaza-foot.under {
		visibility: hidden;
	}

	/* On a computer, the dock and Play stay in view beside a panel at the right, and under a question
	   over everything, out of reach until it closes: neither covers them. */
	:global([data-layout='computer']) .plaza-foot.under {
		visibility: visible;
	}

	.dock {
		flex: none;
	}

	/* At a table, the sky's top, under everything: it shows wherever the plaza moves away from the
	   table's panel over it, as it hides or shrinks to the strip or the column, the sky on a computer.
	   And around the plaza's box over a sheet, in one color, which its corners are drawn in. It goes
	   once the move back to the plaza is over. */
	.backdrop {
		position: fixed;
		inset: 0;
		visibility: hidden;
		background: var(--ui-sky-top);
		transition: visibility 0s var(--move-time);
	}

	:global([data-layout='computer']) .backdrop {
		background: var(--ui-sky);
	}

	.backdrop.open {
		visibility: visible;
		transition: visibility 0s;
	}

	/* The table's panel, which rises from below as the plaza shrinks to the strip, and on a computer
	   comes in from the right as it shrinks to the column (below). Over the 3D plaza, after it in the
	   page, it's clear but for the panel, so that the plaza shows around it and takes the taps there:
	   under a phone's strip, the panel's top corners rounded over the strip's foot; and beside a
	   computer's column, from its edge to the screen's, lifted over it. With no plaza to show, it
	   takes the whole screen in the sky's top, over the 2D plaza. As the plaza hides, or the player
	   leaves, it goes back under the plaza and takes its sky only once the views' move is over, so
	   that the plaza slides away under nothing but the panel. Its content keeps within the screen's
	   safe area. Each of its changes takes the views' move, but those the custom properties below
	   make at once: --padding-move, --shown-after and --over-after. */
	.table {
		position: fixed;
		z-index: 0;
		inset: 0;
		box-sizing: border-box;
		padding: var(--strip) env(safe-area-inset-right) env(safe-area-inset-bottom)
			env(safe-area-inset-left);
		overflow: hidden;
		visibility: hidden;
		background-color: var(--ui-sky-top);
		color: var(--ui-text);
		transform: translateY(100%);
		transition:
			transform var(--move),
			left var(--move),
			right var(--move),
			padding var(--padding-move, var(--move)),
			visibility 0s var(--shown-after, var(--move-time)),
			z-index 0s var(--over-after, var(--move-time)),
			background-color 0s var(--over-after, var(--move-time));
	}

	/* On a computer, from the right, and back there: beside the column, from where the panel's edge
	   is the screen's, so that the edge pushes the plaza into the column, as far as the plaza's
	   picture moves on the same move, and lets it out again; with no plaza beside it, the whole
	   screen. One motion, along the screen's width, where the column and the panel lie. It moves by
	   its edges, left and right, rather than a transform, which the browser moves apart from the
	   page, a frame ahead of the plaza's picture: so the two move in the same frames, and no gap
	   opens between them. On a layer of its own, where moving takes no painting, and which holds
	   what's fixed in it, as a transform does. */
	:global([data-layout='computer']) .table {
		right: -100%;
		left: 100%;
		transform: none;
		will-change: transform;
	}

	.table.column {
		right: calc(var(--ui-size-plaza-column) - 100%);
		left: calc(100% - var(--ui-size-plaza-column));
	}

	.table.open {
		--shown-after: 0s;
		right: 0;
		left: 0;
		visibility: visible;
		transform: none;
	}

	.table.over {
		--over-after: 0s;
		z-index: 1;
		background-color: transparent;
		pointer-events: none;
	}

	/* Opened once unseen, for the browser to paint what it holds, and closed at once: nearly
	   transparent rather than not at all, which the browser wouldn't paint, and with no move either
	   way. */
	.table.warming,
	.table.cooling {
		opacity: 0.002;
		pointer-events: none;
		transition: none;
	}

	/* Under a phone's strip, its top a panel's radius over the strip's foot. */
	.table.open.over {
		padding-top: calc(var(--strip) - var(--ui-radius-panel));
	}

	/* With no plaza to show, and beside the band, whose sides the game's screen's buttons take, from
	   the safe area's top. */
	.table.open.full,
	.table.open.band {
		padding-top: env(safe-area-inset-top);
	}

	/* On a computer the table comes and goes from the right, so with no plaza beside it, the strip's
	   room it keeps closed goes at once as it comes in, and comes back only once it's out: its panel
	   isn't laid out short while it moves, which would show a scrollbar for as long as it did. */
	:global([data-layout='computer']) .table.full {
		--padding-move: 0s var(--move-time);
	}

	:global([data-layout='computer']) .table.open.full {
		--padding-move: 0s;
	}

	/* Beside a computer's column, from its edge to the screen's, its content within the screen's safe
	   area, as it rises and once it's there. */
	.table.column,
	.table.open.column {
		padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
			var(--ui-size-plaza-column);
	}

	/* While the player types where the visible part is tight, from that part's top, at once, and
	   back on the views' move as the keyboard closes. */
	.table.open.typing {
		--padding-move: 0s;
		padding-top: var(--visible-top);
	}

	/* The end-of-round moment: the plaza grows to the whole screen under the panel, which moves out of
	   its way as it grows, down under a phone's strip and to the right beside a computer's column,
	   its edge along the plaza's. It waits out of sight once it's gone, so that the page turning
	   meanwhile shows nothing of it, and comes back as the plaza shrinks back. The game's screen's
	   buttons over the plaza step aside meanwhile (--over-actions). */
	.table.open.moment {
		--shown-after: var(--move-time);
		--over-actions: 0;
		visibility: hidden;
	}

	/* The panel, on the sky, which scrolls where its content is longer, its scrollbar clear of the
	   plaza; or with no plaza to show, the whole screen, where the game centers its column on its
	   background as it does on any screen. It moves by its margin, never a transform, which would
	   hold what the game's screen places over the plaza within it. */
	.region {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		overflow: auto;
		background: var(--ui-sky);
		transition:
			margin var(--move),
			border-radius var(--move),
			box-shadow var(--move);
	}

	/* Under a phone's strip, its top corners rounded, which show the strip behind them. */
	.table.over .region {
		border-radius: var(--ui-radius-panel) var(--ui-radius-panel) 0 0;
		pointer-events: auto;
	}

	/* Beside the band, clear, the band showing between the buttons at its sides. */
	.table.band .region {
		border-radius: 0;
		background: none;
	}

	/* Beside a computer's column, lifted over the plaza's edge. */
	.table.column .region {
		border-radius: 0;
		box-shadow: var(--ui-lift-3);
	}

	/* On a computer, the game's column (game-kit's --kit-column) fills the panel up to the widest it
	   reads well, with half a gap of room on each side at least, which a game's phase that asks to be
	   wider grows within (--kit-room). */
	:global([data-layout='computer']) .region {
		--kit-room: calc(100% - var(--ui-size-inset));
		--kit-column: min(var(--kit-room), var(--wide-column));
	}

	/* Out of the plaza's way for the moment, as far as the plaza grows: its top a panel's radius over
	   the strip's foot all the way, or going on from the band's, out of sight at the screen's foot;
	   or its left from the column's right edge to the screen's, along the plaza's picture's edge,
	   which grows on the same move, before the table hides. */
	.table.moment .region {
		margin-top: calc(100vh / var(--ui-scale) - var(--strip) + var(--ui-radius-panel));
	}

	.table.band.moment .region {
		margin-top: calc(100vh / var(--ui-scale));
	}

	.table.column.moment .region {
		margin-top: 0;
		margin-left: 100%;
	}

	/* A notice over the game's screen, or the table's panel: held at the top of what shows of it as
	   it scrolls, taking no room, so that nothing under it moves, and letting every press through. */
	.over-table {
		position: sticky;
		z-index: 2;
		top: 8px;
		height: 0;
		pointer-events: none;
	}

	/* The host's notice over the stream's, over the team's, where they show. */
	.over-table .stack {
		position: absolute;
		top: 0;
		right: 12px;
		left: 12px;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	/* Where the suspended screen's code couldn't come: why, in its place, over the plaza and under the
	   sheets, behind a veil, as the screen is. */
	.suspended-failed {
		position: fixed;
		z-index: 4;
		inset: 0;
		display: grid;
		place-items: center;
		padding: var(--ui-space-6) var(--ui-size-dialog-side);
		background: var(--ui-veil);
	}

	/* Over the bar at the foot, where it shows. */
	.readout {
		position: fixed;
		z-index: 3;
		bottom: calc(max(var(--foot), env(safe-area-inset-bottom)) + var(--ui-space-2));
		left: calc(8px + env(safe-area-inset-left));
	}
</style>
