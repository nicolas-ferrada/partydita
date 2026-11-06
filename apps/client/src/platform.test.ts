import { describe, expect, it } from 'vitest';
import { isDiscordActivity } from './platform';

const query = (params: Record<string, string>) => new URLSearchParams(params);

describe('isDiscordActivity', () => {
	it('is true when the query has Discord’s frame and instance', () => {
		expect(isDiscordActivity(query({ frame_id: 'f', instance_id: 'i', platform: 'mobile' }))).toBe(
			true,
		);
		expect(isDiscordActivity(query({ frame_id: 'f', instance_id: 'i' }))).toBe(true);
	});

	it('is false with only one of them, or with them empty', () => {
		expect(isDiscordActivity(query({ frame_id: 'f' }))).toBe(false);
		expect(isDiscordActivity(query({ instance_id: 'i' }))).toBe(false);
		expect(isDiscordActivity(query({ frame_id: '', instance_id: '' }))).toBe(false);
	});

	it('is false for a plain page', () => {
		expect(isDiscordActivity(query({}))).toBe(false);
		expect(isDiscordActivity(query({ room: 'ABCD' }))).toBe(false);
	});
});
