// The big screen's sounds, the games' own: the last seconds, the answer and the end. A guest's phone
// stays silent, with a whole room of them. Before a press on the page a browser refuses to play, and
// then there's silence.
import { SOUND_FILES, type SoundEffect } from '@partydita/game-kit/sound';

export type Play = (effect: SoundEffect) => void;

export function pageSounds(): Play {
	const files = new Map<SoundEffect, HTMLAudioElement>();
	return (effect) => {
		let audio = files.get(effect);
		if (audio === undefined) {
			audio = new Audio(SOUND_FILES[effect]);
			files.set(effect, audio);
		}
		audio.currentTime = 0;
		audio.play().catch(() => undefined);
	};
}
