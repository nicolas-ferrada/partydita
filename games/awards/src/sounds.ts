// The ceremony's sounds, the production client's at its moments, each for news this screen saw
// (`news.ts`): the timer's tick on the drumroll's beats, once for a few at once, since the sounds
// have no drum; at an award's reveal, the sad one for an award that teases, the round's win for its
// winners and the right answer's for everyone else; and as the night's table comes, the game's win
// for the MVP's winners and the reveal for everyone else, one who watches included. The title card,
// an award as it shows, a screen that comes in after a reveal or on the table, and what came as the
// room opened again play nothing.
import { soundsOf, type GameSound, type SoundEffect, type Sounds } from '@partydita/game-kit';
import { teases } from './look';
import type { News } from './news';

/** Every effect the ceremony plays, fetched as it mounts. */
export const AWARDS_SOUNDS = [
	'correct',
	'gameWin',
	'lose',
	'reveal',
	'roundWin',
	'tick',
] as const satisfies readonly SoundEffect[];

/** The effects that `news` brings to the screen of `you`. */
export function soundsIn({ beat, revealed, table }: News, you: string): SoundEffect[] {
	if (revealed !== null) {
		if (teases(revealed.id)) return ['lose'];
		return [revealed.winners.includes(you) ? 'roundWin' : 'correct'];
	}
	if (table !== null) return [table.mvps.includes(you) ? 'gameWin' : 'reveal'];
	return beat ? ['tick'] : [];
}

export interface AwardsSounds extends Sounds {
	/** Give it the screen's news each time it comes, with whose screen it is: it plays what it brings. */
	hear(news: News, you: string): void;
}

/** The ceremony's sounds, through the page's `sound`. */
export function awardsSounds(sound: GameSound): AwardsSounds {
	const sounds = soundsOf(sound, AWARDS_SOUNDS);
	return {
		play: sounds.play,
		hear(news, you) {
			for (const effect of soundsIn(news, you)) sounds.play(effect);
		},
	};
}
