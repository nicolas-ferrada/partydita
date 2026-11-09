import { describe, expect, it } from 'vitest';
import {
	among,
	arrayOf,
	filled,
	nullable,
	number,
	object,
	oneOf,
	parser,
	present,
	ProtocolError,
	recordOf,
	string,
} from './parse';

describe('the readers', () => {
	it('return a value of the right type, and throw a ProtocolError on any other', () => {
		expect(string('Luna', 'at')).toBe('Luna');
		expect(number(4, 'at')).toBe(4);
		expect(() => string(4, 'at')).toThrow(ProtocolError);
		expect(() => number('4', 'at')).toThrow(ProtocolError);
		expect(() => number(Infinity, 'at')).toThrow(ProtocolError);
	});

	it('take only one of a union’s values', () => {
		const kind = oneOf(['guest', 'user']);
		expect(kind('user', 'at')).toBe('user');
		expect(() => kind('admin', 'at')).toThrow('at: expected one of guest, user');
	});

	it('tell null from a missing value', () => {
		const avatar = nullable(string);
		expect(avatar(null, 'at')).toBeNull();
		expect(avatar('p:bee', 'at')).toBe('p:bee');
		expect(() => avatar(undefined, 'at')).toThrow(ProtocolError);
	});

	it('read each item of an array, naming the one that fails', () => {
		const names = arrayOf(string);
		expect(names(['a', 'b'], 'names')).toEqual(['a', 'b']);
		expect(() => names(['a', 2], 'names')).toThrow('names[1]: expected a string');
		expect(() => names('a', 'names')).toThrow('names: expected an array');
	});

	it('keep a value without reading it, null included, but refuse a missing one', () => {
		const view = { phase: 'vote', extra: [1] };
		expect(present(view, 'at')).toBe(view);
		expect(present(null, 'at')).toBeNull();
		expect(() => present(undefined, 'at')).toThrow('at: expected a value');
	});
});

describe('recordOf', () => {
	const scores = recordOf(number);

	it('reads each value of a map, by any key', () => {
		expect(scores({ '5b0f': 3, '@publico': 1 }, 'scores')).toEqual({ '5b0f': 3, '@publico': 1 });
		expect(scores({}, 'scores')).toEqual({});
	});

	it('names the map when a value fails, never the key, which can be a player’s id', () => {
		expect(() => scores({ 'secret-id': '3' }, 'scores')).toThrow('scores.*: expected a number');
		try {
			scores({ 'secret-id': '3' }, 'scores');
		} catch (error) {
			expect((error as ProtocolError).message).not.toContain('secret-id');
		}
	});

	it('keeps a `__proto__` key as a key, never as the prototype', () => {
		const read = scores(JSON.parse('{"__proto__": 3}'), 'scores');
		expect(Object.getPrototypeOf(read)).toBe(Object.prototype);
		expect(Object.keys(read)).toEqual(['__proto__']);
	});

	it('refuses anything but an object', () => {
		for (const value of [null, [], 'a', 3, undefined]) {
			expect(() => scores(value, 'scores')).toThrow('scores: expected an object');
		}
	});
});

describe('object', () => {
	const read = object((user) => ({
		name: user.required('name', string),
		...user.optional('level', number),
	}));

	it('keeps the fields it reads and leaves out any other', () => {
		expect(read({ name: 'Luna', level: 3, extra: true }, 'user')).toEqual({
			name: 'Luna',
			level: 3,
		});
	});

	it('leaves a missing optional field missing, never undefined', () => {
		const user = read({ name: 'Luna' }, 'user');
		expect(user).toEqual({ name: 'Luna' });
		expect('level' in user).toBe(false);
	});

	it('refuses an optional field of the wrong type, or a missing required one', () => {
		expect(() => read({ name: 'Luna', level: '3' }, 'user')).toThrow(
			'user.level: expected a number',
		);
		expect(() => read({ level: 3 }, 'user')).toThrow('user.name: expected a string');
	});

	it('refuses anything but an object', () => {
		for (const value of [null, [], 'Luna', 3, undefined]) {
			expect(() => read(value, 'user')).toThrow('user: expected an object');
		}
	});

	it('reads only the object’s own fields, never its prototype’s', () => {
		const constructor = object((value) => value.required('constructor', string));
		expect(() => constructor({}, 'value')).toThrow(ProtocolError);
	});
});

describe('ProtocolError', () => {
	it('says where and what was expected, never the value', () => {
		const parse = parser(object((body) => body.required('session', number)));
		try {
			parse({ session: 'secret-token' });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(ProtocolError);
			expect((error as ProtocolError).at).toBe('body.session');
			expect((error as ProtocolError).message).not.toContain('secret-token');
		}
	});
});

describe('among', () => {
	it('takes only the values it lists', () => {
		const takes = among(['a', 4, true]);
		expect(takes('a')).toBe(true);
		expect(takes(4)).toBe(true);
		expect(takes(true)).toBe(true);
		expect(takes('b')).toBe(false);
		expect(takes('4')).toBe(false);
		expect(takes(undefined)).toBe(false);
	});
});

describe('filled', () => {
	it('returns a value that is there, and throws a ProtocolError on null', () => {
		expect(filled(0, 'at', 'a part')).toBe(0);
		expect(() => filled(null, 'body.view', 'a part')).toThrow(ProtocolError);
	});

	it('says where it failed and what was expected', () => {
		expect(() => filled(null, 'body.view', 'a part')).toThrow('body.view: expected a part');
	});
});
