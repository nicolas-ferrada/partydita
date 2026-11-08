// The English texts. Their keys are every key the app has, and a {name} in a text is a parameter.
export const en = {
	'app.name': 'Partydita',

	'home.runningIn': 'Running in {platform}',
	'home.runningInOn': 'Running in {platform} ({device})',

	'platform.web': 'the browser',
	'platform.discord': 'Discord',
	'device.desktop': 'desktop',
	'device.mobile': 'mobile',

	'status.loading': 'Connecting to {platform}…',
	'status.ready': 'Connected to {platform}',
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
	// change, the terms, and the button that accepts them and creates a guest with that nickname.
	'entry.title': 'Who’s playing?',
	'entry.nickname': 'Your nickname',
	'entry.nicknameLimit': 'Up to {max} characters.',
	'entry.accept': 'Accept and play',
	'entry.entering': 'Getting in…',
	// Why the server refused the nickname, under the field.
	'entry.badNickname': 'Write a nickname to play.',
	'entry.blockedWord': 'That nickname isn’t allowed. Try another one.',
	// The terms this version asks players to accept are no longer the current ones.
	'entry.outdated': 'This version of Partydita is out of date. Open it again to get the new one.',
	// Under the guest's button, the other way in: signing in with a provider, such as Discord, whose
	// button says so while the page goes there.
	'entry.or': 'or',
	'entry.continueWith': 'Continue with {provider}',
	'entry.opening': 'Opening {provider}…',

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
	// Once the session is forgotten, and the button that signs in again.
	'signIn.signedOut': 'Your session ended.',
	'signIn.again': 'Sign in',

	// What accepting the terms means, wherever a player accepts them, and the links to read them.
	'consent.stores':
		'Partydita stores your nickname, your avatar, the accounts you link and the results of your games.',
	'consent.terms': 'Terms of use',
	'consent.privacy': 'Privacy policy',
	// For screen readers, after a link's name.
	'consent.newTab': '(opens in a new tab)',
	'consent.accepting':
		'By accepting, you confirm you’re 14 or older and you accept the Terms of use and the Privacy policy.',

	// "Before you play", where a sign-in or a session waits for the player to accept the terms.
	'beforeYouPlay.title': 'Before you play',
	'beforeYouPlay.accept': 'Accept',
	'beforeYouPlay.accepting': 'Accepting…',
	'beforeYouPlay.notNow': 'Not now',
	// The terms this version asks players to accept are no longer the current ones.
	'beforeYouPlay.outdated':
		'This version of Partydita is out of date. Open it again to get the new one.',

	// The account screen, which the player in the screen's bar opens: who they are, their nickname,
	// their avatar and the accounts they sign in with. The bar's button names whose account it is.
	'account.open': 'Your account ({name})',
	'account.title': 'Your account',
	'account.close': 'Close',
	'account.loading': 'Loading your account…',
	'account.level': 'Level {level}',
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
	// The avatars a player picks from, besides the presets: the one that follows the accounts they
	// link, their initial, their 3D character's portrait, and each linked account's photo.
	'account.avatar': 'Avatar',
	'account.avatarDefault': 'Automatic',
	'account.avatarInitial': 'Initial',
	'account.avatarCharacter': 'My character',
	'account.avatarPhoto': '{provider} photo',
	// The 3D character the plaza draws the player as: its body's color, its accessory, or none, and
	// the accessory's color, with a preview of it.
	'account.character': 'Your character',
	'account.characterBody': 'Body color',
	'account.characterAccessory': 'Accessory',
	'account.characterAccent': 'Accessory color',
	'account.characterPreview': 'Your character, as the plaza shows it',
	// The accounts a player signs in with: linking one, and unlinking one, which asks first.
	'account.accounts': 'Linked accounts',
	'account.linked': 'Linked',
	'account.link': 'Link {provider}',
	'account.unlink': 'Unlink {provider}',
	'account.unlinking': 'Unlinking…',
	'account.cancel': 'Cancel',
	'account.unlinkConfirm':
		'Unlink {provider}? Signing in with it will no longer open this account, and its photo goes with it.',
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
	'account.logOutEverywhereConfirm':
		'Log out on all your devices? This one logs out now, and the others as soon as their session runs out.',
	'account.loggingOut': 'Logging out…',
	'account.delete': 'Delete my account',
	'account.deleteConfirm':
		'Delete your account? Your profile, its game history and totals, and its links to other accounts are deleted. This can’t be undone.',
	'account.deleteForGood': 'Delete for good',
	'account.deleting': 'Deleting…',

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
	'plaza.pickTable': 'Pick a table to play',
	// Why the 3D plaza doesn't show, where the player can bring it back.
	'plaza.off': 'The 3D plaza is turned off.',
	'plaza.tooSlow': 'The 3D plaza was too slow on this device, so it’s hidden.',
	'plaza.show': 'Show the 3D plaza',
	// The 2D plaza's list of who's in the room: each one, the player marked, and where they are, at
	// a table or about the plaza, or away.
	'plaza.inRoom': 'In the room',
	'plaza.you': '{name} (you)',
	'plaza.atTable': 'At the {table} table',
	'plaza.about': 'In the plaza',
	'plaza.away': 'Away',
	// While a game runs: which one, and who only watches it.
	'plaza.gameOn': 'Now playing: {game}',
	'plaza.watching': 'Watching',

	// The panel over the plaza for a player in no room: creating one, joining one by its code, or
	// the room of the activity the app runs in, each with what its button says while it's on its
	// way, and why it failed.
	'room.title': 'Play with friends',
	'room.create': 'Create a room',
	'room.creating': 'Creating the room…',
	'room.or': 'or',
	'room.code': 'Room code',
	'room.join': 'Join',
	'room.joining': 'Joining…',
	'room.activity': 'Join this activity’s room',
	'room.activityJoining': 'Joining this activity’s room…',
	// Typed in the field, something that can't be a room's code: its number of letters.
	'room.badCode': 'A room’s code has {length} letters.',
	'room.notFound': 'There’s no room with that code. Check it and try again.',
	'room.tooManyAttempts': 'Too many wrong codes. Wait a few minutes, then try again.',
	'room.tooManyRooms': 'You’ve created too many rooms lately. Wait a while, then try again.',
	'room.serversFull': 'The servers are full right now. Try again in a little while.',
	'room.activityUnreachable': 'Couldn’t get into this activity’s room.',
	// In a room: its code, the player getting in, and leaving, which asks first.
	'room.label': 'Room',
	'room.connecting': 'Getting in…',
	'room.leave': 'Leave',
	'room.leaveConfirm': 'Leave this room?',
	'room.stay': 'Stay',
	// Why the player is back in their own plaza: the host took them out of the room, the room is
	// gone, or it, or its audience, has no place for them.
	'room.removed': 'The host removed you from the room. You can come back with its code.',
	'room.blocked': 'The host blocked you from that room. You can’t come back while it lasts.',
	'room.gone': 'That room no longer exists.',
	'room.fullNow': 'That room is full now. Try again later.',
	'room.audienceFull': 'That room’s audience is full. Try again later.',
	// The quiet note under the bar while the room's connection opens again by itself.
	'room.reconnecting': 'Reconnecting to the room…',
	// Why the player is out of the room they're in, which won't open again by itself, and the press
	// that opens it again: another tab or device took over, or anything else that can work again.
	'room.replaced': 'You’re playing in this room on another tab or device.',
	'room.playHere': 'Play here',
	'room.noPlace': 'The room has no place for you right now.',
	'room.lost': 'The connection to the room was lost.',
	// Inviting friends: the platform's own way, which says when it copied the room's link, or, when
	// it can't, the room's code for the player to tell them.
	'room.invite': 'Invite',
	'room.inviteCopied': 'Link copied. Paste it to your friends.',
	'room.inviteFailed': 'Couldn’t open the invite. Tell your friends the code: {code}',
	// Who's in the room, which the player folds away and brings back, and who hosts it, for screen
	// readers as it changes.
	'room.members': 'In the room',
	'room.showMembers': 'Show who’s in the room',
	'room.hideMembers': 'Hide who’s in the room',
	'room.hostIs': '{name} is the host.',
	'room.youHost': 'You’re the host.',
	// The player's own nickname or avatar, saved on the account screen, that the room didn't take.
	'room.profileNotShown': 'Your new nickname, avatar or character didn’t reach the room.',
	'room.nameBlocked': 'This room can’t show that nickname.',
	// While a game runs: which one, and, to a player who only watches it, that the game lets them in.
	'room.gameOn': 'Now playing: {game}',
	'room.youWatch': 'You’re watching. You’ll join when the game lets you in.',
	// Back in the lobby, the last game: which one, and who had the most points, as the server counted
	// them, or that the host ended it, which keeps no points, or that nobody scored.
	'room.lastGame': 'Last game: {game}',
	'room.lastTop': 'Most points ({points}): {names}',
	'room.lastYou': '{name} (you)',
	'room.lastEnded': 'The host ended it, so no points were kept.',
	'room.lastNone': 'Nobody scored.',
	// To a newcomer the room put in its audience instead.
	'room.full': 'This room is full, so you can’t join it right now.',

	// A member in the room's panel, and their menu: reporting them, and for the host, handing them
	// the host's role, removing them or blocking them, each asked first, and why the room refused.
	'member.you': 'You',
	'member.host': 'Host',
	'member.away': 'Away',
	'member.watching': 'Watching',
	'member.close': 'Close',
	'member.cancel': 'Cancel',
	'member.makeHost': 'Make host',
	'member.makeHostConfirm': 'Make {name} the host? You’ll no longer be the host.',
	'member.remove': 'Remove',
	'member.removeConfirm': 'Remove {name} from the room? They can come back with its code.',
	'member.block': 'Block',
	'member.blockConfirm': 'Block {name}? They can’t come back while this room lasts.',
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
	'member.noAnswer': 'The room didn’t answer, so it may not have gone through.',
	// A bot in the room, and the host's way to take one out.
	'member.bot': 'Bot',
	'member.removeBot': 'Remove {name}',

	// The graphics setting, and its choices.
	'graphics.title': 'Graphics',
	'graphics.auto': 'Automatic',
	'graphics.high': 'High',
	'graphics.medium': 'Medium',
	'graphics.low': 'Low',
	'graphics.off': 'Off: the 2D plaza',
	'graphics.close': 'Close',

	// The volume of the games' sounds, and its levels: off is the mute.
	'sound.title': 'Sound',
	'sound.off': 'Off',
	'sound.veryLow': 'Very low',
	'sound.low': 'Low',
	'sound.medium': 'Medium',
	'sound.high': 'High',
	'sound.close': 'Close',

	// The plaza's tables, each named after its game.
	'table.impostor': 'Impostor',
	'table.tutti': 'Tutti Frutti',
	'table.trivia': 'Trivia',
	'table.twentyOne': 'Twenty-one',
	'table.sit': 'Sit at the {table} table',
	'table.placeholder': 'The game will appear here.',
	// A table whose game isn't here yet, and one the player sits at with no room to play in.
	'table.soon': 'This game is coming soon.',
	'table.noRoom': 'To play, get into a room first: create one or join one from the plaza.',

	// A game's table before it starts: the host picks how long it plays, its options, the language
	// of its words and the bots, and starts it, and everyone else waits for the host. Then why the
	// room refused a choice.
	'lobby.waitHost': 'Waiting for {name} to start the game.',
	'lobby.waitPick': 'Waiting for {name} to pick this game.',
	'lobby.pickFirst': 'Pick how long to play, then start.',
	'lobby.length': 'How long',
	'lobby.quick': 'Quick',
	'lobby.normal': 'Normal',
	'lobby.long': 'Long',
	'lobby.presetRounds': '{rounds} rounds',
	'lobby.roundsAuto': 'Rounds to fit the group',
	'lobby.options': 'Options',
	'lobby.language': 'Words in',
	'lobby.players': 'Players',
	'lobby.addBot': 'Add a bot',
	'lobby.botsWatch': 'Bots don’t play this game: they watch.',
	'lobby.start': 'Start',
	'lobby.starting': 'Starting…',
	'lobby.notHost': 'Only the host can do that.',
	'lobby.inGame': 'A game is already on.',
	'lobby.unknownGame': 'This game can’t be played right now.',
	'lobby.badOptions': 'Those options can’t be used. Try other ones.',
	'lobby.badLocale': 'That language can’t be used.',
	'lobby.noGame': 'Pick how long to play first.',
	'lobby.notEnough': 'Not enough players to start. Add a bot or invite friends.',
	'lobby.tooMany': 'Too many players for this game.',
	'lobby.roomFull': 'The room is full: there’s no place for another bot.',
	'lobby.tooManyBots': 'The room already has all the bots it can.',
	'lobby.botGone': 'That bot is no longer in the room.',
	'lobby.noAnswer': 'The room didn’t answer, so it may not have gone through.',

	// The Impostor's options in its lobby, and the names of its categories and regional words, in
	// the player's language whatever language the room's words are in.
	'impostor.category': 'Category',
	'impostor.packGeneral': 'Everyday',
	'impostor.packGamer': 'Gamer and geek',
	'impostor.packDecks': 'One game each',
	'impostor.gamer': 'Gamer categories in the mix',
	'impostor.region': 'Regional words',
	'impostor.discussion': 'Discussion',
	'impostor.noDiscussion': 'None',
	'impostor.vote': 'Time to vote',
	'impostor.rounds': 'Rounds',
	'impostor.laps': 'Clue laps per round',
	'impostor.turn': 'Time per clue',
	'impostor.timeScale': 'More time on every timer',
	'impostor.hideWord': 'Word card',
	'impostor.hideAuto': 'Automatic',
	'impostor.hideOn': 'Hidden until tapped',
	'impostor.hideOff': 'Always shown',
	'impostor.auto': 'Auto',
	'impostor.yes': 'Yes',
	'impostor.no': 'No',
	'impostor.seconds': '{seconds} s',
	'impostor.scale': '{scale}×',
	'impostor.category.mix': 'Mix: a different one each round',
	'impostor.category.animals': 'Animals',
	'impostor.category.fruits_vegetables': 'Fruits and vegetables',
	'impostor.category.food': 'Food',
	'impostor.category.desserts': 'Desserts and sweets',
	'impostor.category.drinks': 'Drinks',
	'impostor.category.home_objects': 'Around the house',
	'impostor.category.kitchen': 'In the kitchen',
	'impostor.category.clothing': 'Clothes and accessories',
	'impostor.category.jobs': 'Jobs',
	'impostor.category.sports': 'Sports',
	'impostor.category.city_places': 'Places in town',
	'impostor.category.nature': 'Nature and landscapes',
	'impostor.category.transport': 'Transportation',
	'impostor.category.instruments': 'Musical instruments',
	'impostor.category.school_office': 'School and office',
	'impostor.category.toys_games': 'Toys and games',
	'impostor.category.fantasy': 'Fantasy and fairy tales',
	'impostor.category.technology': 'Tech and gadgets',
	'impostor.category.space': 'Space and sky',
	'impostor.category.celebrations': 'Parties and holidays',
	'impostor.category.sea_beach': 'Sea and beach',
	'impostor.category.body': 'Body parts',
	'impostor.category.tools': 'Tools',
	'impostor.category.dinosaurs': 'Dinosaurs and prehistory',
	'impostor.category.health': 'Health and first aid',
	'impostor.category.travel': 'Travel and airports',
	'impostor.category.halloween': 'Halloween and horror',
	'impostor.category.cars': 'Cars',
	'impostor.category.places': 'Where are we?',
	'impostor.category.music': 'Music and concerts',
	'impostor.category.camping': 'Camping',
	'impostor.category.farm': 'Farm and countryside',
	'impostor.category.circus': 'Circus and fair',
	'impostor.category.video_games': 'Video games',
	'impostor.category.retro_games': 'Retro games',
	'impostor.category.mobile_games': 'Mobile games',
	'impostor.category.nintendo': 'Nintendo characters',
	'impostor.category.game_characters': 'Video game characters',
	'impostor.category.pokemon': 'Pokémon',
	'impostor.category.minecraft': 'Minecraft',
	'impostor.category.game_stuff': 'Video game stuff',
	'impostor.category.gamer_slang': 'Gamer slang',
	'impostor.category.gaming_gear': 'Consoles and gaming gear',
	'impostor.category.internet': 'Internet and memes',
	'impostor.category.apps': 'Apps and social media',
	'impostor.category.anime': 'Anime and manga',
	'impostor.category.anime_characters': 'Anime characters',
	'impostor.category.superheroes': 'Superheroes and villains',
	'impostor.category.roblox': 'Roblox',
	'impostor.category.fortnite': 'Fortnite',
	'impostor.category.league_of_legends': 'League of Legends',
	'impostor.category.among_us': 'Among Us',
	'impostor.category.zelda': 'Zelda',
	'impostor.category.free_fire': 'Free Fire',
	'impostor.category.clash_royale': 'Clash Royale',
	'impostor.category.valorant': 'Valorant',
	'impostor.category.gta': 'GTA',
	'impostor.category.genshin': 'Genshin Impact',
	// One a newer server offers, which this app has no name for yet.
	'impostor.category.other': 'Another category',
	// No regional word forms, by the room's language: the widest Latin American Spanish, or US
	// English. Then each region by its country.
	'impostor.region.neutralEs': 'Neutral (Latin America)',
	'impostor.region.neutralEn': 'Neutral (US)',
	'impostor.region.ar': 'Argentina',
	'impostor.region.cl': 'Chile',
	'impostor.region.co': 'Colombia',
	'impostor.region.mx': 'Mexico',
	'impostor.region.pe': 'Peru',
	'impostor.region.es': 'Spain',
	'impostor.region.uk': 'United Kingdom',
	'impostor.region.other': 'Another region',
	'table.back': 'Back to the plaza',
	'table.hidePlaza': 'Hide plaza',
	'table.showPlaza': 'Show plaza',

	// The games, by name, and one this app doesn't know yet, as a sentence names it.
	'game.shuffle': 'Zapping',
	'game.impostor': 'Impostor',
	'game.tuttiFrutti': 'Tutti Frutti',
	'game.rate': 'Rate Them',
	'game.dilemma': 'Tough Call',
	'game.hiddenWord': 'Hidden Word',
	'game.quiz': 'Trivia',
	'game.twentyOne': '21',
	'game.awards': 'Tonight’s Awards',
	'game.unknown': 'a game',

	// A game's screen at its table while its game loads, and when it couldn't, and the card that says
	// a game running in the room isn't in this version of the app.
	'game.loading': 'Loading the game…',
	'game.loadFailed': 'Couldn’t load the game. Check your connection.',
	'game.missing': 'This game isn’t in this version yet',
	'game.missingBody': 'The room goes on, and you can play the next game.',
	// The end-of-round moment over a game's screen: what a tap on it, A, Enter, B or Escape do.
	'moment.skip': 'Skip',

	// The scoreboard every game shows, from game-kit: everyone's totals in order, the round's points
	// beside them, who's who, and the button that opens it during a game. A place and the points are
	// said in words to screen readers, beside the numbers on screen.
	'scoreboard.title': 'Scores',
	'scoreboard.show': 'Scores',
	'scoreboard.hide': 'Hide scores',
	'scoreboard.place': 'Place {place}',
	'scoreboard.tied': 'Tied for place {place}',
	'scoreboard.total': 'Total: {points}',
	'scoreboard.plus': '+{points}',
	'scoreboard.round': 'This round: +{points}',
	'scoreboard.you': 'You',
	'scoreboard.winner': 'Wins',
	'scoreboard.away': 'Away',
	'scoreboard.audience': 'The audience',
	'scoreboard.gone': 'Someone who left',

	// The test build's readout of how the plaza draws.
	'readout.fps': '{fps} fps',
	'readout.frames': '{frames} frames drawn',
	'readout.refresh': '{hz} Hz screen',
	// The quality tier, by its name in the graphics setting, and the pixel ratio.
	'readout.quality': '{tier}, {ratio}×',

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
	'character.accessory.none': 'None',
	'character.accessory.beanie': 'Beanie',
	'character.accessory.cap': 'Cap',
	'character.accessory.tophat': 'Top hat',
	'character.accessory.straw': 'Straw hat',
	'character.accessory.headphones': 'Headphones',
	'character.accessory.scarf': 'Scarf',
	'character.accessory.bow': 'Bow',
	'character.accessory.flower': 'Flower',
	'character.accessory.glasses': 'Glasses',
	'character.accessory.crown': 'Crown',

	'language.label': 'Language',
	// Each language names itself, so a player finds theirs whatever the current one is.
	'language.name': 'English',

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

	// The commit the build was made from, so that a tester can name what they ran.
	'build.label': 'Build {commit}',
} as const satisfies Record<string, string>;
