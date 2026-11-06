// Keeps the player from walking behind a menu: the stick and the arrows belong to the menu then.
import type { Plaza } from '@partydita/plaza';
import type { Menu } from './menu';

/**
 * Turns `plaza`'s walking off while `menu` is open, and back on once it closes. Returns the
 * function that stops following the menu, for a plaza let go.
 */
export function stillWhileMenuOpen(
	menu: Pick<Menu, 'subscribe'>,
	plaza: Pick<Plaza, 'setWalking'>,
): () => void {
	return menu.subscribe((open) => plaza.setWalking(!open));
}
