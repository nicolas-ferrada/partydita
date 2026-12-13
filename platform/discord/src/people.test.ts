import { describe, expect, it } from 'vitest';
import { countOf, createPeopleReports } from './people';

describe('countOf', () => {
	it('counts each participant once, by their id', () => {
		expect(countOf([{ id: '1' }, { id: '2' }, { id: '1' }])).toBe(2);
	});

	it('counts nobody in an empty list, and nobody for an entry without an id', () => {
		expect(countOf([])).toBe(0);
		expect(countOf([{ username: 'ana' }, null, 'beto', { id: 3 }])).toBe(0);
	});

	it('says nothing for what isn’t a list', () => {
		expect(countOf(undefined)).toBeUndefined();
		expect(countOf({ id: '1' })).toBeUndefined();
	});
});

describe('createPeopleReports', () => {
	it('tells nobody until the SDK sends a list, then the count to each follower', () => {
		const { people, report } = createPeopleReports();
		const counts: number[] = [];
		people.follow((count) => counts.push(count));
		expect(counts).toEqual([]);
		report([{ id: '1' }]);
		expect(counts).toEqual([1]);
	});

	it('tells a follower who comes later the count at once', () => {
		const { people, report } = createPeopleReports();
		report([{ id: '1' }, { id: '2' }]);
		const counts: number[] = [];
		people.follow((count) => counts.push(count));
		expect(counts).toEqual([2]);
	});

	it('tells only a change, and ignores what isn’t a list', () => {
		const { people, report } = createPeopleReports();
		const counts: number[] = [];
		people.follow((count) => counts.push(count));
		report([{ id: '1' }]);
		report([{ id: '1' }]);
		report('nothing');
		report([{ id: '1' }, { id: '2' }]);
		report([{ id: '2' }]);
		expect(counts).toEqual([1, 2, 1]);
	});

	it('stops telling a follower who stopped, and only that one', () => {
		const { people, report } = createPeopleReports();
		const first: number[] = [];
		const second: number[] = [];
		const stop = people.follow((count) => first.push(count));
		people.follow((count) => second.push(count));
		stop();
		report([{ id: '1' }]);
		expect(first).toEqual([]);
		expect(second).toEqual([1]);
	});
});
