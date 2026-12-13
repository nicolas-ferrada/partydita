// The English texts. Their keys are every key the app has, and a {name} in a text is a parameter.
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
	'account.nickname': 'Nickname',
	'account.nicknameLimit': 'Up to {max} characters.',
	'account.save': 'Save',
	'account.saving': 'Saving…',
	'account.saved': 'Saved.',
	// Why the server refused a nickname, an avatar or a character, where the player changed it.
	'account.badNickname': 'Write a nickname.',
	'account.blockedWord': 'That nickname isn’t allowed. Try another one.',
	'account.badAvatar': 'That avatar can’t be picked. Try another one.',
	'account.badCharacter': 'That character can’t be picked. Try another one.',
	'account.lockedCosmetic': 'You don’t have that yet. Get it first.',
	// The avatars a player picks from, besides the presets: the one that follows the accounts they
	// link, their initial, their 3D character's portrait, and each linked account's photo.
	'account.avatar': 'Avatar',
	'account.avatarDefault': 'Automatic',
	'account.avatarInitial': 'Initial',
	'account.avatarCharacter': 'My character',
	'account.avatarPhoto': '{provider} photo',
	// The Shop, where the 3D character the plaza draws the player as is dressed, and what it wears
	// and the plaza's gestures are tried on and bought: its title, which its row in "Your profile"
	// says too; its first tab, the character's colors; while it loads, as it shows; and over the
	// gestures' sheet, its Close, and its Back, which goes back to that sheet.
	'shop.title': 'Shop',
	'shop.colors': 'Colors',
	'shop.loading': 'Loading the shop…',
	'shop.close': 'Close',
	'shop.backToMoments': 'Back to gestures and phrases',
	// The 3D character the plaza draws the player as: its body's color, what it wears on its head,
	// face and neck, or none, its body's pattern, and the color of all it wears, with a preview of it.
	'account.characterBody': 'Body color',
	'account.characterHead': 'Head',
	'account.characterFace': 'Face',
	'account.characterNeck': 'Neck',
	'account.characterPattern': 'Pattern',
	'account.characterAccent': 'Accessory color',
	'account.characterPreview': 'Your character, as the plaza shows it',
	// What the character may wear that the player can't yet: bought with coins, or a rank's, an
	// achievement's or an event's. By a choice, for screen readers, how it's had; at the foot, the
	// look's pieces bought and worn in one press, how many more coins they take, or how one is had.
	'account.itemRank': 'earned at the {rank} rank',
	'account.itemAchievement': 'earned with the {achievement} achievement',
	'account.itemEvent.night_winner': 'for whoever wins a Partydita Night',
	'account.itemEvent.holiday_night': 'for whoever plays on the holidays’ night',
	'account.buyFor': 'Buy for {count} coins',
	'account.buyAndWear': 'Buy and wear for {count} coins',
	'account.buying': 'Buying…',
	'account.coinsShort': '{count} more coins to buy it',
	'account.coinsShortOne': '1 more coin to buy it',
	'account.rankEarns': 'You get it when you reach the {rank} rank.',
	'account.achievementEarns': 'You get it with the {achievement} achievement.',
	'account.eventGives.night_winner': 'It goes to whoever wins a Partydita Night.',
	'account.eventGives.holiday_night': 'It goes to whoever plays on the holidays’ night.',
	'account.notSold': 'You can’t get this one yet.',
	'account.buyTryAgain': 'It couldn’t be bought just now. Try again.',
	// The accounts a player signs in with: linking one, and unlinking one, which asks first.
	'account.accounts': 'Linked accounts',
	'account.linked': 'Linked',
	'account.link': 'Link {provider}',
	'account.unlink': 'Unlink {provider}',
	'account.unlinking': 'Unlinking…',
	'account.cancel': 'Cancel',
	// Each confirmation's question, its title, and what it means, its words.
	'account.unlinkTitle': 'Unlink {provider}?',
	'account.unlinkConfirm':
		'Signing in with it will no longer open this account, and its photo goes with it.',
	'account.unlinkDiscord': 'Opening Partydita inside Discord will then create a new account.',
	'account.unlinked': '{provider} is no longer linked.',
	'account.notLinked': 'That account was no longer linked.',
	'account.lastAccount': 'It’s the only account you sign in with, so it stays linked.',
	// A guest has no linked account: signing in with one keeps everything they have.
	'account.guest': 'You’re playing with a guest account.',
	'account.guestSignIn': 'Sign in to keep your profile and everything in it.',
	'account.signInWith': 'Sign in with {provider}',
	// Leaving: logging out on this device, or switching account, which logs out first, and logging
	// out everywhere or deleting the account, which each ask first.
	'account.switchAccount': 'Switch account',
	'account.logOut': 'Log out',
	'account.logOutEverywhere': 'Log out everywhere',
	'account.logOutEverywhereTitle': 'Log out on all your devices?',
	'account.logOutEverywhereConfirm':
		'This one logs out now, and the others as soon as their session runs out.',
	'account.loggingOut': 'Logging out…',
	'account.delete': 'Delete my account',
	'account.deleteTitle': 'Delete your account?',
	'account.deleteConfirm':
		'Your profile, its game history and totals, and its links to other accounts are deleted. This can’t be undone.',
	'account.deleteForGood': 'Delete for good',
	'account.deleting': 'Deleting…',
	// Where logging out would be, where the platform signs the player in with its own account.
	'account.inActivity':
		'Inside Discord you play with your Discord account. To use another one, switch accounts in Discord.',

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
	'profile.xp': '{into}/{needed} XP',
	'profile.xpToNext': '{left} XP to level {level}',
	'profile.xpToNextOne': '1 XP to level {level}',
	'profile.founder': 'Founder',
	'profile.founderMeans': 'Reached level {level} during the beta',
	'profile.guest': 'Guest',
	'profile.games': '{count} games',
	'profile.gamesOne': '1 game',
	// The coins the player earned by playing, by a coin.
	'profile.coins': '{count} coins',
	'profile.coinsOne': '1 coin',
	'profile.won': '{count} won',
	'profile.wonOne': '1 won',
	'profile.favorite': 'Favorite: {game}',
	'profile.played': '{count} played',
	'profile.playedOne': '1 played',
	'profile.best': 'best {points}',
	'profile.anotherGame': 'Another game',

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
	'profile.edit': 'Edit your account',
	'profile.founderProgress': 'Founder: level {level} of {goal}',
	'profile.beta':
		'Beta · progress resets at launch. Reach level {level} before then, with an account, and you’re a Founder for good',
	'profile.guestTitle': 'You’re playing as a guest',
	'profile.guestWhy':
		'What you play stays only on this device: it’s lost if you clear its data, switch devices or don’t play for {days} days. With an account you have it everywhere, Discord included, and it’s how you become a Founder.',
	'profile.empty':
		'Play a game and you’ll see your level, your numbers and your achievements here.',
	'profile.playedWith': 'Played with',
	'profile.recent': 'Recent games',
	'profile.today': 'today {time}',
	'profile.yesterday': 'yesterday {time}',
	'profile.place': '#{place} of {players}',
	'profile.noPlace': 'no points · {players} players',
	'profile.noPlaceOne': 'no points · 1 player',

	// The heading of a player's numbers by game, on a member's card and on "Your profile", as the
	// production client says it, and what a member's card's place says while it loads.
	'profile.byGame': 'By game',
	'profile.cardLoading': 'Loading their profile…',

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
	'room.connecting': 'Getting in…',
	'room.leave': 'Leave',
	'room.leaveConfirm': 'Leave this room?',
	'room.stay': 'Stay',
	// A public room, where strangers meet: the mark after a globe on the room's chip and its panel's
	// head, which screen readers hear as part of each.
	'room.public': 'Public',
	// In a room, the field for another room's code, which says so where it's the room's own, and the
	// question before going, where someone else is in the room the player would leave.
	'room.joinWithCode': 'Join with a code',
	'room.here': 'You’re already in that room.',
	'room.moveConfirm': 'Go to the other room?',
	'room.moveMeans': 'You’ll leave this one.',
	'room.go': 'Go',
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
	// In a public room's panel: the ways to other rooms, a public room in each other language with how
	// many play in public rooms in it now, said in full to screen readers, and the player's own room.
	'room.otherRooms': 'Other rooms',
	'room.playingNow': '{count} people playing now',
	'room.playingNowOne': '1 person playing now',
	'room.playingNowNone': 'Nobody playing now',
	'room.mine': 'Your private room',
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
	// On the podium of a game in a public room, at most once a day: whether the player plays with
	// their family; the button that takes them to their own room and invites to it, and the card's
	// close.
	'family.title': 'Play with your family?',
	'family.invite': 'Invite your family',
	'family.close': 'Not now',
	// Why the player is out of the room they're in, which won't open again by itself, and the press
	// that opens it again: another tab or device took over, or anything else that can work again.
	'room.replaced': 'You’re playing in this room on another tab or device.',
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
	// Beside "Invite" on a computer, where the platform invites by the room's link: copying the link
	// alone, which says when it copied it, or, when it can't, the room's code to tell.
	'room.copyLink': 'Copy link',
	'room.linkCopied': 'Link copied!',
	'room.linkFailed': 'Couldn’t copy the link. Tell your friends the code: {code}',
	// The room's link as a QR code, which a phone's camera opens: the button beside "Invite", as
	// screen readers name it, and its dialog.
	'room.qr': 'QR code',
	'room.qrTitle': 'Scan it with your phone’s camera',
	'room.qrClose': 'Close',
	// Who's in the room, which the player folds away and brings back.
	'room.members': 'In the room',
	// The notice, for a few seconds, that the room has a new host: the player, or someone else.
	'room.hostNowYou': 'You are the host now',
	'room.hostNow': '{name} is the host now',
	// The same notice as the player comes into a room with someone else in it: who hosts it.
	'room.hostIsYou': 'You’re the host',
	'room.hostIs': '{name} is the host',
	// The player's own nickname or avatar, saved on the account screen, that the room didn't take.
	'room.profileNotShown': 'Your new nickname, avatar or character didn’t reach the room.',
	'room.nameBlocked': 'This room can’t show that nickname.',
	// While a game runs: which one, and, to a player who only watches it, that the game lets them in.
	'room.gameOn': 'Now playing: {game}',
	'room.youWatch': 'You’re watching. You’ll join when the game lets you in.',
	// Back in the lobby, the last game: which one, and who won, one or several, as its podium named
	// them, or that nobody did, or that the host ended it, which keeps no points. From a result kept
	// from before the server named winners, who had the most points, as it counted them, or that
	// nobody scored.
	'room.lastGame': 'Last game: {game}',
	'room.lastWonOne': '{names} won.',
	'room.lastWonMany': '{names} won.',
	'room.lastAnd': 'and',
	'room.lastNobody': 'Nobody won.',
	'room.lastTop': 'Most points ({points}): {names}',
	'room.lastYou': '{name} (you)',
	'room.lastEnded': 'The host ended it, so no points were kept.',
	'room.lastNone': 'Nobody scored.',
	// The night's standing, between games, in the table's lobby and the room's panel: its name, who
	// leads the night's points and by how much, or who are tied at the top and on how many, and how
	// many games are left before the night's final, or that it's next; and the final itself, whose
	// points count double, as a mark, with its words for screen readers.
	'night.title': 'Tonight’s points',
	'night.leads': '{name} leads by {points} points',
	'night.leadsOne': '{name} leads by 1 point',
	'night.leadYou': 'You lead by {points} points',
	'night.leadYouOne': 'You lead by 1 point',
	'night.tied': '{names} are tied at {points}',
	'night.finalIn': '{count} games to the final',
	'night.finalInOne': '1 game to the final',
	'night.finalNext': 'The final is next',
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
	'community.waitingTitle': 'Partydita’s community',
	'community.waitingBody':
		'Our Discord has people to play with, news, and a game night every month.',
	'community.nightTitle': 'Had fun?',
	'community.nightBody':
		'Once a month we all play together on our Discord, with a prize for the winner.',
	'community.close': 'Close',
	'community.addToServer': 'Add Partydita to your server',

	// A room where someone streams: the chip that says so, shown in capitals, on the streamer's row
	// and for the room, and what screen readers hear in its place; and the notice to a member already
	// inside as it goes live, or coming back while it is, naming who streams, one or several, with the
	// button that dismisses it.
	'live.chip': 'Live',
	'live.memberLabel': '{name} is live',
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

	// The door of a room where someone streams, to a newcomer: who streams, one or several, joined as
	// a podium joins them; what may show on their stream; coming in or going back; and, once the time
	// to answer ran out, why the player is out.
	'door.streamingOne': '{names} is streaming',
	'door.streamingMany': '{names} are streaming',
	'door.and': 'and',
	'door.body': 'Your nickname, your avatar and what you write may show on their stream.',
	'door.join': 'Join',
	'door.back': 'Go back',
	'door.timedOut': 'The time to join the room ran out.',

	// The card of a player in the room's audience: that they're in it, what they do there, and their
	// points; "Move to the players", which takes a seat or asks the host for one; the hand they
	// raised, which they lower again; a room with no seat to give, or nobody playing; the host's
	// invitation, turned down or taken; and why the room refused, from its code.
	'inAudience.title': 'You’re in the audience',
	'inAudience.vote': 'You vote in every game and earn your own points.',
	'inAudience.points': 'Your points: {points}',
	'inAudience.play': 'Move to the players',
	'inAudience.asked': 'You asked to play: the host picks.',
	'inAudience.cancel': 'Cancel',
	'inAudience.full': 'The room is full: when a seat frees up, you can move to the players.',
	'inAudience.nobody': 'Nobody is playing: move to the players to start.',
	'inAudience.invited': 'You’re invited to play!',
	'inAudience.decline': 'No, thanks',
	'inAudience.accept': 'Play',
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
	'member.cancel': 'Cancel',
	'member.makeHost': 'Make host',
	'member.makeHostAsk': 'Make {name} the host?',
	'member.makeHostMeans': 'You’ll no longer be the host.',
	'member.remove': 'Remove',
	'member.removeAsk': 'Remove {name} from the room?',
	'member.removeMeans': 'They can come back with its code.',
	'member.block': 'Block',
	'member.blockAsk': 'Block {name}?',
	'member.blockMeans': 'They can’t come back while this room lasts.',
	// What it means while a game runs with them seated.
	'member.removeMeansInGame':
		'Their points still count in the result, and they can join again with the code.',
	'member.blockMeansInGame':
		'Their points still count in the result, and they can’t come back into this room.',
	'member.report': 'Report',
	'member.reportWhy': 'Why are you reporting {name}?',
	'member.reasonName': 'Their name',
	'member.reasonAvatar': 'Their avatar',
	'member.reasonBehavior': 'Their behavior',
	'member.reasonOther': 'Something else',
	'member.sending': 'Sending…',
	'member.reported': 'Thanks. Your report was sent, and a person will review it.',
	'member.gone': 'They’re no longer in the room.',
	'member.notHost': 'Only the host can do that, and you’re no longer the host.',
	'member.offline': 'They’re away right now. Try again once they’re back.',
	'member.tooFew': 'That would leave the game without enough players.',
	// What a public room, which has no host, answers to what a host does there: nobody may.
	'member.publicRoom': 'Nobody can do that in a public room.',
	'member.noAnswer': 'The room didn’t answer, so it may not have gone through.',
	// A bot in the room, and the host's way to take one out.
	'member.bot': 'Bot',
	'member.removeBot': 'Remove {name}',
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
	'roomAudience.first': 'Newcomers join the audience',
	'roomAudience.firstHint': 'Everyone who comes in waits in the audience, and you pick who plays.',
	'roomAudience.hands': 'Asked to play',
	'roomAudience.noHands': 'Nobody asked to play yet.',
	'roomAudience.top': 'Audience top',
	'roomAudience.invite': 'Invite',
	'roomAudience.invited': 'You invited {name}.',
	'roomAudience.noSeat': 'When a seat frees up, you can invite someone.',
	'roomAudience.afterGame': 'You can invite someone when this game ends.',
	'roomAudience.gone': 'They’re no longer in the audience.',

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
	// In a public room counting down to start the game picked by itself, in the tip's place over Play:
	// which game, and in how many seconds; and its last seconds, big, then this as the room starts it.
	'bar.startsIn': '{game} in {seconds} s',
	'bar.go': 'Go!',
	// On a computer, the key that presses Play beside its word, while the keyboard is in use, and a
	// controller's button, while one is.
	'bar.keyEnter': 'Enter',
	'bar.keyPad': 'A',
	'friends.close': 'Close',

	// The plaza's table, where every game is played.
	'table.name': 'Game table',
	'table.sit': 'Sit at the game table',
	'table.placeholder': 'The game will appear here.',
	// Sitting at the table until the room has the player, as while the one every way there creates
	// out of a room is on its way.
	'table.roomComing': 'Getting the room ready…',
	// The table's games: everyone but the host waits for the host's pick, and over the pick's lobby,
	// the host's strip of every game, named for screen readers as the way to change the game, says
	// which is the one the room holds, and why a locked one is. A game this app has but can't play yet
	// is coming soon. The game the table recommends to start with says so over its lobby's name, and
	// to screen readers in the strip.
	'table.waitPick': 'Waiting for {name} to pick a game',
	'table.change': 'Change game',
	'table.soon': 'Coming soon',
	'table.picked': 'Picked',
	'lobby.recommended': 'Recommended',
	// A game the room opens on its own once the night has played the room's mark of games, as the
	// night's awards: how many more it waits for, and how many the night played once it's open.
	'table.nightSoon': 'Opens in {count} more games',
	'table.nightSoonOne': 'Opens in 1 more game',
	'table.nightPlayed': '{count} games played',
	'table.nightPlayedOne': '1 game played',
	// A public room's strip, which picks nothing there, named for screen readers as the games it
	// shows, and its offer, under it, as one of them is pressed: to play that game in the player's
	// private room, which takes them there with it.
	'table.games': 'Games',
	'table.playPrivate': 'Play it in your private room',

	// To someone in the room's audience, in the plaza while a game runs: the way to it, which they
	// watch with no seat at its table.
	'audienceGame.watch': 'Watch the game',

	// Every game's lobby, from game-kit: who's in the room, the host's bots, and that a game alone
	// with bots is practice, or in a public room, whose bots are its own, that bots play with the
	// player while people arrive. Then why the room refused one of the lobby's actions. Each game
	// says the rest of its lobby in its own texts.
	'lobby.players': 'Players ({count})',
	'lobby.addBot': 'Add a bot',
	'lobby.invite': 'Invite friends',
	'lobby.addPlayers': 'Add players',
	'lobby.pickedBy': 'Picked by {name}',
	'lobby.count': '{count} players',
	'lobby.countOne': '1 player',
	'lobby.botsWatch': 'Bots don’t play this game: they watch.',
	'lobby.botsPractice': 'Playing alone with bots: it’s practice, no XP or coins',
	'lobby.botsMeanwhile': 'You play with bots until more people arrive',
	'lobby.notHost': 'Only the host can do that.',
	'lobby.inGame': 'A game is already on.',
	'lobby.unknownGame': 'This game can’t be played right now.',
	'lobby.badOptions': 'Those options can’t be used. Try other ones.',
	'lobby.badLocale': 'That language can’t be used.',
	'lobby.noGame': 'Pick the game first.',
	'lobby.notEnough': 'Not enough players to start. Add a bot or invite friends.',
	'lobby.tooMany': 'Too many players for this game.',
	'lobby.roomFull': 'The room is full: there’s no place for another bot.',
	'lobby.tooManyBots': 'The room already has all the bots it can.',
	'lobby.botGone': 'That bot is no longer in the room.',
	'lobby.noAwardsYet': 'No awards yet: play a little more.',
	'lobby.moving': 'Some players are moving to another room. Try again in a moment.',
	// A public room refused a pick, or anything else nobody may do there: the rule, and the way out.
	'lobby.publicRoom':
		'Public rooms always play Shuffle. To pick the game, play it in your private room.',
	'lobby.noAnswer': 'The room didn’t answer, so it may not have gone through.',

	'table.back': 'Back to the plaza',
	'table.hidePlaza': 'Hide plaza',
	'table.showPlaza': 'Show plaza',

	// A game this app doesn't have, as a sentence names it. Each game ships its own name.
	'game.unknown': 'a game',

	// A game's screen at its table, and its lobby wherever it's launched from, while the game loads,
	// and when it couldn't; a game that can't be played here; and what says a game the room names
	// isn't in this version of the app, where the platform has no way to a newer one.
	'game.loading': 'Loading the game…',
	'game.loadFailed': 'Couldn’t load the game. Check your connection.',
	'game.locked': 'This game is locked for now.',
	'game.missing': 'This game isn’t in this version yet',
	// The end-of-round moment over a game's screen: what a tap on it, A, Enter, B or Escape do.
	'moment.skip': 'Skip',

	// The pieces every game shows, from game-kit, as the production client's games say them: the
	// header's timer and points, everyone's points, the rules, the banner while the room opens again,
	// and a lobby's pace, words' language, options and start.
	'kit.reconnecting': 'Reconnecting…',
	'kit.seconds': '{seconds} s',
	'kit.secondsLeft': '{seconds} seconds left',
	'kit.scores': 'Points',
	'kit.point': '1 point',
	'kit.points': '{count} points',
	'kit.gained': '+{points}',
	'kit.you': '{name} (you)',
	'kit.away': '{name} · away',
	// The table's row under a game's header on a computer: a player's points at their chip's end, as
	// the language writes a number, and its marks as a screen reader says them where the game doesn't:
	// who did what the step asks, and whose turn it is.
	'kit.tablePoints': '{points}',
	'kit.tableDone': 'done',
	'kit.tableTurn': 'their turn',
	'kit.rules': 'How to play',
	'kit.rulesClose': 'Got it',
	'kit.pace': 'Pace',
	'kit.quick': 'Quick',
	'kit.normal': 'Normal',
	'kit.long': 'Long',
	'kit.minutes': '~{minutes} min',
	'kit.custom': 'Custom',
	'kit.paceIs': '{pace} · {length}',
	'kit.gameLanguage': 'Game language',
	// What a press on a public room's language chip says to its host, under the chip's lock.
	'kit.gameLanguageFixed': 'Public rooms keep their language.',
	'kit.moreSettings': 'More settings',
	'kit.less': 'Fewer',
	'kit.more': 'More',
	'kit.start': 'Start',
	// A public room's lobby while it counts down to start the game by itself: when, for everyone,
	// and Start for whoever may, which starts it sooner.
	'kit.nextIn': 'Next game starts in {seconds} s',
	'kit.startNow': 'Start now',
	// For a few seconds, as someone arrives while a public room counts down, by the name the room
	// gives them: over the lobby's countdown, and over the plaza's.
	'kit.arrived': '{name} arrived',
	'kit.waitHost': 'Waiting for {name} to start',
	// For everyone in a public room's audience, where any player there may start the game.
	'kit.waitPlayer': 'Waiting for a player to start',
	// Every game's end: the host's, asked first, going back to the lobby, by the phase's deadline or
	// at the host's press, the same game again at once, and a game that ended for too few players.
	'kit.endGame': 'End game',
	'kit.endAsk': 'End the game for everyone?',
	'kit.cancel': 'Cancel',
	'kit.lobbyIn': 'Back to the lobby in {seconds} s',
	'kit.toLobby': 'Back to the lobby',
	'kit.again': 'Play again',
	'kit.notEnough': 'Too few players left',
	// A game's action the room never answered, which may or may not have gone through.
	'kit.unanswered': 'The room didn’t answer, so it may not have gone through.',
	'kit.retry': 'Try again',
	// Why the room didn't take a game's action, for the codes every game says alike: no seat, only
	// the host, too fast, watching, no game, and what nobody may in a public room, which has no host;
	// and any other, which went wrong, with its code.
	'kit.refused.notInGame': 'You don’t have a seat in this game.',
	'kit.refused.notHost': 'Only the host can do that.',
	'kit.refused.rateLimited': 'Too fast. Wait a moment, then try again.',
	'kit.refused.watching': 'You’re watching this round.',
	'kit.refused.noGame': 'The game is over.',
	'kit.refused.publicRoom': 'Nobody can do that in a public room.',
	'kit.refused.unexpected': 'Something went wrong ({code})',
	// An option of a question, by its letter on screen, as a screen reader says it, with whether
	// it's the right answer or the player's own, and how many more picked it than its faces show.
	'kit.option': 'Option {letter}: {text}',
	'kit.rightAnswer': 'Right answer',
	'kit.yourAnswer': 'Your answer',
	'kit.andMore': '+{count}',
	// The room's audience in a game, for everyone: its vote under a reveal, by the option its seat
	// played and that option's share of every vote, and its best three on the game's end.
	'kit.audienceLine': 'Audience: {option} ({percent}%)',
	'kit.audienceTop': 'Audience top',
	// Who a game's points name when they aren't at the table: the audience's seat, and one who left.
	'scoreboard.audience': 'The audience',
	'scoreboard.gone': 'Someone who left',
	// The secret card, in streamer mode: a game-breaking secret, face down where the player puts it on
	// their own screen until a press turns it up, as screen readers hear it too, and "Move", with what
	// screen readers hear as it starts and stops moving the card.
	'kit.secret': 'Secret',
	'kit.secretSee': 'Tap to see',
	'kit.secretHide': 'Tap to hide',
	'kit.secretDown': 'Secret card, face down',
	'kit.secretUp': 'Secret card, face up',
	'kit.secretMove': 'Move the secret card',
	'kit.secretMoving': 'Moving the secret card: use the arrows, then Enter to leave it there.',
	'kit.secretPlaced': 'Secret card placed.',

	// Whose avatar it is, for screen readers and for a photo that can't show.
	'avatar.label': '{name}’s avatar',
	// The presets, by what each one's icon shows.
	'avatar.paw': 'Paw',
	'avatar.rabbit': 'Rabbit',
	'avatar.bird': 'Bird',
	'avatar.bee': 'Bee',
	'avatar.pizza': 'Pizza',
	'avatar.icecream': 'Ice cream',
	'avatar.rocket': 'Rocket',
	'avatar.gamepad': 'Gamepad',
	'avatar.music': 'Music',
	'avatar.bolt': 'Lightning bolt',
	'avatar.heart': 'Heart',
	'avatar.masks': 'Theater masks',

	// A character's colors and accessories, by name.
	'character.color.pink': 'Pink',
	'character.color.orange': 'Orange',
	'character.color.yellow': 'Yellow',
	'character.color.mint': 'Mint',
	'character.color.sky': 'Sky blue',
	'character.color.lilac': 'Lilac',
	'character.color.coral': 'Coral',
	'character.color.blue': 'Blue',
	'character.color.lime': 'Lime',
	'character.color.teal': 'Teal',
	'character.color.white': 'White',
	'character.color.dark': 'Dark',
	'character.color.gold': 'Gold',
	'character.accessory.none': 'None',
	'character.accessory.beanie': 'Beanie',
	'character.accessory.cap': 'Cap',
	'character.accessory.tophat': 'Top hat',
	'character.accessory.straw': 'Straw hat',
	'character.accessory.headphones': 'Headphones',
	'character.accessory.bow': 'Bow',
	'character.accessory.flower': 'Flower',
	'character.accessory.crown': 'Crown',
	'character.accessory.party': 'Party hat',
	'character.accessory.cat': 'Cat ears',
	'character.accessory.chullo': 'Chullo',
	'character.accessory.flowers': 'Flower crown',
	'character.accessory.vueltiao': 'Vueltiao hat',
	'character.accessory.pinata': 'Piñata hat',
	'character.accessory.detective': 'Detective cap',
	'character.accessory.wizard': 'Wizard hat',
	'character.accessory.grad': 'Graduation cap',
	'character.accessory.laurel': 'Golden laurels',
	'character.accessory.santa': 'Holiday hat',
	// What the face, the neck and the body's pattern wear, or none.
	'character.face.none': 'None',
	'character.face.glasses': 'Glasses',
	'character.face.nose': 'Clown nose',
	'character.face.hearts': 'Heart glasses',
	'character.face.mustache': 'Mustache',
	'character.face.mask': 'Masquerade mask',
	'character.neck.none': 'None',
	'character.neck.scarf': 'Scarf',
	'character.neck.bandana': 'Bandana',
	'character.neck.poncho': 'Poncho',
	'character.neck.medal': 'Gold medal',
	'character.pattern.none': 'None',
	'character.pattern.belly': 'Belly',
	'character.pattern.stripes': 'Stripes',
	'character.pattern.dots': 'Polka dots',

	// The achievements, on a player's profile and card: how many are unlocked, of how many; their
	// groups, each game's under its name, then any this version doesn't know; each one's name, and
	// whether it's unlocked, for screen readers; and how far along it is.
	'achievements.title': 'Achievements · {done} of {total}',
	// The row that opens them in the profile's or the card's place, with how many are unlocked, and
	// Back from them on the card.
	'achievements.label': 'Achievements',
	'achievements.count': '{done} of {total}',
	'achievements.backToCard': 'Back to their profile',
	'achievements.group.pack': 'The whole pack',
	'achievements.group.daily': 'Daily Trivia',
	'achievements.group.more': 'More achievements',
	'achievements.unlocked': '{name}, unlocked',
	'achievements.locked': '{name}, locked',
	'achievements.progress': '{progress}/{goal}',
	// One this version doesn't know, a newer one, which has no hint.
	'achievements.unknown': 'A new achievement',
	// Each one's name, and what it takes, with its numbers as the server counts them.
	'achievements.first_game.name': 'First game',
	'achievements.first_game.hint': 'Play your first game',
	'achievements.faithful.name': 'Faithful',
	'achievements.faithful.hint': 'Play 50 games',
	'achievements.tried_all.name': 'Tried it all',
	'achievements.tried_all.hint': 'Play 7 different games',
	'achievements.detective.name': 'Detective',
	'achievements.detective.hint': 'Vote for the impostor and catch them, 5 times',
	'achievements.chameleon.name': 'Chameleon',
	'achievements.chameleon.hint': 'Get away as the impostor, 3 times',
	'achievements.telepath.name': 'Telepath',
	'achievements.telepath.hint': 'Guess the exact number in Rate Them, 10 times',
	'achievements.perfect.name': 'Perfect',
	'achievements.perfect.hint': 'A Trivia without a mistake, 5 questions or more',
	'achievements.know_it_all.name': 'Know-it-all',
	'achievements.know_it_all.hint': '100 right answers in Trivia',
	'achievements.basta.name': 'Stop!',
	'achievements.basta.hint': 'Call Stop! 10 times in Tutti Frutti',
	'achievements.original.name': 'Original',
	'achievements.original.hint': '50 unique answers in Tutti Frutti',
	'achievements.natural.name': '21 on the deal',
	'achievements.natural.hint': '5 twenty-ones with two cards',
	'achievements.house_loses.name': 'King of 21',
	'achievements.house_loses.hint': 'Win 10 games of 21',
	'achievements.word_wizard.name': 'Word Wizard',
	'achievements.word_wizard.hint': 'Guess 10 whole words in Hidden Word',
	'achievements.crystal_clear.name': 'Crystal Clear',
	'achievements.crystal_clear.hint': '10 buts the table read right in Rate Them',
	'achievements.zapping_king.name': 'Shuffle Champ',
	'achievements.zapping_king.hint': 'Win 5 Shuffles',
	'achievements.marathon.name': 'Marathoner',
	'achievements.marathon.hint': 'Play 25 Shuffles',
	'achievements.all_rounder.name': 'All-Rounder',
	'achievements.all_rounder.hint': 'Win at least once in 5 different games',
	'achievements.couch_legend.name': 'Couch Legend',
	'achievements.couch_legend.hint': 'Play 200 games',
	'achievements.kamikaze.name': 'Kamikaze',
	'achievements.kamikaze.hint': 'Bust 25 times in 21',
	'achievements.voided.name': 'Red Card',
	'achievements.voided.hint': '20 answers voided by the table in Tutti Frutti',
	'achievements.hive_mind.name': 'Hive Mind',
	'achievements.hive_mind.hint': 'Pick with the majority 100 times in Tough Call',
	'achievements.odd_one_out.name': 'Odd One Out',
	'achievements.odd_one_out.hint': 'End up alone against the table 25 times in Tough Call',
	'achievements.full_week.name': 'Full Week',
	'achievements.full_week.hint': 'Play the Daily Trivia 7 days in a row',
	'achievements.steady.name': 'Steady',
	'achievements.steady.hint': 'Play 30 Daily Trivias',

	// The card after a game, as the production client words it: the XP the game gave, the level it
	// took the player to, the part the Daily Trivia doubled, a new rank, becoming a founder, a guest's
	// way to keep it, each achievement it unlocked, who else went up a level, one or several joined
	// with "and", and the button that closes it.
	'afterGame.xp': '+{xp} XP',
	// The coins the game gave, by a coin: the number for the eyes, the words for screen readers.
	'afterGame.coins': '+{count}',
	'afterGame.levelUp': 'You reached level {level}!',
	'afterGame.daily': '×2 for the Daily Trivia: +{xp} XP',
	'afterGame.newRank': 'New rank: {rank}! Your photo gets a new frame.',
	'afterGame.founder': 'You’re a Founder now!',
	'afterGame.guest':
		'As a guest, this stays on this device only. Keep it by signing in from your profile.',
	'afterGame.achievement': 'Achievement: {name}',
	'afterGame.otherLevelUp': '{name} reached level {level}',
	'afterGame.othersLevelUp': '{names} leveled up',
	'afterGame.and': 'and',
	'afterGame.close': 'Close',

	// The Daily Trivia, as the production client words it: its card in the panel and its screen's
	// title, its start, each question with its category, the result's grid, hits and points, the
	// streak, a day with none, and its frame while its screen comes. What a play gave says it as the
	// card after a game does.
	'daily.title': 'Daily Trivia',
	'daily.number': 'Daily Trivia #{day}',
	'daily.cardBody': '{count} questions, the same for everyone. How many can you get?',
	'daily.intro': '{count} questions, the same for everyone, once a day.',
	// The start's heading, the card's own question.
	'daily.howMany': 'How many can you get?',
	'daily.streak': '🔥 Streak: {count} days',
	'daily.streakOne': '🔥 Streak: 1 day',
	'daily.play': 'Play',
	// The card's way to the start, beside the plaza's own Play, so that the two never share a name.
	'daily.cardStart': 'Answer',
	// The chip over the plaza, which shows only the title, once today's play is finished, as
	// screen readers hear it: the title first, so that a voice saying it presses it.
	'daily.chipPlayed': 'Daily Trivia: played today',
	'daily.question': 'Question {index} of {total}',
	'daily.getReady': 'Get ready…',
	'daily.sent': 'Answer sent',
	'daily.score': '{hits}/{total} · {score} pts',
	// Each square of the result's grid, as screen readers hear it.
	'daily.right': 'Question {index}: right',
	'daily.wrong': 'Question {index}: wrong',
	'daily.off': 'No Daily Trivia today.',
	'daily.loading': 'Loading the Daily Trivia…',
	'daily.close': 'Close',
	// Today's play once started, on the card and the screen: finished, with the button that opens its
	// result, or left halfway, with the one that goes on, and each question still to play in the
	// grid, as screen readers hear it.
	'daily.seeResult': 'See my result',
	'daily.unfinished': 'Not finished · {hits} of {total}',
	'daily.resume': 'Continue',
	'daily.resumeHint': 'The question you left counts as wrong.',
	'daily.toPlay': 'Question {index}: still to play',
	// The rest of the result: when the next day's comes, the player's stats, with how many plays had
	// each number of right answers, and each question with its answer.
	'daily.nextIn': '#{day} comes in {time}',
	'daily.hoursMinutes': '{hours} h {minutes} min',
	'daily.minutes': '{minutes} min',
	'daily.stats': 'Your stats',
	'daily.statsPlayed': 'Played',
	'daily.statsPerfect': '{total} of {total}',
	'daily.statsStreak': 'Streak',
	'daily.statsBest': 'Best streak',
	'daily.percent': '{percent}%',
	'daily.rightOf': '{hits} of {total}',
	'daily.review': 'The questions',
	'daily.answer': 'Answer: {answer}',
	'daily.yours': 'Your answer: {answer}',
	'daily.noAnswer': 'No answer',
	// Sharing a finished play's result: its button that copies it, beside the platform's share, and
	// the line under them that says whether it copied.
	'daily.copy': 'Copy',
	'daily.copied': 'Copied: paste it anywhere',
	'daily.copyFailed': 'Couldn’t copy it',
	// Inside an Activity in a server's channel, under a finished play's result: the offer to have the
	// Daily Trivia arrive in that channel every day; its button, which opens Discord's page that adds
	// the app to the server; and its close, which hides it for good on the device.
	'daily.channelAsk': 'Want the Daily Trivia to arrive here every day?',
	'daily.channelAdd': 'Add it to this channel',
	'daily.channelClose': 'Don’t show this again',
	// The server says today's play is finished, though what the screen last heard of it doesn't.
	'daily.alreadyPlayed': 'You already played today’s Daily Trivia.',
	// Leaving mid-question asks first.
	'daily.leaveTitle': 'Leave the Daily Trivia?',
	'daily.leaveAsk': 'You can continue later; that question counts as wrong.',
	'daily.stay': 'Stay',
	'daily.leave': 'Leave',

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
	'shareImage.alt': '{game}: the image to share',
	'shareImage.drawing': 'Getting the image ready…',
	'shareImage.downloaded': 'Image downloaded.',
	'shareImage.failed': 'Couldn’t share it: take a screenshot.',
	'shareImage.screenshot': 'Take a screenshot to share it.',
	'shareImage.line': 'Play free at partydita.com',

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
