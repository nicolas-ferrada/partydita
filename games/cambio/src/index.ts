// ¡Cambio!, as the app loads it: its id, its own texts, its lobby, mounted wherever the app launches
// it from, and its screen, mounted in the element the app gives it. The server decides; each device
// plays the block on its own, from the view, with the shared simulation, and sends what the player
// did.
import type { GameModule } from '@partydita/game-kit';
import { mount, unmount } from 'svelte';
import Game from './Game.svelte';
import Lobby from './lobby/Lobby.svelte';
import { CAMBIO } from './microgames';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

const cambio: GameModule<typeof en> = {
	id: CAMBIO,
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

export default cambio;
