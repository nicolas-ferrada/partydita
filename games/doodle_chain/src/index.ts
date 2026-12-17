// Garabato en cadena, as the app loads it: its id, its own texts, its lobby, mounted wherever the
// app launches it from, and its screen, mounted in the element the app gives it. The server runs
// the game; the lobby and the screen show its views and send the player's intents.
import type { GameModule } from '@partydita/game-kit';
import { mount, unmount } from 'svelte';
import Game from './Game.svelte';
import Lobby from './lobby/Lobby.svelte';
import { DOODLE_CHAIN } from './lobby/options';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

const doodleChain: GameModule<typeof en> = {
	id: DOODLE_CHAIN,
	texts: { en, es, pt },
	mountLobby(target, context) {
		const lobby = mount(Lobby, { target, props: { context } });
		return { unmount: () => void unmount(lobby) };
	},
	mount(target, context) {
		const game = mount(Game, { target, props: { context } });
		// Its exit plays before it settles.
		return { unmount: () => unmount(game, { outro: true }) };
	},
};

export default doodleChain;
