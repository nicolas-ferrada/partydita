// The client's entry: picks the platform, starts the translations, fetching the texts of the
// player's language alone, the watch for a newer version,
// the player's session and the platform's own sign-in or a provider's that came back, asking for
// the terms a signed-in session lacks, the player's way into a room, where a page whose link finds
// another room leaves the one they were last in, and the move to another room by a code
// typed in the room's panel, or from a public room to one in another language or the player's own, the plaza following
// it, what
// the room's panel needs and what follows the stay as it goes, Friends, which holds the room's
// panel, or where home couldn't come the ways in, and opens by itself where they say something, Play and its first-time tip, the
// game running there, the graphics
// setting, the interface's size, the sounds and their volume, the device's streamer mode, which every room
// connection says and the room is told as it changes, the views, the menus, the maintenance
// screen's store and the controls that drive them, whether the platform failed to get ready, the
// characters' portraits every avatar shows and the levels whose ranks they wear, the card after a
// game, sharing a game's result, today's Daily Trivia, the ways to the community, the test build's
// readout, the theme on the page's root, and mounts the first screen over the splash, its look, once
// its texts have come. Error
// reports start before it all, and the previous client's data is carried over before anything reads
// the device's storage.
// First, so that it runs before the other modules and catches their errors too.
import { errorReports } from './errors/early';
import {
	createApiClient,
	createRoomConnection,
	createSession,
	loadLaterMessages,
	loadMessages,
	offeredLocales,
	preferenceStorage,
} from '@partydita/core';
import type { TableId } from '@partydita/plaza';
import { arrivalFrom, dailyLocale, type DailyLocale, type RoomRef } from '@partydita/protocol';
import {
	applyScale,
	applyTheme,
	createGamepadNavigation,
	createI18n,
	createKeyActions,
	drawsZoom,
	markKeyboard,
	provideLevels,
	providePortraits,
	type Layout,
} from '@partydita/ui';
import { MOTION } from '@partydita/ui/theme';
import { mount, unmount } from 'svelte';
import { wayToAccount } from './accountReturn';
import { actionDemoIn } from './actionDemo/address';
import { createActivitySignIn } from './activitySignIn';
import App from './App.svelte';
import { audienceMemory } from './audienceMemory';
import { createBlockedLink } from './blockedLink';
import { isDrawDemo } from './drawDemo/address';
import { carryPreviousOver } from './carryOver';
import { createCommunityCards } from './communityCards';
import { communityLinks } from './communityLinks';
import { createNightCloses } from './communityNight';
import { checkConsentAfterStart } from './consentCheck';
import { activityInstance } from './daily/activityInstance';
import { followNightChannel } from './daily/channelNight';
import { createDailyChannel } from './daily/dailyChannel';
import { followDailyEnd } from './daily/dailyEnd';
import { followRoomGames } from './daily/dailyInRoom';
import { dailyInAddress, openDailyFromLink } from './daily/dailyLink';
import type { DailyShareWays } from './daily/dailySharing';
import { createDailyStatus } from './daily/dailyStatus';
import { createDeletedNotice } from './deletedNotice';
import { openFriendsWhenNeeded } from './friendsOpens';
import { createFriendsStart } from './friendsStart';
import { showsEntry } from './entry';
import { createFamilyInvite } from './familyInvite';
import { checkStayOnForeground } from './foreground';
import { seatAtGames } from './gameHost/followSeats';
import { createGameHost } from './gameHost/host';
import { createGestureShop } from './gestureShop';
import { gameMemories, kitMemory } from './gameHost/memory';
import GameArt from './gameHost/GameArt.svelte';
import { lobbyBack, lobbyLauncher, lobbyStart } from './gameHost/lobby';
import { createPreload } from './gameHost/preload';
import { loadingWithTexts, offeredGames } from './gameHost/registry';
import RoundNote from './gameHost/RoundNote.svelte';
import { gameSeat, gameTable } from './gameHost/seating';
import { createGraphicsSetting } from './graphicsSetting.svelte';
import { followCallReturn } from './callReturn';
import { followHost } from './hostNote';
import { createInterfaceSizeSetting } from './interfaceSizeSetting.svelte';
import { createInviteNotes, inviteWords } from './invites';
import { keepLastRoom } from './lastRoom';
import { leaveBehind } from './leaveBehind';
import { followLevels } from './levels';
import { dropLinkSourceFromAddress } from './linkSourceAddress';
import { followLiveEnd } from './liveEnd';
import { createLiveNote } from './liveNote';
import { createMaintenance } from './maintenance';
import { createMenu } from './menu';
import { createMomentsShop } from './momentsShop';
import { MOVE_EASE, MOVE_MS } from './move';
import { followLayout } from './pageLayout';
import { afterPaintIdle } from './paint';
import { pickPlatform } from './platform';
import { followPlatformFailure } from './platformFailure';
import { createPlay } from './play';
import { createPlayTip } from './playTip';
import { browserLoader } from './plaza';
import { createPlazaBall } from './plazaBall';
import { plazaClock } from './plazaDate';
import { plazaFilmIn } from './plazaFilm';
import { plazaStuntsIn } from './plazaStunts';
import { createPlazaMoments } from './plazaMoments';
import { createPlazaPinata } from './plazaPinata';
import { createPlazaRoom } from './plazaRoom';
import { createPortraits } from './portraits';
import { followAfterGame } from './profile/afterGame';
import { followCountdown } from './publicCountdown';
import { createPublicInvite, lobbyInvite } from './publicInvite';
import { sitAsShown } from './publicTable';
import { createPeopleWatch } from './publicPeople';
import { createPublicWays } from './publicWays';
import { createPublicOffer } from './publicOffer';
import { startReadout } from './readout/start';
import { createReadyToPlay } from './readyToPlay';
import { createReconnectingNote } from './reconnectingNote';
import { roomInAddress, showRoomInAddress, startWithRoom } from './roomAddress';
import { roomInvites, roomLinker } from './roomLinks';
import { isMember } from './roomMembers';
import { roomMemory } from './roomMemory';
import { createRoomMove } from './roomMove';
import { roomOnItsWay } from './roomOnItsWay';
import { followRoomPause } from './roomPause';
import { tellRoomLive } from './roomLive';
import { followProfile } from './roomProfile';
import { addressedRoom, createRooms } from './rooms';
import { pageSockets } from './roomSocket';
import { createSecretGames } from './secretGames';
import { createSessionConsent } from './sessionConsent';
import { createSharing } from './share/sharing';
import { playOnJoin } from './sound/joinSound';
import { createPageSound } from './sound/pageSound';
import { VOLUME_GAINS } from './sound/volume';
import { createVolumeSetting } from './sound/volumeSetting.svelte';
import { activatedNow, fetchSound, webAudio } from './sound/webAudio';
import { pageOpener, siteOrigin } from './siteLinks';
import { splashShow } from './splashShow';
import { standUpWhenStayEnds } from './standUpOnEnd';
import { createStreamerMode } from './streamerMode';
import { TABLE } from './tables';
import { followTeamEntrances } from './teamEntrance';
import { testMemberNames } from './testMembers';
import { fetchVersionFile } from './version/file';
import { checkVersionOnMissingGame } from './version/onMissingGame';
import { checkVersionOnReconnect } from './version/onReconnect';
import { hearOutdated } from './version/outdated';
import { createVersionWatch } from './version/watch';
import { createViews } from './views';
import { walkerCount } from './walkers';
import { createWebSignIn, type WebSignIn } from './webSignIn';

// What the previous client kept on the device, on the same origins and in the same storage as both
// platforms here, carried over once, before anything reads the storage.
carryPreviousOver(() => window.localStorage);
const platform = pickPlatform(
	new URLSearchParams(window.location.search),
	import.meta.env.VITE_DISCORD_CLIENT_ID,
);
errorReports.setPlatform(platform.id);
// Where the player plays, and the source of the link that opened the page, which the platform read
// as it was created, from the page's query before anything takes parameters out of the address, or
// from its launch: in memory only, sent as a player accepts the terms and on every room's socket.
const arrival = arrivalFrom(platform.roomPlatform, platform.linkSource);
// Once read, the source leaves the address: it reads clean for the stay, and an address copied from
// the bar doesn't pass it on.
dropLinkSourceFromAddress(window);
// The room the page was opened with, and whether it was opened for the Daily Trivia, read before a
// provider's sign-in that came back with it takes its parameters out of the address.
const linked = roomInAddress(window.location.search);
const dailyLinked = dailyInAddress(window.location.search);
// For as long as the page lives. The room's reconnecting and a game's end call its check(), and a
// chunk of the app's code that didn't come its checkNow().
const version = createVersionWatch({
	build: __BUILD_NUMBER__,
	fetchFile: () => fetchVersionFile((path, init) => window.fetch(path, init)),
	document,
	timers: window,
	now: () => performance.now(),
});
// The texts of the player's language that the first screen shows are asked for now, so that they
// come while the rest starts, and the first screen waits for them; the rest come with the first
// chunk that shows one. Some web views list no languages and only name one. The build's setting
// names the languages it offers besides Spanish and English: known as the client builds, so a
// player is never offered one the server of its environment doesn't play.
const i18n = createI18n({
	platform,
	languages: [...navigator.languages, navigator.language],
	offered: offeredLocales(import.meta.env.VITE_EXTRA_LOCALES),
	load: loadMessages,
	loadLater: loadLaterMessages,
	version,
	timers: window,
});
// The games this build lists: every game, and those only the dev environment's server plays yet
// where the build's setting names them, so that production never lists one its server doesn't have.
// Each comes with the texts that come after the first screen, which game-kit's pieces show.
const games = loadingWithTexts(offeredGames(import.meta.env.VITE_EXTRA_GAMES), i18n.withLaterTexts);
const session = createSession({
	api: hearOutdated(
		createApiClient((path, request) => window.fetch(path, request)),
		version.outdated,
	),
	identity: platform.identity,
});
// Renewed in the background: the first screen never waits for it. Whoever needs to know how it
// went reads the failure from start(). Until someone does, it isn't an unhandled one.
session.start().catch(() => {});
const graphics = createGraphicsSetting(platform.storage);
const views = createViews(plazaCovered, gameSeatAt, watchesGameAt);
// Whether the browser draws the page's zoom as the standard says, asked once, as the page first needs
// to know: as it grows, as the player makes it bigger, or as the settings offer to.
let zoomDrawn: boolean | undefined;
const zooms = (): boolean => (zoomDrawn ??= drawsZoom(document));
const interfaceSize = createInterfaceSizeSetting(platform.storage, zooms, (size) =>
	pageLayout.setSize(size),
);
// What the page is laid out for, a computer or a phone, by its shape, which moves between them as the
// page changes shape: at a table, the plaza goes in a column beside the game on a computer, and in a
// strip along the top on a phone. And on a big computer's screen, the interface scaled to it, times
// the size the player makes it, where the browser draws the page's zoom as the standard says.
const pageLayout = followLayout(window, zooms, interfaceSize.current);
// The theme on the page's root, before the first screen mounts, so that the page lays out once, with
// the values of the layout it's laid out for, the interface's scale and how short the page lays out,
// which follow it as the page changes shape: the theme's values as the layout changes, and the rest
// as the page resizes.
let themed: Layout | undefined;
pageLayout.subscribe(({ layout, scale, short }) => {
	const root = document.documentElement;
	if (layout !== themed) applyTheme(root, layout);
	themed = layout;
	applyScale(root, scale);
	if (short.length > 0) root.dataset.short = short.join(' ');
	else delete root.dataset.short;
});
const menu = createMenu();
// The sounds, at the volume the player picks from the settings or the game's sound menu, through one
// audio context for the page, which the player's first press starts. Nothing is fetched until a game
// asks for it, or the room welcomes the player.
const volume = createVolumeSetting(platform.storage);
const soundMenu = createMenu();
const sound = createPageSound({
	window,
	document,
	activated: () => activatedNow(navigator),
	createAudio: () => webAudio(window),
	fetchFile: fetchSound((url) => window.fetch(url)),
	volume: () => VOLUME_GAINS[volume.current],
	now: () => performance.now(),
});
// The player's streamer mode and the games whose secrets it keeps in the secret card, which the
// device keeps, and the camera's sheet, which turns them.
const streamerMode = createStreamerMode(platform.storage);
const secretGames = createSecretGames(platform.storage);
const streamerSheet = createMenu();
// The question before streamer mode goes off where it ends the room's stream and brings its
// audience in, over its switch.
const liveOff = createMenu();
// "Your profile", and the account screen it opens over it.
const myProfile = createMenu();
const account = createMenu();
// Once the player deleted their account, the entry that follows says it's done, once.
const deletedNotice = createDeletedNotice(session);
// The Daily Trivia's screen, from its card.
const daily = createMenu();
// The dialog that asks to confirm leaving the room.
const leaving = createMenu();
// The room's link as a QR code, from the room's panel.
const qr = createMenu();
// The address of a link to a new tab that a controller pressed, where the browser wouldn't open it.
const blockedLink = createBlockedLink();
// Friends, from the room's chip, its panel, and where home couldn't come, the ways into a room. And
// a member's menu, from their row there.
const friends = createMenu();
const members = createMenu();
// The host's list of the room's audience, from the panel's count.
const audience = createMenu();
// The dialog that shares a game's result as an image, from the game's "Share".
const sharing = createSharing();
const maintenance = createMaintenance();
// Where the platform can't get ready, as a Discord Activity whose handshake never came, its error
// covers everything, the maintenance screen too, with the platform's way out.
const platformFailure = followPlatformFailure(platform.lifecycle);
const leaveFailed = (): void => {
	if (platform.lifecycle.available) platform.lifecycle.failure.run(i18n.t);
};
// A session forgotten at a table brings the entry back over the plaza, with the player standing.
// Forgotten on the account screen, "Your profile", the camera's sheet, the Daily Trivia or Friends,
// it closes them: the account no longer exists.
session.subscribe((state) => {
	if (showsEntry(platform.identity, state)) views.back();
	if (state === null) {
		account.setOpen(false);
		myProfile.setOpen(false);
		streamerSheet.setOpen(false);
		liveOff.setOpen(false);
		daily.setOpen(false);
		friends.setOpen(false);
	}
});
// Where the platform signs the player in by itself, it does as the page starts, while the plaza
// loads, and again on a press. "Before you play" shows over the plaza, with the player standing.
const signIn =
	platform.identity.available && platform.identity.signIn.available
		? createActivitySignIn({
				session,
				platform: platform.identity.signIn,
				arrival,
				onMaintenance: (step) => maintenance.report(step),
			})
		: undefined;
signIn?.subscribe((state) => {
	if (state.kind === 'terms') views.back();
});
void signIn?.start();
// Where a provider's sign-in takes the whole page there and back, the page reads how the one that
// sent it back went as it starts, while the plaza loads.
const webSignIn =
	platform.identity.available && platform.identity.redirect.available
		? createWebSignIn({
				session,
				redirect: platform.identity.redirect,
				arrival,
				onMaintenance: (step) => maintenance.report(step),
			})
		: undefined;
void webSignIn?.start();
// One that came back to the account screen, or a page opened with it, as the site's page on deleting
// an account links it, opens it once the player is in, and why the sign-in failed shows there until
// the screen closes. Until the player is in, the entry says where it goes.
const toAccount =
	webSignIn && wayToAccount({ webSignIn, session, account, checked: session.start() });
// Once the start is over, a signed-in session that still doesn't carry the current terms gets
// "Before you play", once, over the plaza, with the player standing. Where the page goes on to the
// account screen, only the note under the bar says so: the player came for their account.
// Where the platform signs the player in by itself, once it first has, a "Try again" included, and
// a session whose account no longer exists signs in again.
const consent = createSessionConsent({
	session,
	signInAgain: signIn ? () => void signIn.retry() : undefined,
});
consent.subscribe((state) => {
	if (state.kind === 'terms') views.back();
});
checkConsentAfterStart({
	consent,
	started: Promise.all([session.start().catch(() => {}), webSignIn?.start()]),
	signIn,
	ask: webSignIn?.destination.open === 'account' ? 'remind' : 'ask',
});

// Once the player may play, the room the page was opened with, else a public room in their
// language, else home: the Activity's room, where the app runs in one, or else the player's own,
// which leaving a room goes back to too. A page opened for the Daily Trivia starts at home, where a
// game a stranger starts never closes its screen, until its play is done, and so does a streamer,
// who'd put strangers on their stream, and a player who got in by the entry's way with friends,
// for whom Friends opens there, on Invite, the way kept in the tab through a provider's sign-in.
// The room whose audience the player is in is kept on the device, by its id alone, so that after a
// reload its first socket goes back to the audience rather than take a free place by surprise. The
// room the player is in is kept in the tab and on the device, so that a page whose link finds
// another room leaves the one they were last in, on a stay of its own, which says nothing of the
// player's streamer mode: they're only leaving. It's called off as the player goes back into that
// room.
const ready = createReadyToPlay({ session, signIn, webSignIn });
const tabStorage = preferenceStorage(() => window.sessionStorage);
const friendsStart = createFriendsStart(friends, tabStorage);
const startsPublic = (): boolean => !streamerMode.on;
const openSocket = pageSockets(window);
const audienceRoom = audienceMemory(platform.storage);
const lastRoomKept = roomMemory(platform.storage, tabStorage);
const openRoom = (room: RoomRef, live: () => boolean, ticket?: string) =>
	createRoomConnection({
		room,
		ticket,
		session,
		platform: arrival.platform,
		from: arrival.from,
		openSocket,
		timers: window,
		now: () => performance.now(),
		random: () => Math.random(),
		audience: audienceRoom.wasIn(room.roomId),
		live,
	});
const rooms = createRooms({
	session,
	ready,
	activityRoom: platform.activityRoom,
	// A room created now holds its content in the player's language, and a public one is looked for in
	// it.
	locale: () => i18n.locale,
	linked,
	// The entry's choice first, which the start spends whatever else keeps it at home, and the
	// entry's press, asking before the start, only reads.
	startPublic: (spend) =>
		(spend ? friendsStart.startsPublic() : !friendsStart.chosen) && !dailyLinked && startsPublic(),
	last: lastRoomKept.last(),
	leaveBehind: (room) =>
		leaveBehind(
			openRoom(room, () => false),
			window,
		),
	connect: (room, ticket) => openRoom(room, () => streamerMode.on, ticket),
	onMaintenance: (step) => maintenance.report(step),
});
audienceRoom.follow(rooms);
lastRoomKept.follow(rooms, session);
friendsStart.follow(rooms);
// A pluck as someone else joins the room while no game runs there.
playOnJoin({ rooms, sound });
// The room's members walk in the 3D plaza whenever one is drawn, and the player's walks go to the
// room. The 2D plaza lists them instead.
const plazaRoom = createPlazaRoom({
	rooms,
	timers: window,
	now: () => performance.now(),
	games,
	teamMark: () => i18n.t('team.chip'),
});
// One of Partydita's team coming into the room the player is in: a notice for a few seconds, and
// their entrance in the 3D plaza whenever one is drawn.
const teamEntrance = followTeamEntrances({ rooms, timers: window });
// A public room's countdown to start its game by itself, which the plaza shows over Play, with who
// arrived meanwhile, which the plaza and the lobby say for a few seconds.
const countdown = followCountdown({ rooms, registry: games, timers: window });
// The gestures and quick phrases of the room the player is in, and their sheet, from their button in
// the bar, the dock or at a table, which closes once the player may make none, as out of the room.
// The account's shop, whose coins the bar's Profile shows and whose gestures the sheet marks, comes
// once the player may play, or as the sheet opens where it couldn't then. A gesture the room refuses
// as not the player's opens it again, to say why, with the shop asked for again. A gesture the player
// doesn't own opens the Shop over the sheet, on it.
const moments = createMenu();
const gestureShop = createGestureShop(session, ready);
const momentsShop = createMomentsShop(moments);
const plazaMoments = createPlazaMoments({
	rooms,
	timers: window,
	onLocked: () => {
		gestureShop.refuse();
		moments.setOpen(true);
	},
});
plazaMoments.subscribe(({ open }) => {
	if (!open) moments.setOpen(false);
});
moments.subscribe((open) => {
	if (open) gestureShop.want();
	else gestureShop.told();
});
// The plaza's ball, which the room the player is in shares, in the 3D plaza whenever one is drawn.
const plazaBall = createPlazaBall({ rooms });
// The piñata the room breaks together in the 3D plaza, which the player swings at from within reach.
const plazaPinata = createPlazaPinata({ rooms, timers: window });
// A mistake in a game, as one that failed to mount, thrown apart, so that the error reports catch it
// as any uncaught error, and the room goes on.
const reportGame = (error: unknown): void =>
	queueMicrotask(() => {
		throw error;
	});
// Friends are invited the platform's own way, where it has one, with the site's link to the room
// and the line that says what it is, in the language on screen as the player invites. The room's QR
// code carries the same link, which a platform that invites by it copies alone too.
const { invite, copyLink, linkTo } = roomInvites(
	platform.invite,
	roomLinker(import.meta.env.VITE_SITE_ORIGIN, window.location.origin),
	i18n,
);
// How an invite went, from the bar's Invite or the family card, for a few seconds among the notices.
const invited = createInviteNotes(window);
// On the podium of a public room's game, at most once a day on the device: a card asks whether the
// player plays with their family, its button inviting to their own room, which is asked for as the
// podium comes, and taking them there, the invite's note saying how it went. The game's podium
// draws it.
const family = createFamilyInvite({
	rooms,
	invite,
	invited,
	views,
	storage: platform.storage,
	now: () => Date.now(),
});
// From a public room, the bar's Invite and the room's panel's invite to the player's own room, which
// is asked for as the public room has them, and the press takes them there, Friends closing behind
// it for the notices, or once the game running ends. The own room is asked for again as Invite
// comes back within reach: back in the plaza from a table, as Friends opens, and as the page comes
// back to the foreground, so that the room shared is still theirs.
const publicInvite = createPublicInvite({
	rooms,
	invite,
	invited,
	views,
	onGo: () => friends.setOpen(false),
});
views.subscribe(({ view }) => {
	if (view.kind === 'plaza') publicInvite.refresh();
});
friends.subscribe((open) => {
	if (open) publicInvite.refresh();
});
document.addEventListener('visibilitychange', () => {
	if (document.visibilityState === 'visible') publicInvite.refresh();
});
// The game running in the room, while it's one this app has: its module loads as it starts, and it
// plays under the strip until it ends, when the version watch checks for a newer build. As it
// starts, the player sits at its table, in their seat there, or from the room's audience, watches it
// with no seat, and goes back to their plaza as it ends. The end-of-round moment it asks for
// shows as a card, with the strip left as it is, while the player asks for less motion. What each
// game keeps on the device, the same while it runs and in its lobby, and what game-kit's pieces keep
// there for every game, as where the secret card sits, which a game draws while the player's streamer
// mode is on and they keep its secrets there, as either is switched. A round of another game, in the
// game that plays them, says in its place while its game loads or failed to, and for a game this
// version doesn't have, the version watch checks for a newer build at once, and the card there
// offers the platform's way to one. A game's module, or a round's, that didn't come has the version
// watch check at once too, and says a new version is ready where a newer build took it away. Its
// "Share" opens the dialog that shares its result, which closes as its stay ends, and its podium
// draws the family card while it shows.
const memory = gameMemories(platform.storage);
const stayNow = () => (rooms.state.kind === 'room' ? rooms.state.connection : undefined);
// The share dialog closes as the stay it opened in ends, whether a game ends with it or ended before.
rooms.subscribe(() => sharing.seeStay(stayNow()));
const host = createGameHost({
	rooms,
	registry: games,
	locale: () => i18n.locale,
	kit: i18n.t,
	timers: window,
	onEnd: () => {
		sharing.seeStay(stayNow());
		version.check();
	},
	report: reportGame,
	reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
	sound,
	memory,
	kitMemory: kitMemory(platform.storage),
	streamerMode,
	secretGames,
	roundNotes(place, note, retry, show) {
		const shown = mount(RoundNote, {
			target: place,
			props: { i18n, note, retry, show, relaunch: platform.relaunch },
		});
		return () => void unmount(shown);
	},
	onMissingRound: () => version.checkNow(),
	share: (shared) => sharing.open(shared, stayNow()),
	family,
	version,
});
// A code typed in the room's panel takes the player to its room in one step, Friends closing as the
// room it shows is left, or asks first where someone else is in it. Why a code took them nowhere
// goes as Friends closes.
const move = createRoomMove({
	rooms,
	onMove: () => friends.setOpen(false),
	onMaintenance: (step) => maintenance.report(step),
});
friends.subscribe((open) => {
	if (!open) move.clear();
});
// From a public room, which keeps its language, the ways out: to one in another language, the app's
// language switched to it, from the settings and the room's panel, never in streamer mode; and to
// the player's own room, from the panel, where home is it. Each goes at once, the settings and
// Friends closing behind it, as the room they showed is left. The panel shows how many play in
// public rooms in each language beside its ways. From a private room, the panel's ways to a public
// room in each language, which ask first, as a code does, where someone else is in the room, and
// inside an Activity always, naming the nickname the player would play under.
const publicWays = createPublicWays({
	rooms,
	views,
	streamer: streamerMode,
	setLocale: (locale) => i18n.setLocale(locale),
	onMove: () => {
		menu.setOpen(false);
		friends.setOpen(false);
	},
	onMaintenance: (step) => maintenance.report(step),
	ask: (then, asking) => move.ask(then, asking),
});
const publicPeople = createPeopleWatch({ session, timers: window });
// A game's lobby, where it's launched from, in the language on screen, its layers taking Back, its
// Start Enter and A, its picture, its card's scene whole, and its invite, to the room the player is
// in, saying how it went where the platform doesn't, or from a public room, as the bar's Invite, to
// the player's own room. Where the game's module didn't come, the version watch checks at once, for
// the lobby to say whether a new version is ready.
const lobbyLayers = lobbyBack();
const lobbyStarts = lobbyStart();
const launchLobby = lobbyLauncher({
	registry: games,
	locale: () => i18n.locale,
	contentLocales: i18n.offered,
	kit: i18n.t,
	report: reportGame,
	arrivals: countdown,
	memory,
	back: lobbyLayers,
	start: lobbyStarts,
	version,
	picture: (game, target) => {
		const art = mount(GameArt, { target, props: { game } });
		return () => void unmount(art);
	},
	...(invite && {
		invite: lobbyInvite(publicInvite, () => {
			const code = rooms.state.kind === 'room' ? rooms.state.room.code : undefined;
			if (code === undefined) return Promise.resolve('');
			return invite(code).then((outcome) => inviteWords(i18n, outcome, code));
		}),
	}),
});
seatAtGames(rooms, games, views);
// Every game's module, loaded ahead once the plaza has come or the player sits at a table, from the
// entry on, where the browser hasn't been asked to save data.
const preloadGames = createPreload({
	registry: games,
	idle: afterPaintIdle,
	saveData: () =>
		(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
		true,
});
// The address carries the room the player is in, or waits to get into, so that a reload comes back
// to it, and only that one. Out of a room, as on the way home, there's nothing to confirm leaving, no
// QR code, no member's menu, no audience's list and no stream of the room's to end.
rooms.subscribe((state) => {
	showRoomInAddress(window, addressedRoom(state));
	if (state.kind !== 'room') {
		leaving.setOpen(false);
		liveOff.setOpen(false);
		qr.setOpen(false);
		members.setOpen(false);
		audience.setOpen(false);
	}
});
// Taken out of the room at a table, the player stands up, for the panel to say why.
standUpWhenStayEnds(rooms, views);
// Friends opens by itself where the room's panel or the ways in say what the player has to see: why
// home couldn't come, why the player was taken home, and a live room's door. At a table, where the
// game takes the screen, it closes.
openFriendsWhenNeeded(rooms, friends);
views.subscribe(({ view }) => {
	if (view.kind === 'table') friends.setOpen(false);
});
// Play sits the player at their room's table from anywhere in the plaza, at once while the room is
// on its way, the entry's "Play" too where its start looks for a public room, once that table is
// ready, and its tip shows until the player first sits on the device.
const play = createPlay({ rooms, views, table: TABLE, covered: plazaCovered, timers: window });
// In a public room, the player sits at its table as their screen does, by Play or the plaza's chip
// over it, and stands up as they go back to the plaza: only those at it play its next game. The
// entry's "Play" sits them as soon as the room has them, while the table it waits for gets ready.
sitAsShown(rooms, views, play.entering);
const playTip = createPlayTip(platform.storage, views);
// A stay that's over leaves its panel showing the room as it last was, under why.
const lastRoom = keepLastRoom(rooms);
// A stay that stopped and won't open the room again by itself pauses it, under a layer over the
// whole screen that says why, with the press that opens it again and "Leave" where it goes
// anywhere: home, or the app closed where the platform can.
const { close } = platform;
const pause = followRoomPause({
	rooms,
	lastRoom,
	close: close.available ? () => close.run() : undefined,
});
// Back in the foreground, the stay checks its socket, which the page may have slept through.
checkStayOnForeground(document, rooms);
// A room that takes more than a moment to reconnect says so under the bar.
const reconnecting = createReconnectingNote({ rooms, timers: window });
// The Daily Trivia's language: the one on screen, among those the build offers.
const dailyLang = (): DailyLocale => dailyLocale(i18n.locale, i18n.offered);
// Today's Daily Trivia, for its card and its screen: asked once the player may play, and as its
// screen opens, never on a timer, naming the server's channel the Activity runs in, if it does.
const dailyStatus = createDailyStatus({
	session,
	ready,
	lang: dailyLang,
	channel: platform.activityChannel,
});
// A game starting in the player's room closes its screen, for the player to go to the game, and one
// ending asks for today's status again, for the card in the room's panel.
followRoomGames({ rooms, status: dailyStatus, screen: daily });
// A page opened from the "Play" of the day's public page, or in the Discord server's channel its
// Daily Trivia arrives in, as the first status says, with today's play not finished, opens the Daily
// Trivia once the player may play, unless a room's link came with it, which wins, or a game runs in
// the player's room then, whose table the player goes to.
const dailyOpened = openDailyFromLink({
	room: linked !== undefined,
	rooms,
	ready,
	status: dailyStatus,
	screen: daily,
	page: window,
});
// A finished play's result is shared the platform's way, and copied, linking the day's page at the
// site's public origin, as a room's invite link does, or at the page's own where the build has none.
const dailyShare: DailyShareWays = {
	origin: siteOrigin(import.meta.env.VITE_SITE_ORIGIN) ?? window.location.origin,
	textShare: platform.textShare,
	clipboard: platform.clipboard,
};
// Inside an Activity, every start of the Daily Trivia sends its instance, for the server to count
// the play in the server whose channel it runs in; and a finished play's result there offers to
// have the Daily Trivia arrive in that channel every day, asked of the server once per page, and
// closed for good on the device.
const dailyInstance = activityInstance(platform.activityRoom);
const dailyChannel = createDailyChannel({
	instance: dailyInstance,
	links: platform.externalLinks,
	storage: platform.storage,
	session,
	lang: dailyLang,
	onMaintenance: (step) => maintenance.report(step),
});
// A group a few games into its night is offered the same, between games.
followNightChannel({ rooms, channel: dailyChannel });
// A room that goes live with the player in it tells them who streams, once, under the bar.
const liveNote = createLiveNote(rooms);
// A room tells the player who hosts it as they come in, with someone else there, and everyone in it
// who hosts it now as that changes, for a few seconds.
const hostNote = followHost({ rooms, timers: window });
// Inside an Activity, a player alone in its room for a while is offered a public room, and one who
// went to one is taken back between games once someone else opens the Activity.
const publicOffer = createPublicOffer({
	rooms,
	people: platform.activityPeople,
	timers: window,
	onMaintenance: (step) => maintenance.report(step),
});
const callReturn = followCallReturn({
	rooms,
	people: platform.activityPeople,
	timers: window,
	now: () => performance.now(),
});
// Once the player finishes the Daily Trivia the page opened by itself, alone at home, they go to a
// public room, as the start would have taken them but for it, or inside an Activity, are offered one
// at once.
followDailyEnd({
	rooms,
	screen: daily,
	status: dailyStatus,
	opened: dailyOpened,
	startsPublic,
	offer: publicOffer,
});
// A room whose stream ended tells those it brings in from its audience, for a few seconds.
const liveEnd = followLiveEnd({ rooms, mode: streamerMode, timers: window });
// A room that reconnects may follow a deploy: the version watch checks for a newer build. A room
// that names a game this version doesn't have is on a newer server: it checks at once.
checkVersionOnReconnect(rooms, version);
checkVersionOnMissingGame(rooms, games, version);
// Streamer mode switched in a room reaches the room, which every socket also tells as it opens.
tellRoomLive({ mode: streamerMode, rooms, timers: window, random: () => Math.random() });
// A nickname or avatar saved on the account screen in a room reaches the room.
const profile = followProfile({ session, rooms });
// What a game gave the player and who else went up a level, on a card for a few seconds, the
// session renewed after a level up, which it carries, and the shop asked for again after coins.
const afterGame = followAfterGame({ rooms, session, shop: gestureShop, timers: window });
// The ways to the community: its invite, and the link that adds the app to the player's own Discord
// server, opened through the platform where a plain link can't; and the room's cards, closed for
// good on the device, each shown in one room per page; and its game night's bubble over Play,
// closed on the device for one night and one phase at a time.
const community = {
	cards: createCommunityCards(platform.storage),
	links: communityLinks(platform.externalLinks, import.meta.env.VITE_DISCORD_CLIENT_ID),
	night: createNightCloses(platform.storage),
};
// A provider's sign-in takes the whole page away, and the address with it: it comes back to the room
// the player is in, or waits to get into, from the entry and the account screen alike.
const signInWith: WebSignIn['signInWith'] | undefined =
	webSignIn &&
	((provider, start = {}) =>
		webSignIn.signInWith(provider, startWithRoom(start, addressedRoom(rooms.state))));

// The player's seat at `table`, where a game this app has runs there and they're one of the room's
// members, for a table they sit at by themselves. A declaration, as the one below.
function gameSeatAt(table: TableId): number | undefined {
	const stay = rooms.state.kind === 'room' ? rooms.state.connection.state : undefined;
	const room = stay && 'room' in stay && isMember(stay.room) ? stay.room : undefined;
	const seat = room && gameSeat(room.view, games, room.you);
	return seat?.table === table ? seat.seat : undefined;
}

// Whether the player watches the game running at `table` from the room's audience, where it's one
// this app has, for a table they sit at by themselves. A declaration, as the one below.
function watchesGameAt(table: TableId): boolean {
	const stay = rooms.state.kind === 'room' ? rooms.state.connection.state : undefined;
	const room = stay && 'room' in stay && stay.room.audience !== undefined ? stay.room : undefined;
	return room !== undefined && gameTable(room.view, games) === table;
}

// Whether something covers the plaza, the entry until the player has entered included: no table
// opens then, whatever asks for it. A declaration, so that the views above can take it: they call
// it only when a table is asked for, once all it reads exists.
function plazaCovered(): boolean {
	return (
		platformFailure.state ||
		maintenance.state.shown ||
		blockedLink.shown !== undefined ||
		pause.state !== null ||
		rooms.state.kind === 'suspended' ||
		menu.open ||
		soundMenu.open ||
		friends.open ||
		streamerSheet.open ||
		liveOff.open ||
		myProfile.open ||
		account.open ||
		daily.open ||
		leaving.open ||
		move.state.kind === 'asking' ||
		qr.open ||
		members.open ||
		audience.open ||
		moments.open ||
		sharing.state !== null ||
		showsEntry(platform.identity, session.state) ||
		signIn?.state.kind === 'terms' ||
		webSignIn?.state.kind === 'terms' ||
		consent.state.kind === 'terms'
	);
}

// For as long as the page lives. With no control focused, A and Enter press Play, or swing at the
// piñata while the player stands within its reach, and B and Escape go back from a table to the
// plaza. With the settings menu, the sound menu, the camera's sheet, "Your profile", the account
// screen, the Daily Trivia, the dialog that asks to confirm leaving the
// room, the room's QR code, a member's menu, the host's audience list, the gestures and quick
// phrases, the dialog that shares a game's result or Friends open, B and Escape close it, the account screen first where it's open
// over the profile, and what Friends opened before Friends, or cancel the confirmation the account
// screen or the audience's list shows, and A and Enter only press what has the focus. At a game's
// table, the end-of-round moment over the game takes A, Enter, B and Escape first, which skip it,
// and then a layer of the game's own that claimed Back, such as a question, takes B and Escape
// before the table does, as a layer of a game's lobby does; with no control focused there, A and
// Enter press Start in the game's lobby, unless one of the layers above covers it, as
// Play's do in the plaza. Over the maintenance screen, B and Escape do nothing, and A and Enter try
// again; over the pause of a stay that stopped, B and Escape do nothing, and A and Enter open the
// room again; over the platform's error, B and Escape do nothing, and A and Enter take its way
// out; over the suspended screen, B and Escape close only what it opened, and A and Enter only press
// what has the focus. Over the entry and "Before you play", A and Enter only press what has the focus. The dialog with a
// link's address that a controller pressed comes over all of these, and B and Escape close it first;
// then the question before streamer mode goes off, over its switch in the settings or the camera's
// sheet, which they cancel.
const back = (): void => {
	if (platformFailure.state || maintenance.state.shown || pause.state) return;
	if (
		blockedLink.back() ||
		liveOff.back() ||
		menu.back() ||
		soundMenu.back() ||
		streamerSheet.back() ||
		account.back() ||
		myProfile.back() ||
		daily.back() ||
		leaving.back() ||
		move.back() ||
		qr.back() ||
		members.back() ||
		audience.back() ||
		moments.back() ||
		sharing.back() ||
		friends.back()
	) {
		return;
	}
	const { view } = views.state;
	if (view.kind === 'table' && (host.back(view.table) || lobbyLayers.back())) return;
	views.back();
};
const action = (): void => {
	if (platformFailure.state) leaveFailed();
	else if (maintenance.state.shown) void maintenance.retry();
	else if (pause.state) pause.again();
	else if (host.skipMoment()) return;
	else if (views.state.view.kind !== 'table') {
		if (plazaPinata.state.near && !plazaCovered()) plazaPinata.swing();
		else play.press();
	} else if (!plazaCovered()) lobbyStarts.press();
};
// A controller's A on a link to a new tab that the browser won't open from it shows its address.
createGamepadNavigation({
	window,
	onAction: action,
	onBack: back,
	onBlockedLink: (address) => blockedLink.show(address),
});
createKeyActions({ window, onAction: action, onBack: back });
// The page's root says while the keyboard is the input in use, as the gamepad's navigation says it
// of a gamepad: a computer's Play shows Enter's hint, or A's, only then.
markKeyboard(window);

// Every avatar that shows a 3D character shows its portrait, rendered once for the page, in 3D by
// the plaza's own renderer, a chunk the entry never carries, once the plaza has drawn, and flat
// where it can't, by the flat drawing, a chunk of its own too: the first screen tells it which.
const portraits = createPortraits({
	paint3D: async (onLost) => (await import('@partydita/plaza')).createPortraitRenderer({ onLost }),
	drawFlat: async (character) => (await import('./flatPortrait')).flatPortrait(document, character),
	address: (picture) => URL.createObjectURL(picture),
	idle: afterPaintIdle,
});
providePortraits(portraits);
// Every avatar of a player wears their rank's ring, a game's too: by their level in the room, and
// the player's own by their session where the room doesn't say it.
provideLevels(followLevels({ session, rooms }));

// The strip is capped lower on a phone, and the plaza's quality starts on the device's first tier.
// The platform says which this is when it knows, and otherwise a finger as the main pointer says
// phone.
const device =
	platform.device ?? (window.matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop');

// The test build's film of the plaza, where its address asks for it: the page shows the plaza alone,
// as the root says for the styles. Known as the client builds, so a build that doesn't let the
// address ask for it carries none of it.
const film = import.meta.env.VITE_PLAZA_TEST_FILM === '1' && plazaFilmIn(window.location.search);
if (film) document.documentElement.dataset.film = '';

// The test build's demo of an action game's foundations, where its address asks for it: the page
// shows it alone, rather than the app. Known as the client builds, so a build that doesn't let the
// address ask for it carries none of it.
const actionDemo = import.meta.env.VITE_ACTION_DEMO === '1' && actionDemoIn(window.location.search);

// The test build's demo of the drawing pad, where the link that opened the app asks for it, from a
// browser or inside Discord: the page shows it alone, as the action game's. Known as the client
// builds, as that one is.
const drawDemo = import.meta.env.VITE_DRAW_DEMO === '1' && isDrawDemo(platform.linkSource);

// The splash stays under the first screen as its look, which the first screen shows and hides, and
// is the look until the first screen's texts come: it never shows a text of another language, or
// a key. Screen readers hear the first screen's heading from then on, rather than the splash's
// logo too.
const splash = document.getElementById('splash');
void i18n.ready.then(() => {
	splash?.setAttribute('aria-hidden', 'true');
	if (actionDemo) {
		if (splash) splash.hidden = true;
		void import('./actionDemo/ActionDemo.svelte').then(({ default: ActionDemo }) =>
			mount(ActionDemo, {
				target: document.body,
				props: { i18n, sound, volume, relaunch: platform.relaunch },
			}),
		);
		return;
	}
	if (drawDemo) {
		if (splash) splash.hidden = true;
		// Its tools are named in the texts that come after the first screen.
		void i18n
			.withLaterTexts(() => import('./drawDemo/DrawDemo.svelte'))()
			.then(({ default: DrawDemo }) =>
				mount(DrawDemo, {
					target: document.body,
					props: { i18n, volume, relaunch: platform.relaunch },
				}),
			);
		return;
	}
	mount(App, {
		target: document.body,
		props: {
			platform,
			i18n,
			withLaterTexts: i18n.withLaterTexts,
			// One object, its version then its commit: `npm run check:csp` finds them so in the built entry
			// (tools/csp/build.ts).
			build: { version: __BUILD_VERSION__, commit: __BUILD_COMMIT__ },
			plazaLoader: browserLoader({
				window,
				// The views' move, which the plaza moves its picture on, as the page moves what goes along.
				move: { ms: MOVE_MS, easing: MOVE_EASE },
				walkers: walkerCount(import.meta.env.VITE_PLAZA_WALKERS),
				// The server's clock in a room, which the walkers stroll on, so that every screen there
				// draws them alike, as it does the room's bots.
				sharedNow: () => stayNow()?.clock.now() ?? null,
				// And they come once the room the player is on their way into says who's in it, as many as
				// it leaves, on its clock, rather than change as it comes. Not before the room is drawn in
				// the plaza either, which it's attached to only once built, after its first frame: a room
				// in already would have them come before its members.
				walkersWait: () =>
					!plazaRoom.attached ||
					roomOnItsWay({
						rooms: rooms.state,
						ready: ready.state,
						signIn: signIn?.state,
						webSignIn: webSignIn?.state,
					}),
				testMembers: testMemberNames(import.meta.env.VITE_PLAZA_TEST_MEMBERS, (key) => i18n.t(key)),
				device,
				// The day and hour the plaza dresses for the season by. Known as the client builds, so a
				// build that doesn't let the address set them, as production's, carries none of it.
				now:
					import.meta.env.VITE_PLAZA_TEST_DATES === '1'
						? plazaClock(window.location.search, () => Date.now())
						: () => Date.now(),
				// The stunts' sounds, through the page's, at the player's volume.
				sound,
				// Known as the client builds, so a build that doesn't let the address name them carries none.
				...(import.meta.env.VITE_PLAZA_TEST_STUNTS === '1'
					? { testStunts: plazaStuntsIn(window.location.search) }
					: {}),
				// Where each one's mouth shows, for the film alone.
				...(film ? { testMouths: true } : {}),
			}),
			// Known as the client builds, so a build without the readout leaves all of it out.
			readout: import.meta.env.VITE_PLAZA_READOUT === '1' ? startReadout(window, i18n) : undefined,
			views,
			pageLayout,
			film,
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
			daily: {
				status: dailyStatus,
				screen: daily,
				share: dailyShare,
				instance: dailyInstance,
				channel: dailyChannel,
			},
			maintenance,
			platformFailure,
			onLeaveFailed: leaveFailed,
			pause,
			showSplash: splash ? splashShow(splash, window, MOTION.fade) : () => {},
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
			moments: { room: plazaMoments, menu: moments, shop: gestureShop, shopSheet: momentsShop },
			ball: plazaBall,
			pinata: plazaPinata,
			reconnecting,
			liveNote,
			hostNote,
			activity: { offer: publicOffer, back: callReturn },
			publicWays: { ways: publicWays, people: publicPeople },
			teamEntrance,
			liveEnd,
			leaving,
			blockedLink,
			friends,
			friendsStart,
			play,
			playTip,
			countdown,
			inRoom: {
				members,
				audience,
				qr,
				invite,
				copyLink,
				invited,
				linkTo,
				profile,
				lastRoom,
				move,
				publicInvite,
			},
			afterGame,
			games,
			launchLobby,
			preloadGames,
			host,
			sharing,
			portraits,
			openPage: pageOpener(platform.externalLinks, import.meta.env.VITE_SITE_ORIGIN),
			community,
		},
	});
});
