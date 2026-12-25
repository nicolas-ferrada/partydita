// The English texts that the entry's code names, which the first screen waits for. Those that only
// the chunks fetched after it show come after it, from later/en.ts: together, their keys are every
// key the app has. A {name} in a text is a parameter.
export const en = {
	'app.name': 'Partydita',

	// The page's description, as search results show it, and the shorter one a shared link's
	// preview shows. A crawler reads the page before it has a language, so the build writes each
	// into the page's head in Spanish and English.
	'page.description': 'Quick party games with friends on Discord or in the browser.',
	'page.shortDescription': 'Quick games to play with friends',

	'platform.web': 'the browser',
	'platform.discord': 'Discord',

	// The bar, while the platform gets ready, and when it couldn't.
	'status.loading': 'Connecting to {platform}…',
	'status.error': 'Couldn’t connect to {platform}',

	// Where a call to the server failed, by why, and the button that tries it again.
	'failure.unexpected': 'Something went wrong.',
	'failure.offline': 'Couldn’t connect. Check your connection.',
	'failure.wait': 'Too many tries for now. Wait a moment, then try again.',
	'failure.retry': 'Try again',
	// The screen while the server is in maintenance.
	'maintenance.title': 'We’re doing maintenance',
	'maintenance.body': 'Partydita will be back soon. Try again in a little while.',
	'maintenance.trying': 'Trying…',

	// The entry, where a player with no session signs in: a nickname already written, which they may
	// change or swap for another with the dice at the field's end, the terms, and the button that
	// accepts them and creates a guest with that nickname. Opened from a room's link, its title says
	// which room they were invited to. Under the field, that the nickname can change later, and once
	// it's as long as it may be, how long that is.
	'entry.title': 'What should we call you?',
	'entry.invited': 'You’re invited to room {code}',
	'entry.nickname': 'Your nickname',
	'entry.anotherNickname': 'Another nickname',
	'entry.changeAnytime': 'You can change it anytime.',
	'entry.nicknameLimit': 'Up to {max} characters.',
	'entry.play': 'Play',
	'entry.entering': 'Getting in…',
	// Over the providers' buttons, a switch: their way in goes to the player's own room, to invite
	// their friends.
	'entry.withFriends': 'Create a room with friends',
	// Under "Play", side by side on a phone, so both short: the way in to the player's own room, to
	// invite their friends, and the one with a friend's room's code, which asks for it, and back.
	'entry.createRoom': 'Create a room',
	'room.haveCode': 'I have a code',
	'entry.backToWays': 'Back',
	// The consent's {action} where both buttons accept: their labels, the line's own quotes closing
	// after the first and opening before the second.
	'entry.playOrFriends': '{play}” or “{friends}',
	// Why the server refused the nickname, under the field.
	'entry.badNickname': 'Write a nickname to play.',
	'entry.blockedWord': 'That nickname isn’t allowed. Try another one.',
	// The terms this version asks players to accept are no longer the current ones.
	'entry.outdated': 'This version of Partydita is out of date. Open it again to get the new one.',
	// Under the guest's button, the other way in: signing in with a provider, such as Discord, and a
	// line under its button while the page goes there. Google's button only ever says one of the
	// texts Google allows: "Continue with Google" or "Sign in with Google".
	'entry.or': 'or sign in with your account',
	'entry.continueWith': 'Continue with {provider}',
	'entry.opening': 'Opening {provider}…',
	// Over the providers' buttons, on a page opened to go on to the account screen, as the site's
	// page on deleting an account links it; and once, after the player deleted their account.
	'entry.toAccount':
		'Here to delete your account? Log in with the account you play with and we’ll take you there.',
	'entry.deleted': 'Done: we deleted your account and everything in it.',

	// The accounts a player signs in with, by name.
	'provider.discord': 'Discord',
	'provider.google': 'Google',
	'provider.steam': 'Steam',

	// How a sign-in goes: what the screen's bar says while it signs the player in, and why it
	// couldn't, there or where the sign-in started.
	'signIn.signingIn': 'Signing in…',
	'signIn.declined': 'Partydita needs your permission to sign you in.',
	'signIn.failed': 'Couldn’t sign you in.',
	'signIn.rateLimited': 'Too many sign-ins right now. Try again in a minute.',
	// The sign-in ran out before the player came back, or accepted the terms.
	'signIn.expired': 'The sign-in took too long. Try again.',
	// Linking an account that's another player's.
	'signIn.accountInUse': 'That account is already linked to another Partydita account.',
	'signIn.discordUnavailable': 'Signing in with Discord isn’t available right now.',
	'signIn.googleUnavailable': 'Signing in with Google isn’t available right now.',
	// After "Not now" on "Before you play": playing needs the terms, a press away.
	'signIn.termsNeeded': 'To play, accept the terms.',
	'signIn.reviewTerms': 'Review the terms',
	// The same, as the notice in the plaza, whose button is heard with its words.
	'signIn.review': 'Review',
	// Once the session is forgotten, and the button that signs in again.
	'signIn.signedOut': 'Your session ended.',
	'signIn.again': 'Sign in',

	// What accepting the terms means, in one line next to the button that accepts them, wherever a
	// player accepts them, in the words players accept under the consent's version: changing them may
	// take a new version. {action} is that button's own label, {age} the protocol's, and {terms} and
	// {privacy} the links to each page, by their names below.
	'consent.line':
		'By pressing “{action}”, you confirm you’re {age} or older and accept the {terms} and the {privacy}.',
	// The links to the terms and the privacy notice, in the consent and at the account screen's foot.
	'legal.terms': 'Terms of use',
	'legal.privacy': 'Privacy notice',
	// For screen readers, after a link's name.
	'legal.newTab': '(opens in a new tab)',

	// The dialog with the address of a link to a new tab that a controller pressed, where the
	// browser wouldn't open it from the controller: its title and line over the address, copying it,
	// how copying went, and closing it.
	'blockedLink.title': 'Open it in your browser',
	'blockedLink.body':
		'The browser doesn’t open links from a controller. Open this address in a new tab:',
	'blockedLink.copy': 'Copy',
	'blockedLink.copied': 'Copied. Paste it into a new tab.',
	'blockedLink.copyFailed': 'Couldn’t copy it: type it into a new tab.',
	'blockedLink.close': 'Close',

	// "Before you play", where a sign-in or a session waits for the player to accept the terms; or
	// "We updated the terms", with a line on what changed, for a player who accepted earlier ones.
	'beforeYouPlay.title': 'Before you play',
	'beforeYouPlay.updatedTitle': 'We updated the terms',
	'beforeYouPlay.changed':
		'The Terms of use and the Privacy notice changed. To keep playing, accept them.',
	'beforeYouPlay.accept': 'Accept and continue',
	'beforeYouPlay.accepting': 'Accepting…',
	'beforeYouPlay.notNow': 'Not now',
	// The terms this version asks players to accept are no longer the current ones.
	'beforeYouPlay.outdated':
		'This version of Partydita is out of date. Open it again to get the new one.',

	// The account screen, which "Your profile" opens: who they are, their nickname and the accounts
	// they sign in with; and "Your character", on the profile, with their avatar.
	'account.title': 'Your account',
	'account.close': 'Close',
	// Its Back where it opened from "Your profile", which it goes back to.
	'account.backToProfile': 'Back to your profile',
	'account.loading': 'Loading your account…',
	// Why the server refused a nickname, an avatar or a character, where the player changed it.
	'account.badNickname': 'Write a nickname.',
	'account.blockedWord': 'That nickname isn’t allowed. Try another one.',
	'account.badAvatar': 'That avatar can’t be picked. Try another one.',
	'account.badCharacter': 'That character can’t be picked. Try another one.',
	'account.lockedCosmetic': 'You don’t have that yet. Get it first.',
	// The Shop, where the 3D character the plaza draws the player as is dressed, and what it wears
	// and the plaza's gestures are tried on and bought: its title, which its row in "Your profile"
	// says too; its first tab, the character's colors; while it loads, as it shows; and over the
	// gestures' sheet, its Close, and its Back, which goes back to that sheet.
	'shop.title': 'Shop',
	'shop.loading': 'Loading the shop…',
	'shop.close': 'Close',
	'shop.backToMoments': 'Back to gestures and phrases',
	// Where buying what the character may wear failed.
	'account.buyTryAgain': 'It couldn’t be bought just now. Try again.',
	// Linking an account a player signs in with.
	'account.link': 'Link {provider}',
	// Why an account couldn't be unlinked.
	'account.notLinked': 'That account was no longer linked.',
	'account.lastAccount': 'It’s the only account you sign in with, so it stays linked.',
	// A guest's way to keep everything they have: signing in with an account.
	'account.signInWith': 'Sign in with {provider}',

	// A player's profile, card and progress after a game, as the production client says them: the
	// level with its rank's name, each rank by name, the XP into the level of the XP it needs and
	// what's left to the next, the founder's badge and what it means, the guest's badge, how many
	// games and wins, the favorite game, a game's own line, and a game this app doesn't have. A key
	// that ends in "One" is its text for 1.
	'profile.level': 'Level {level} · {rank}',
	'profile.rank.bronze': 'Bronze',
	'profile.rank.silver': 'Silver',
	'profile.rank.gold': 'Gold',
	'profile.rank.platinum': 'Platinum',
	'profile.rank.diamond': 'Diamond',
	'profile.guest': 'Guest',
	// The coins the player earned by playing, by a coin.
	'profile.coins': '{count} coins',
	'profile.coinsOne': '1 coin',

	// "Your profile", which the player in the screen's bar opens, as the production client words it:
	// its title, its close and its loading; the way to the account screen; how far the player is from
	// being a founder, and the beta's notice, while the server still makes founders; what playing as
	// a guest means; with no game played, what it will show; its other sections; when a recent game
	// ended, today, yesterday or on its date; and the player's place in it, or none where they scored
	// nothing.
	'profile.title': 'Your profile',
	'profile.close': 'Close',
	// Back from a step in its place, its achievements or "Your character".
	'profile.backToProfile': 'Back to your profile',
	'profile.loading': 'Loading your profile…',

	// The nicknames the entry suggests, one at random: funny, neutral, and no longer than a nickname
	// can be.
	'nickname.taco': 'Dancing Taco',
	'nickname.avocado': 'Sneaky Avocado',
	'nickname.churro': 'Turbo Churro',
	'nickname.llama': 'Sleepy Llama',
	'nickname.mango': 'Cosmic Mango',
	'nickname.cactus': 'Rocking Cactus',
	'nickname.empanada': 'Ninja Empanada',
	'nickname.pickle': 'Lucky Pickle',
	'nickname.burrito': 'Flying Burrito',
	'nickname.penguin': 'Salsa Penguin',
	'nickname.pinata': 'Party Piñata',
	'nickname.volcano': 'Shy Volcano',
	'nickname.nacho': 'Mystery Nacho',
	'nickname.armadillo': 'Zen Armadillo',
	'nickname.quesadilla': 'Rocket Quesadilla',
	'nickname.jalapeno': 'Jolly Jalapeño',
	'nickname.coconut': 'Bouncy Coconut',
	'nickname.tamale': 'Mighty Tamale',
	'nickname.papaya': 'Giggly Papaya',
	'nickname.alpaca': 'Brave Alpaca',

	'plaza.loading': 'Loading the plaza…',
	// The 2D plaza, where the 3D one can't draw.
	'plaza.unavailable': 'The 3D plaza isn’t available on this device.',
	// Why the 3D plaza doesn't show, where the player can bring it back.
	'plaza.off': 'The 3D plaza is turned off.',
	'plaza.tooSlow': 'The 3D plaza was too slow on this device, so it’s hidden.',
	'plaza.show': 'Show the 3D plaza',
	// The 2D plaza's list of who's in the room: each one, the player marked, and where they are, at
	// a table or about the plaza, or away. Where each is, the room's rows in Friends say too.
	'plaza.inRoom': 'In the room',
	'plaza.you': '{name} (you)',
	'plaza.atTable': 'At the game table',
	'plaza.about': 'In the plaza',
	'plaza.away': 'Away',
	// While a game runs: which one, and who only watches it.
	'plaza.gameOn': 'Now playing: {game}',
	'plaza.watching': 'Watching',
	// Under the 2D plaza's table: who sits at it, joined as a sentence lists them, or nobody yet.
	'plaza.and': 'and',
	'plaza.nobody': 'Nobody’s at the table yet.',

	// The panel over the plaza where the player's own room, or the activity's, couldn't come: trying
	// again, which says the room is on its way while it is, or joining one by its code, with what its
	// button says while it's on its way, and why it failed.
	'room.title': 'Play with friends',
	'room.or': 'or',
	'room.code': 'Room code',
	'room.join': 'Join',
	'room.joining': 'Joining…',
	// Typed in the field, something that can't be a room's code: its number of letters.
	'room.badCode': 'A room’s code has {length} letters.',
	'room.notFound': 'There’s no room with that code. Check it and try again.',
	'room.tooManyAttempts': 'Too many wrong codes. Wait a few minutes, then try again.',
	'room.tooManyRooms': 'You’ve created too many rooms lately. Wait a while, then try again.',
	'room.serversFull': 'The servers are full right now. Try again in a little while.',
	'room.activityUnreachable': 'Couldn’t get into this activity’s room.',
	'room.activityTooOften':
		'You’ve tried to get into this activity’s room too many times lately. Wait a while, then try again.',
	// In a room: its code, the player getting in, and leaving, which asks first.
	'room.label': 'Room',
	'room.leave': 'Leave',
	'room.leaveConfirm': 'Leave this room?',
	'room.stay': 'Stay',
	// A public room, where strangers meet: the mark after a globe on the room's chip and its panel's
	// head, which screen readers hear as part of each.
	'room.public': 'Public',
	// A code typed for the room the player is already in.
	'room.here': 'You’re already in that room.',
	// The room on its way: its panel, the first time Friends shows it, its chip as the player goes
	// home, and "Try again" while it does.
	'room.loading': 'Loading the room…',
	// Why the player is back in their own room, or in none where that was the activity's: the room
	// says they left it, as from another tab or device, the host took them out of it, the room is
	// gone, as a link's that found none, or it, or its audience, has no place for them.
	'room.left': 'You left that room.',
	'room.removed': 'The host removed you from the room. You can come back with its code.',
	'room.blocked': 'The host blocked you from that room. You can’t come back while it lasts.',
	'room.gone': 'That room no longer exists.',
	'room.fullNow': 'That room is full now. Try again later.',
	'room.audienceFull': 'That room’s audience is full. Try again later.',
	// The quiet note under the bar while the room's connection opens again by itself.
	'room.reconnecting': 'Reconnecting to the room…',
	// Between games, a public room about to take its people to a fuller one: how many are there, the
	// seconds left; "Stay" (`room.stay`) keeps the player in this room.
	'room.publicMove': 'We’re moving to a room with {count} people',
	'room.publicMoveOne': 'We’re moving to a room with 1 person',
	'room.publicMoveIn': 'In {seconds} s',
	// In the settings, under the language picker, while the player is in a public room in another
	// language than the one picked, which a public room never changes: the room's language, its own
	// name after it, over the way to a room in the one picked.
	'room.languageHere': 'This room’s language',
	// In a public room's panel, how many play in public rooms in each other language now, said in
	// full to screen readers.
	'room.playingNow': '{count} people playing now',
	'room.playingNowOne': '1 person playing now',
	'room.playingNowNone': 'Nobody playing now',
	// Inside an Activity, to a player who has been alone in its room for a while: a public room to
	// play in meanwhile, the nickname they'd play there under, with "Change", which opens the account
	// screen; and the card's close.
	'activity.offerTitle': 'Play with people while your friends arrive?',
	'activity.offerAs': 'You’ll play as {name}',
	'activity.offerChange': 'Change',
	'activity.offerGo': 'Go to a public room',
	'activity.offerClose': 'Not now',
	// In the public room they went to, once someone else opens the Activity, between games: the
	// seconds left before they go back to the Activity's room; "Stay" (`room.stay`) keeps them.
	'activity.returnTitle': 'Someone joined your activity',
	'activity.returnIn': 'Back to the activity’s room in {seconds} s',
	// Why the player is out of the room they're in, which won't open again by itself, and the press
	// that opens it again, over the room paused behind: another tab or device took over, as a title
	// over what that leaves here, or anything else that can work again.
	'room.replaced': 'You opened this room on another device',
	'room.pausedHere': 'It’s paused here.',
	'room.playHere': 'Play here',
	'room.noPlace': 'The room has no place for you right now.',
	'room.lost': 'The connection to the room was lost.',
	// Inviting friends: the platform's own way, with the room's line where it sends words with the
	// link, which says when it copied them, or, when it can't, the room's code for the player to
	// tell them.
	'room.invite': 'Invite',
	'room.inviteMessage': 'Join my Partydita room: {code} · free, no download',
	'room.inviteCopied': 'Invitation copied!',
	'room.inviteFailed': 'Couldn’t open the invite. Tell your friends the code: {code}',
	// In a public room, Invite invites to the player's own room: pressed with a game running, they
	// go there once it ends, which a notice says meanwhile.
	'room.inviteAfterGame': 'You’ll go to your private room when this game ends.',
	// Copying the room's link, which says when it copied it, or, when it can't, the room's code to
	// tell.
	'room.linkCopied': 'Link copied!',
	'room.linkFailed': 'Couldn’t copy the link. Tell your friends the code: {code}',
	// The dialog of the room's link as a QR code, which a phone's camera opens.
	'room.qrTitle': 'Scan it with your phone’s camera',
	'room.qrClose': 'Close',
	// The notice, for a few seconds, that the room has a new host: the player, or someone else.
	'room.hostNowYou': 'You are the host now',
	'room.hostNow': '{name} is the host now',
	// The same notice as the player comes into a room with someone else in it: who hosts it.
	'room.hostIsYou': 'You’re the host',
	'room.hostIs': '{name} is the host',
	// The player's own nickname or avatar, saved on the account screen, that the room didn't take.
	'room.profileNotShown': 'Your new nickname, avatar or character didn’t reach the room.',
	'room.nameBlocked': 'This room can’t show that nickname.',
	// The night's final, whose points count double, as a mark, with its words for screen readers.
	'night.final': 'Final · ×2',
	'night.finalLabel': 'The night’s final: points count double',

	// The ways to the community's Discord server, as the production client words them: its link,
	// which the room's panel names Discord's mark by too; on "Your profile", from the silver rank
	// up and for a founder, that their rank shows there, and how; the room panel's cards, one while
	// the room waits for players and one after the night's awards, and their close; and the link
	// that adds Partydita to the player's own Discord server.
	'community.join': 'Join the community',
	'community.rank': 'Show off your rank on Discord',
	'community.rankHint':
		'With your Discord account, your rank shows next to your name on our server.',
	'community.founderHint':
		'With your Discord account, your rank and your Founder badge show next to your name on our server.',

	// A room where someone streams: the chip that says so, shown in capitals, on the streamer's row
	// and for the room, and what screen readers hear in its place; and the notice to a member already
	// inside as it goes live, or coming back while it is, naming who streams, one or several, with the
	// button that dismisses it.
	'live.chip': 'Live',
	'live.roomLabel': 'This room is live',
	'live.noticeOne': '{names} is streaming: what you write may show on their stream.',
	'live.noticeMany': '{names} are streaming: what you write may show on their stream.',
	'live.noticeAnd': 'and',
	'live.gotIt': 'Got it',

	// Partydita's team: the mark beside a member's name, the same in every language, and what screen
	// readers hear in its place; and the notice as one of them first comes into the room.
	'team.chip': 'DEV',
	'team.label': 'Partydita team',
	'team.joined': 'A Partydita dev joined!',

	// The door of a room where someone streams: once the time to answer ran out, why the player is
	// out.
	'door.timedOut': 'The time to join the room ran out.',

	// Why the room refused what a player in its audience asked, from its code.
	'inAudience.noInvite': 'That invitation is gone.',
	'inAudience.gameRunning': 'You can move to the players when this game ends.',
	'inAudience.noSeat': 'There’s no free seat.',
	'inAudience.blocked': 'The host blocked you from this room.',
	// In a member's dialog that asks to confirm leaving, the way to the audience instead, and what it
	// does.
	'toAudience.watch': 'Watch from the audience',
	'toAudience.body': 'You leave your seat for the audience. Your points in this game stay.',

	// A member in the room's panel, and their card: reporting them, and for the host, handing them
	// the host's role, removing them or blocking them, each asked first, the question over what it
	// means, and why the room refused.
	'member.you': 'You',
	'member.host': 'Host',
	'member.away': 'Away',
	'member.watching': 'Watching',
	'member.close': 'Close',
	// A bot in the room, and the host's way to take one out.
	'member.bot': 'Bot',
	// A member's level after their name, as short as the production client's chip, and as a screen
	// reader says it.
	'member.level': 'Lv {level}',
	'member.levelLabel': 'Level {level}',

	// The room's audience in its panel and at a table: how many are in it; and the host's list,
	// opened from the panel's count, while its code comes: the door option and what it means, who
	// asked to play, the audience's top, inviting one of them while a seat is free, the invitation
	// made, and why the room refused.
	'roomAudience.count': 'Audience ({count})',
	// The round Back at the list's head, which closes it, back on the room's panel.
	'roomAudience.back': 'Back to the room',
	'roomAudience.loading': 'Loading the audience…',

	// The settings, from the gear in the screen's bar, and closing them; back to them from a
	// setting's choices; the line under the languages; and at their foot, the build's version and
	// the commit it was made from, so that a tester can name what they ran.
	'settings.title': 'Settings',
	'settings.close': 'Close',
	'settings.back': 'Back to Settings',
	'settings.languageHint': 'This device remembers the language you choose.',
	'settings.version': 'Version {version} ({commit})',

	// The graphics setting, and its choices, each with a line that says what it does.
	'graphics.title': 'Graphics',
	'graphics.auto': 'Automatic',
	'graphics.high': 'High',
	'graphics.medium': 'Medium',
	'graphics.low': 'Low',
	'graphics.off': 'Off: the 2D plaza',
	'graphics.autoLine': 'Adjusts itself to your device.',
	'graphics.highLine': 'More detail, for more powerful devices.',
	'graphics.mediumLine': 'Detail and smoothness in balance.',
	'graphics.lowLine': 'Less detail, smoother on simpler devices.',
	'graphics.offLine': 'No 3D. The games work the same.',

	// The interface's size, its choices a share of its own size, and a line under them.
	'size.title': 'Interface size',
	'size.hint': 'On a small screen, it grows only as far as it fits.',

	// The volume of every sound, and its levels: off is the mute.
	'sound.title': 'Sound',
	'sound.off': 'Off',
	'sound.veryLow': 'Very low',
	'sound.low': 'Low',
	'sound.medium': 'Medium',
	'sound.high': 'High',
	'sound.close': 'Close',

	// The chip in the screen's bar while streamer mode is on, and how screen readers name it; and
	// its sheet: the switch, its one line of help, while it's on the games whose secrets go into
	// the secret card, under their heading and its line, and closing it.
	'streamer.chip': 'Streamer mode',
	'streamer.on': 'Streamer mode: on',
	'streamer.title': 'Streamer mode',
	'streamer.hint': 'Your secrets go into a card you can move anywhere: put your webcam over it.',
	'streamer.secretCard': 'Secret card',
	'streamer.secretGames': 'Choose the games whose secrets go in the card.',
	'streamer.close': 'Close',
	// Turning streamer mode off as the room's last streamer, where its door closes with the stream
	// and someone watches: the question, who's watching and what happens to them, by how many fit,
	// with one more line during a game, and its buttons. Then what the room's stream ending tells
	// its audience: to each one it seats, and to the rest during a game.
	'liveOff.title': 'Turn off streamer mode?',
	'liveOff.allFitOne': '1 person is watching from the audience. They’ll join the room as a player.',
	'liveOff.allFit':
		'{count} people are watching from the audience. They’ll join the room as players.',
	'liveOff.someFitOne':
		'{count} people are watching from the audience, and 1 place is free. The first one joins the room; the rest keep watching and can join as places free up.',
	'liveOff.someFit':
		'{count} people are watching from the audience, and {seats} places are free. The first {seats} join the room; the rest keep watching and can join as places free up.',
	'liveOff.noneFitsOne':
		'1 person is watching from the audience, and the room is full. They keep watching and can join when a place frees up.',
	'liveOff.noneFits':
		'{count} people are watching from the audience, and the room is full. They keep watching and can join as places free up.',
	'liveOff.midGame': 'They join when this game ends.',
	'liveOff.turnOff': 'Turn off',
	'liveOff.cancel': 'Cancel',
	'liveOff.seated': 'Streaming is over: you’re in the room now.',
	'liveOff.later': 'Streaming is over: you’ll join the players when this game ends.',

	// The plaza's controls: in a room, its chip at the top, with its code and how many are in it,
	// which opens the room's panel; and the bar at the foot, with Invite, Play and Profile, and the
	// first time on the device, the tip over Play.
	'bar.room': 'Room {code}',
	'bar.play': 'Play',
	'bar.profile': 'Profile',
	'bar.playTip': 'Start here',
	'bar.playTipClose': 'Close the tip',
	// In a public room, in the tip's place over Play, a chip whose press is Play's, which sits the
	// player at the table: counting down to start the game picked by itself, which game and in how
	// many seconds, then the word that joins it; and while a game runs, the way into it, where the
	// player watches until the room seats them at its next round. To the room's audience, while a
	// game runs, the way to watch it, after why they can't play it where the room has no seat to give.
	'bar.startsIn': '{game} in {seconds} s',
	'bar.join': 'Join',
	'bar.nextRound': 'Join the game',
	'bar.roomFull': 'Room full',
	// Over Play where neither the tip nor that chip shows, from a week before it, the community's game
	// night in its Discord server: its name, the same in English and Spanish; once it started, that
	// it's on, in its date's place; what it is; and the bubble's close. Its "Join" is the chip's.
	'bar.night': 'Noche Partydita',
	'bar.nightNow': 'Now',
	'bar.nightLine': 'All together on Discord, with a prize for the winner.',
	'bar.nightClose': 'Close the invitation',
	// On a computer, the key that presses Play beside its word, while the keyboard is in use, and a
	// controller's button, while one is.
	'bar.keyEnter': 'Enter',
	'bar.keyPad': 'A',
	'friends.close': 'Close',

	// To someone in the room's audience, in the plaza while a game runs: the way to it, which they
	// watch with no seat at its table, in the room's panel and on a public room's chip over Play.
	'audienceGame.watch': 'Watch the game',

	// The plaza's table, where every game is played.
	'table.name': 'Game table',
	'table.sit': 'Sit at the game table',
	// Sitting at the table until the room has the player, as while the one every way there creates
	// out of a room is on its way.
	'table.roomComing': 'Getting the room ready…',
	// An action the room never answered.
	'lobby.noAnswer': 'The room didn’t answer, so it may not have gone through.',

	'table.back': 'Back to the plaza',
	'table.hidePlaza': 'Hide plaza',
	'table.showPlaza': 'Show plaza',
	// At the top of a game's table while the player only watches the game, as one who came in
	// mid-game: that they watch, and where the room seats them at its next round, as the Zapping's
	// next spin does, that they play then. The first also where a round's game's controls would be,
	// since the top says when they play (game-kit's `watchingLineOf`).
	'table.watching': 'You’re watching',
	'table.watchingNext': 'You play next round',

	// A game this app doesn't have, as a sentence names it. Each game ships its own name.
	'game.unknown': 'a game',

	// A game's screen at its table, and its lobby wherever it's launched from, while the game loads,
	// and when it couldn't; a game that can't be played here; and what says a game the room names
	// isn't in this version of the app, where the platform has no way to a newer one.
	'game.loading': 'Loading the game…',
	'game.loadFailed': 'Couldn’t load the game. Check your connection.',
	'game.missing': 'This game isn’t in this version yet',
	// The end-of-round moment over a game's screen: what a tap on it, A, Enter, B or Escape do.
	'moment.skip': 'Skip',
	// A public room's lobby while it counts down to start the game by itself: when, for everyone,
	// and Start for whoever may, which starts it sooner.
	'kit.nextIn': 'Next game starts in {seconds} s',
	// For a few seconds, as someone arrives while a public room counts down, by the name the room
	// gives them: over the lobby's countdown, and over the plaza's.
	'kit.arrived': '{name} arrived',
	// The secret card, in streamer mode, face down: its words, and as screen readers hear it.
	'kit.secretSee': 'Tap to see',
	'kit.secretDown': 'Secret card, face down',

	// Whose avatar it is, for screen readers and for a photo that can't show.
	'avatar.label': '{name}’s avatar',

	// The Daily Trivia, as the production client words it: its card in the panel and its screen's
	// title, its start, each question with its category, the result's grid, hits and points, the
	// streak, a day with none, and its frame while its screen comes. What a play gave says it as the
	// card after a game does.
	'daily.title': 'Daily Trivia',
	'daily.number': 'Daily Trivia #{day}',
	// The streak, in days.
	'daily.streak': '🔥 Streak: {count} days',
	'daily.streakOne': '🔥 Streak: 1 day',
	// The chip over the plaza, which shows only the title, once today's play is finished, as
	// screen readers hear it: the title first, so that a voice saying it presses it.
	'daily.chipPlayed': 'Daily Trivia: played today',
	'daily.score': '{hits}/{total} · {score} pts',
	// The Daily Trivia's frame while its screen comes, and its close.
	'daily.loading': 'Loading the Daily Trivia…',
	'daily.close': 'Close',
	// Today's play left halfway, on the card.
	'daily.unfinished': 'Not finished · {hits} of {total}',

	'language.label': 'Language',
	// A switch whose texts couldn't come: the language on screen stays, and "Try again" asks for
	// them once more. Each language's own name is apart from its texts (names/).
	'language.failed': 'Couldn’t change the language. Check your connection.',

	'help.hardwareAcceleration.web':
		'Turn on hardware acceleration in your browser’s settings (it may be called “Use graphics acceleration when available”), then restart the browser.',
	'help.hardwareAcceleration.discord':
		'In Discord, open User Settings, go to Advanced and turn on Hardware Acceleration. Discord restarts to apply it.',

	// The notice where the device draws the plaza without its graphics card, over the platform's
	// help on hardware acceleration.
	'softwareNotice.title': 'The plaza may run slowly without hardware acceleration',
	'softwareNotice.dismiss': 'Got it',

	// The notice that a new version of the app is out, and its button, as the platform offers it.
	'newVersion.title': 'A new version is ready',
	'newVersion.reload': 'Reload',
	'newVersion.closeActivity': 'Close the activity',
	// What Discord is told as the Activity closes for the new version.
	'newVersion.openAgain': 'A new version of Partydita is ready. Open the activity again to play.',
	// What says this version doesn't have a game the room names, over the platform's button: a
	// reload, or in Discord, closing the Activity.
	'newVersion.missingGame':
		'Your version does not have this game. Reload: you come back to this same room.',
	'newVersion.missingGameReopen':
		'Your version does not have this game: close the activity and open it again (you come back to this same room).',

	// The error where the platform couldn't get ready, as when Discord never answers the Activity:
	// what to do, over the platform's button, and what Discord is told as the Activity closes.
	'platformFailed.title': 'Oops, something went wrong',
	'platformFailed.reopen': 'Close the activity and open it again.',
	'platformFailed.closed': 'Partydita couldn’t start. Open the activity again to play.',

	// Sharing a result, as the platform offers it: the button's words, and the line under it where
	// sharing a text failed, which points to copying it instead.
	'share.share': 'Share',
	'share.onDiscord': 'Share on Discord',
	'share.downloadImage': 'Download image',
	'share.failed': 'Couldn’t share it: use Copy',
	'share.discordFailed': 'Discord didn’t open it: use Copy',

	// A game's result as an image, in its dialog over the game: its close, the image as screen readers
	// name it, while it's drawn, after a download, where sharing it failed, and where the platform can
	// only show it. And the line the image carries at its foot, which goes with it as its text.
	'shareImage.close': 'Close',
	'shareImage.drawing': 'Getting the image ready…',

	// The plaza's gestures and quick phrases: the button that opens them, in the bar or the dock, its
	// short word in the dock, and at a table among the strip's buttons; and their sheet, with each
	// gesture's word, and each phrase as the bubble over whoever says it shows it. A gesture the shop
	// sells that the player doesn't own is bought there, in the account's words.
	'moments.title': 'Gestures and phrases',
	'moments.short': 'Emotes',
	'moments.gestures': 'Gestures',
	'moments.phrases': 'Phrases',
	'moments.close': 'Close',
	'moments.gesture.wave': 'Wave',
	'moments.gesture.clap': 'Clap',
	'moments.gesture.dance': 'Dance',
	'moments.gesture.laugh': 'Laugh',
	'moments.gesture.cheer': 'Cheer',
	'moments.gesture.bow': 'Bow',
	'moments.gesture.cumbia': 'Cumbia',
	'moments.phrase.hello': 'Hello!',
	'moments.phrase.good_game': 'Good game!',
	'moments.phrase.one_more': 'One more?',
	'moments.phrase.wait_for_me': 'Wait for me!',
	'moments.phrase.lets_go': 'Let’s go!',

	// The piñata by the stage: the button that swings at it, over the plaza while the player stands
	// within its reach.
	'pinata.hit': 'Hit it!',
} as const satisfies Record<string, string>;
