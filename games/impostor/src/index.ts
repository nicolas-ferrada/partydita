// The Impostor, as the app loads it: its id, its own texts, and its screen, mounted in the element
// the app gives it under the strip. The server runs the game; the screen shows its views and sends
// the player's intents.
import type { GameModule } from '@partydita/game-kit';
import { mount, unmount } from 'svelte';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const impostor: GameModule<typeof en> = {
	id: 'impostor',
	texts: { en, es },
	mount(target, context) {
		const game = mount(Game, { target, props: { context } });
		// Its exit plays before it settles.
		return { unmount: () => unmount(game, { outro: true }) };
	},
};

export default impostor;
