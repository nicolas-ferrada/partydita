// What a game's screen says of the player's last action that didn't go through, drawn to HTML: the
// refusal in the game's own words, or that it got no answer, with "Try again", and only while the
// step it was sent on lasts.
import { translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ActionNote from './ActionNote.svelte';
import type { AskNote } from './asks';

const kit = translator('en');

/** The note's HTML, without the markers Svelte leaves for hydration nor its scoped classes. */
function draw(note: AskNote<string, string> | undefined, step = 7, centered = false): string {
	return render(ActionNote<string>, {
		props: {
			kit,
			note,
			step,
			say: (text: string) => `The game says ${text}.`,
			onretry() {},
			centered,
		},
	})
		.body.replace(/<!--.*?-->/g, '')
		.replace(/ class="svelte-\w+"/g, '');
}

describe('ActionNote', () => {
	it('says why the room refused it, in the game’s own words', () => {
		const html = draw({ kind: 'refused', ask: 'vote', text: 'self_vote', step: 7 });
		expect(html).toContain('<p>The game says self_vote.</p>');
		expect(html).not.toContain('<button');
	});

	it('says one got no answer, with “Try again”', () => {
		const html = draw({ kind: 'unanswered', ask: 'vote', step: 7 });
		expect(html).toContain(`<p>${kit('kit.unanswered')}</p>`);
		expect(html).toMatch(new RegExp(`<button[^>]*>\\s*${kit('kit.retry')}\\s*</button>`));
	});

	it('stands in the middle of its line where the game centers its lines', () => {
		const note = { kind: 'refused', ask: 'vote', text: 'self_vote', step: 7 } as const;
		expect(draw(note, 7, true)).toMatch(/class="note said centered[\s"]/);
		expect(draw(note)).not.toContain('centered');
	});

	it('says nothing of a step that’s over, nor while there’s nothing to say', () => {
		for (const html of [
			draw({ kind: 'unanswered', ask: 'vote', step: 6 }),
			draw({ kind: 'refused', ask: 'vote', text: 'self_vote', step: 6 }),
			draw(undefined),
		]) {
			expect(html).toContain('role="alert"');
			expect(html).not.toContain('<p');
		}
	});
});
