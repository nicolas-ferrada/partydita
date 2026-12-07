// The night's awards, as the app loads them: their id, their own texts, and their screen, mounted in
// the element the app gives it. The server runs the ceremony, which the host opens from the awards'
// tile at the table's choice, and the screen shows its views to everyone in the room.
import type { GameModule } from '@partydita/game-kit';
import { mount, unmount } from 'svelte';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

const awards: GameModule<typeof en> = {
	id: 'awards',
	texts: { en, es, pt },
	// The room never picks them, so no lobby of theirs shows: the table's choice draws their tile
	// from their card and the room's night, and the host's press there starts them.
	mountLobby: () => ({ unmount() {} }),
	mount(target, context) {
		const game = mount(Game, { target, props: { context } });
		// Its exit plays before it settles.
		return { unmount: () => unmount(game, { outro: true }) };
	},
};

export default awards;
