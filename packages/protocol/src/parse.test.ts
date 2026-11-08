import { describe, expect, it } from 'vitest';
import { arrayOf, nullable, number, object, oneOf, parser, ProtocolError, string } from './parse';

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
