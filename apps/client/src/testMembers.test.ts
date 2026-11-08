import { describe, expect, it } from 'vitest';
import { NICKNAME_SUGGESTIONS } from './nicknames';
import { testMemberNames } from './testMembers';

const name = (key: string): string => `<${key}>`;

describe('testMemberNames', () => {
	it('names as many members as the setting asks for, after the suggestions', () => {
		expect(testMemberNames('2', name)).toEqual(['<nickname.taco>', '<nickname.avocado>']);
		expect(testMemberNames('0', name)).toEqual([]);
	});

	it('asks for none when the setting is missing, empty or not a number', () => {
		expect(testMemberNames(undefined, name)).toEqual([]);
		expect(testMemberNames('', name)).toEqual([]);
		expect(testMemberNames('some', name)).toEqual([]);
	});

	it('keeps the count between none and as many as there are suggestions', () => {
		expect(testMemberNames('-3', name)).toEqual([]);
		expect(testMemberNames('500', name)).toHaveLength(NICKNAME_SUGGESTIONS.length);
	});
});
