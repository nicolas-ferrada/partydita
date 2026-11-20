import { describe, expect, it } from 'vitest';
import { splashShow, type SplashElement } from './splashShow';

const FADE = 180;

function setUp() {
	const classes = new Set<string>();
	const splash: SplashElement = {
		hidden: false,
		classList: {
			add: (...names: string[]) => names.forEach((name) => classes.add(name)),
			remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
		},
	};
	const due = new Map<number, () => void>();
	let next = 1;
	const timers = {
		setTimeout: (run: () => void) => {
			due.set(next, run);
			return next++;
		},
		clearTimeout: (id: number) => void due.delete(id),
	};
	const fire = () => {
		for (const [id, run] of [...due]) {
			due.delete(id);
			run();
		}
	};
	return { splash, classes, due, fire, show: splashShow(splash, timers, FADE) };
}

describe('the splash', () => {
	it('fades out first, and is gone once faded', () => {
		const { splash, classes, fire, show } = setUp();
		show(false);
		expect(classes.has('going')).toBe(true);
		expect(splash.hidden).toBe(false);
		fire();
		expect(splash.hidden).toBe(true);
		expect(classes.has('going')).toBe(false);
	});

	it('shows again at once, even while it fades out, and then stays', () => {
		const { splash, classes, due, show } = setUp();
		show(false);
		show(true);
		expect(classes.has('going')).toBe(false);
		expect(splash.hidden).toBe(false);
		expect(due.size).toBe(0);
	});

	it('does nothing to a splash already gone, nor to one shown asked to show', () => {
		const { splash, classes, due, fire, show } = setUp();
		show(true);
		expect(splash.hidden).toBe(false);
		show(false);
		fire();
		show(false);
		expect(classes.size).toBe(0);
		expect(due.size).toBe(0);
		expect(splash.hidden).toBe(true);
	});
});
