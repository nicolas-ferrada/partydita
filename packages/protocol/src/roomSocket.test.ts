import { describe, expect, it } from 'vitest';
import {
	OBS_PLATFORM,
	obsSocketPath,
	ROOM_PLATFORMS,
	roomSocketPath,
	type RoomPlatform,
} from './roomSocket';

const roomId = 'a3f9'.repeat(16);

describe('roomSocketPath', () => {
	it('opens the room’s socket with the ticket and where the player plays', () => {
		expect(roomSocketPath(roomId, 't.k-t_1', 'discord-mobile')).toBe(
			`/api/rooms/${roomId}/ws?ticket=t.k-t_1&platform=discord-mobile`,
		);
	});

	it('keeps the room within the path and the ticket within its parameter', () => {
		const path = roomSocketPath('../x', 'a&platform=bot', 'web');
		expect(path).toBe('/api/rooms/..%2Fx/ws?ticket=a%26platform%3Dbot&platform=web');
		expect(new URLSearchParams(path.split('?')[1]).getAll('platform')).toEqual(['web']);
	});

	it('takes only the platforms a player plays on', () => {
		expect(ROOM_PLATFORMS).toContain('discord-desktop');
		// @ts-expect-error: a bot's, which no player's socket says.
		const bot: RoomPlatform = 'bot';
		expect(ROOM_PLATFORMS).not.toContain(bot);
		for (const platform of ROOM_PLATFORMS) expect(platform.length).toBeLessThanOrEqual(20);
	});
});

describe('obsSocketPath', () => {
	it('opens the room’s socket with the watch ticket, as a stream screen', () => {
		expect(obsSocketPath(roomId, 'w.t-1')).toBe(
			`/api/rooms/${roomId}/ws?ticket=w.t-1&platform=obs`,
		);
	});

	it('keeps the room within the path and the ticket within its parameter', () => {
		const path = obsSocketPath('../x', 'a&platform=web');
		expect(path).toBe('/api/rooms/..%2Fx/ws?ticket=a%26platform%3Dweb&platform=obs');
		expect(new URLSearchParams(path.split('?')[1]).getAll('platform')).toEqual([OBS_PLATFORM]);
	});

	it('says no platform a player plays on', () => {
		expect((ROOM_PLATFORMS as readonly string[]).includes(OBS_PLATFORM)).toBe(false);
		expect(OBS_PLATFORM.length).toBeLessThanOrEqual(20);
	});
});
