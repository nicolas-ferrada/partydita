// The English texts that the entry's code never names, which only the chunks fetched after the first
// screen show: they come after it, as the first of those chunks is fetched (load.ts). A {name} in a
// text is a parameter.
export const enLater = {
	// The account screen: the player's nickname, saving it, and what saving it says.
	'account.nickname': 'Nickname',
	'account.nicknameLimit': 'Up to {max} characters.',
	'account.save': 'Save',
	'account.saving': 'Saving…',
	'account.saved': 'Saved.',
	// The avatars a player picks from, besides the presets: the one that follows the accounts they
	// link, their initial, their 3D character's portrait, and each linked account's photo.
	'account.avatar': 'Avatar',
	'account.avatarDefault': 'Automatic',
	'account.avatarInitial': 'Initial',
	'account.avatarCharacter': 'My character',
	'account.avatarPhoto': '{provider} photo',
	// The Shop's first tab, the character's colors.
	'shop.colors': 'Colors',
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
	// The accounts a player signs in with: linking one, and unlinking one, which asks first.
	'account.accounts': 'Linked accounts',
	'account.linked': 'Linked',
	'account.unlink': 'Unlink {provider}',
	'account.unlinking': 'Unlinking…',
	'account.cancel': 'Cancel',
	// Each confirmation's question, its title, and what it means, its words.
	'account.unlinkTitle': 'Unlink {provider}?',
	'account.unlinkConfirm':
		'Signing in with it will no longer open this account, and its photo goes with it.',
	'account.unlinkDiscord': 'Opening Partydita inside Discord will then create a new account.',
	'account.unlinked': '{provider} is no longer linked.',
	// A guest has no linked account: signing in with one keeps everything they have.
	'account.guest': 'You’re playing with a guest account.',
	'account.guestSignIn': 'Sign in to keep your profile and everything in it.',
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

	// A player's progress, as the production client says it: the XP into the level of the XP it
	// needs and what's left to the next, the founder's badge and what it means, and how many games.
	// A key that ends in "One" is its text for 1.
	'profile.xp': '{into}/{needed} XP',
	'profile.xpToNext': '{left} XP to level {level}',
	'profile.xpToNextOne': '1 XP to level {level}',
	'profile.founder': 'Founder',
	'profile.founderMeans': 'Reached level {level} during the beta',
	'profile.games': '{count} games',
	'profile.gamesOne': '1 game',
	// How many games a player won, their favorite, and a game's own line, how many times they played
	// it and their best; and a game this app doesn't have.
	'profile.won': '{count} won',
	'profile.wonOne': '1 won',
	'profile.favorite': 'Favorite: {game}',
	'profile.played': '{count} played',
	'profile.playedOne': '1 played',
	'profile.best': 'best {points}',
	// A game's best where its score says how far the player got, as ¡Cambio!'s: the microgame they
	// reached.
	'profile.bestReached': 'best: microgame {count}',
	'profile.anotherGame': 'Another game',
	// "Your profile": the way to the account screen; how far the player is from being a founder, and
	// the beta's notice, while the server still makes founders; what playing as a guest means; with
	// no game played, what it will show; its other sections; when a recent game ended, today,
	// yesterday or on its date; and the player's place in it, or none where they scored nothing.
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
	// The player getting into a room.
	'room.connecting': 'Getting in…',
	// In a room, the field for another room's code, which says so where it's the room's own, and the
	// question before going, where someone else is in the room the player would leave.
	'room.joinWithCode': 'Join with a code',
	'room.moveConfirm': 'Go to the other room?',
	'room.moveMeans': 'You’ll leave this one.',
	'room.go': 'Go',
	// In a public room's panel: the ways to other rooms, a public room in each other language with how
	// many play in public rooms in it now, said in full to screen readers, and the player's own room.
	'room.otherRooms': 'Other rooms',
	'room.mine': 'Create a private room',
	// In a private room's panel, over the same ways to a public room in each language, with how many
	// play in each; and inside an Activity, the question before one goes, which names the nickname
	// the player would play under, as the public offer's card does.
	'room.publicRooms': 'Public rooms',
	'room.publicConfirm': 'Go to a public room?',
	// On the podium of a game in a public room, at most once a day: whether the player plays with
	// their family; the button that takes them to their own room and invites to it, and the card's
	// close.
	'family.title': 'Play with your family?',
	'family.invite': 'Invite your family',
	'family.close': 'Not now',
	// Beside "Invite" on a computer, where the platform invites by the room's link: copying the link
	// alone, which says when it copied it, or, when it can't, the room's code to tell.
	'room.copyLink': 'Copy link',
	// The room's link as a QR code, which a phone's camera opens: the button beside "Invite", as
	// screen readers name it, and its dialog.
	'room.qr': 'QR code',
	// Who's in the room, which the player folds away and brings back.
	'room.members': 'In the room',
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

	// The room panel's cards to the community's Discord server, one while the room waits for
	// players and one after the night's awards, and their close; and the link that adds Partydita
	// to the player's own Discord server.
	'community.waitingTitle': 'Partydita’s community',
	'community.waitingBody':
		'Our Discord has people to play with, news, and a game night every month.',
	'community.nightTitle': 'Had fun?',
	'community.nightBody':
		'Once a month we all play together on our Discord, with a prize for the winner.',
	'community.close': 'Close',
	'community.addToServer': 'Add Partydita to your server',

	// What screen readers hear in place of the live chip, on the streamer's row.
	'live.memberLabel': '{name} is live',

	// The door of a room where someone streams, to a newcomer: who streams, one or several, joined as
	// a podium joins them; what may show on their stream; coming in or going back; and, once the time
	// to answer ran out, why the player is out.
	'door.streamingOne': '{names} is streaming',
	'door.streamingMany': '{names} are streaming',
	'door.and': 'and',
	'door.body': 'Your nickname, your avatar and what you write may show on their stream.',
	'door.join': 'Join',
	'door.back': 'Go back',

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

	// A member's card, for the host: handing them the host's role, removing them or blocking them,
	// each asked first, with the question over what it means.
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
	'member.publicRoom': 'Public rooms have no host. If someone is bothering you, report them.',
	'member.noAnswer': 'The room didn’t answer, so it may not have gone through.',
	// The host's way to take a bot out of the room.
	'member.removeBot': 'Remove {name}',
	// The host's list of the room's audience: the door option and what it means, who asked to play,
	// the audience's top, inviting one of them while a seat is free, the invitation made, and why the
	// room refused.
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
	'roomAudience.publicRoom': 'In public rooms, the audience takes the free seats by itself.',

	// The plaza's table, before a game shows there.
	'table.placeholder': 'The game will appear here.',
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
	'lobby.botsPractice': 'No XP',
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

	// A game that can't be played here.
	'game.locked': 'This game is locked for now.',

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
	'kit.moreSettings': 'More settings',
	'kit.less': 'Fewer',
	'kit.more': 'More',
	'kit.start': 'Start',
	// Start, in a public room's lobby while it counts down, for whoever may: it starts it sooner.
	'kit.startNow': 'Start now',
	// Whom everyone else waits for, to start the game.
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
	'kit.refused.publicRoom':
		'In public rooms the game moves on by itself, each turn on its own clock.',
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
	'kit.secretHide': 'Tap to hide',
	'kit.secretUp': 'Secret card, face up',
	'kit.secretMove': 'Move the secret card',
	'kit.secretMoving': 'Moving the secret card: use the arrows, then Enter to leave it there.',
	'kit.secretPlaced': 'Secret card placed.',
	// The square a game's player draws on, for screen readers, with how to draw on it without a
	// pointer; and its tools: the inks by their colors, the pen's thicknesses, the eraser, the bucket
	// that fills an area in an ink, and undo.
	'kit.drawPad':
		'Drawing. Draw with a finger or the mouse, or move the pen with the arrows and hold Space to draw.',
	'kit.drawInks': 'Colors',
	'kit.drawThicknesses': 'Thickness',
	'kit.drawThin': 'Thin',
	'kit.drawMedium': 'Medium',
	'kit.drawThick': 'Thick',
	'kit.drawEraser': 'Eraser',
	'kit.drawFill': 'Fill',
	'kit.drawUndo': 'Undo',
	'kit.inkBlack': 'Black',
	'kit.inkRed': 'Red',
	'kit.inkOrange': 'Orange',
	'kit.inkYellow': 'Yellow',
	'kit.inkGreen': 'Green',
	'kit.inkBlue': 'Blue',
	'kit.inkPurple': 'Purple',
	'kit.inkPink': 'Pink',
	'kit.inkBrown': 'Brown',
	'kit.inkGray': 'Gray',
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

	// The Daily Trivia's card in the panel, and its start.
	'daily.cardBody': '{count} questions, the same for everyone. How many can you get?',
	'daily.intro': '{count} questions, the same for everyone, once a day.',
	// The start's heading, the card's own question.
	'daily.howMany': 'How many can you get?',
	'daily.play': 'Play',
	// The card's way to the start, beside the plaza's own Play, so that the two never share a name.
	'daily.cardStart': 'Answer',
	// A question as it's played: which of how many, the wait before it, and the answer sent.
	'daily.question': 'Question {index} of {total}',
	'daily.getReady': 'Get ready…',
	'daily.sent': 'Answer sent',
	// Each square of the result's grid, as screen readers hear it.
	'daily.right': 'Question {index}: right',
	'daily.wrong': 'Question {index}: wrong',
	'daily.off': 'No Daily Trivia today.',
	// Today's play once started, on the card and the screen: finished, with the button that opens its
	// result, or left halfway, with the one that goes on, and each question still to play in the
	// grid, as screen readers hear it.
	'daily.seeResult': 'See my result',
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
	// The same offer to a group between games: the question, what it is and who can add it, since most
	// of them can't, and its button.
	'daily.channelNightAsk': 'Want the Daily Trivia in this channel?',
	'daily.channelNightAbout': '{count} new questions a day. Whoever manages the server adds it.',
	'daily.channelNightAdd': 'Add it',
	// The server says today's play is finished, though what the screen last heard of it doesn't.
	'daily.alreadyPlayed': 'You already played today’s Daily Trivia.',
	// Leaving mid-question asks first.
	'daily.leaveTitle': 'Leave the Daily Trivia?',
	'daily.leaveAsk': 'You can continue later; that question counts as wrong.',
	'daily.stay': 'Stay',
	'daily.leave': 'Leave',

	// A game's result as an image: the image as screen readers name it, after a download, where
	// sharing it failed, and where the platform can only show it; and the line the image carries at
	// its foot, which goes with it as its text.
	'shareImage.alt': '{game}: the image to share',
	'shareImage.downloaded': 'Image downloaded.',
	'shareImage.failed': 'Couldn’t share it: take a screenshot.',
	'shareImage.screenshot': 'Take a screenshot to share it.',
	'shareImage.line': 'Play free at partydita.com',

	// A suspended account's screen, instead of the room: until when, the date and time where {when}
	// goes, or for good; why, by its reason; that a person reviewed it; and how to appeal, the address
	// where {email} goes.
	'suspended.title': 'Your account is suspended',
	'suspended.until': 'Until {when}',
	'suspended.forever': 'Forever',
	'suspended.why.name': 'Because of your nickname.',
	'suspended.why.avatar': 'Because of your photo.',
	'suspended.why.drawing': 'Because of a drawing you made.',
	'suspended.why.behavior': 'Because of how you behaved with others.',
	'suspended.why.other': 'For breaking the rules.',
	'suspended.reviewed': 'A person on our team reviewed it.',
	'suspended.appeal':
		'Think it’s a mistake? Write to {email} with your nickname. We answer within 7 days.',
} as const satisfies Record<string, string>;
