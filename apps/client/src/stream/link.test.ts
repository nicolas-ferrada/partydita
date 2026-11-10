import { describe, expect, it } from 'vitest';
import { takeObsLink, type PageAddress } from './link';

// The shape of a key the API gives, made up.
const KEY = 'stream-screen-test-key';

/** A page opened at `address`, which keeps every address it's given. */
function page(address: string) {
	const url = new URL(address, 'https://partydita.test');
	const replaced: string[] = [];
	const opened: PageAddress = {
		location: { search: url.search, hash: url.hash, pathname: url.pathname },
		history: { replaceState: (_data, _unused, next) => replaced.push(next) },
	};
	return { opened, replaced };
}

describe('takeObsLink', () => {
	it('reads the key and the language of an OBS link, and leaves the address without either', () => {
		const { opened, replaced } = page(`/?layer-name=Partydita#obs=${KEY}&lang=es`);
		expect(takeObsLink(opened)).toEqual({ key: KEY, lang: 'es' });
		expect(replaced).toEqual(['/']);
		expect(replaced.join()).not.toContain(KEY);
	});

	it('reads a link with its key in the query, and takes the query too', () => {
		const { opened, replaced } = page(`/?obs=${KEY}&lang=en`);
		expect(takeObsLink(opened)).toEqual({ key: KEY, lang: 'en' });
		expect(replaced).toEqual(['/']);
	});

	it('reads a link with no language', () => {
		const { opened } = page(`/#obs=${KEY}`);
		expect(takeObsLink(opened)).toEqual({ key: KEY });
	});

	it.each(['/', '/?room=KMRT&lang=es', '/#obs=short&lang=es', '/?frame_id=f&instance_id=i'])(
		'reads %s as no link, and leaves the address as it is',
		(address) => {
			const { opened, replaced } = page(address);
			expect(takeObsLink(opened)).toBeUndefined();
			expect(replaced).toEqual([]);
		},
	);
});
