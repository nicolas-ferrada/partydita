import type { RoomConnection } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { checkStayOnForeground } from './foreground';
import type { RoomsState } from './rooms';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** A page that shows, in a room unless told otherwise, and what its stay was asked to check. */
function setUp(inRoom = true) {
	const page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	});
	const checkNow = vi.fn();
	const connection = { checkNow } as unknown as RoomConnection;
	const rooms: { state: RoomsState } = {
		state: inRoom ? { kind: 'room', room: ROOM, way: 'code', connection } : { kind: 'waiting' },
	};
	const stop = checkStayOnForeground(page, rooms);
	return {
		page,
		rooms,
		checkNow,
		stop,
		/** The page hides, or shows again. */
		show(visible: boolean) {
			page.visibilityState = visible ? 'visible' : 'hidden';
			page.dispatchEvent(new Event('visibilitychange'));
		},
	};
}

describe('checkStayOnForeground', () => {
	it('checks the stay’s socket as the page shows again, and not as it hides', () => {
		const { checkNow, show } = setUp();
		show(false);
		expect(checkNow).not.toHaveBeenCalled();
		show(true);
		expect(checkNow).toHaveBeenCalledTimes(1);
	});

	it('takes no losing or getting the focus for the page hiding or showing', () => {
		const { page, checkNow } = setUp();
		page.dispatchEvent(new Event('blur'));
		page.dispatchEvent(new Event('focus'));
		expect(checkNow).not.toHaveBeenCalled();
	});

	it('checks the stay there is as the page shows, and none in no room', () => {
		const { rooms, checkNow, show } = setUp(false);
		show(false);
		show(true);
		expect(checkNow).not.toHaveBeenCalled();
		const connection = { checkNow } as unknown as RoomConnection;
		rooms.state = { kind: 'room', room: ROOM, way: 'mine', connection };
		show(false);
		show(true);
		expect(checkNow).toHaveBeenCalledTimes(1);
	});

	it('checks nothing once stopped', () => {
		const { checkNow, show, stop } = setUp();
		stop();
		show(false);
		show(true);
		expect(checkNow).not.toHaveBeenCalled();
	});
});
