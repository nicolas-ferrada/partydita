import { describe, expect, it } from 'vitest';
import { phaseTop } from './phaseTop';

/** What a phase scrolls in, scrolled `by` pixels from its top, with every scroll the page gave it. */
function bodyAt(by: number) {
	const scrolls: number[] = [];
	let top = by;
	return {
		scrolls,
		get scrollTop() {
			return top;
		},
		set scrollTop(to: number) {
			scrolls.push(to);
			top = to;
		},
	};
}

describe('the scroll of a game’s phase', () => {
	it('opens a phase that comes in after a scrolled one at its top', () => {
		const top = phaseTop();
		const body = bodyAt(0);
		top('standings:4', body);
		body.scrollTop = 900;
		top('game_over:4', body);
		expect(body.scrollTop).toBe(0);
	});

	it('keeps the scroll where the player left it on a fresh view of the same phase', () => {
		const top = phaseTop();
		const body = bodyAt(0);
		top('reveal:3', body);
		body.scrollTop = 640;
		top('reveal:3', body);
		top('reveal:3', body);
		expect(body.scrollTop).toBe(640);
		expect(body.scrolls).toEqual([640]);
	});

	it('opens each phase at its top, one after another, the same phase again included', () => {
		const top = phaseTop();
		const body = bodyAt(0);
		top('question:3', body);
		for (const enter of ['reveal:3', 'question:4', 'reveal:4', 'question:4']) {
			body.scrollTop = 480;
			top(enter, body);
			expect(body.scrollTop, enter).toBe(0);
		}
	});

	it('leaves the first phase where the page opens it', () => {
		const top = phaseTop();
		const body = bodyAt(120);
		top('writing:1:0', body);
		expect(body.scrolls).toEqual([]);
	});

	it('knows the phase before what it scrolls in is drawn', () => {
		const top = phaseTop();
		top('hand:1', undefined);
		const body = bodyAt(0);
		top('hand:1', body);
		body.scrollTop = 300;
		top('hand:1', body);
		expect(body.scrollTop).toBe(300);
		top('hand:2', body);
		expect(body.scrollTop).toBe(0);
	});
});
