import { describe, expect, it } from 'vitest';
import { takeObsLink, type LinkPage } from './link';

// The shape of a key the API gives, made up.
const KEY = 'stream-screen-test-key';

/** A tab's session storage, as a plain map, which survives the tab's reloads. */
function tabStorage() {
	const items = new Map<string, string>();
	return {
		items,
		storage: {
			getItem: (name: string) => items.get(name) ?? null,
			setItem: (name: string, value: string) => void items.set(name, value),
			removeItem: (name: string) => void items.delete(name),
		},
	};
}

/** A page opened at `address` in a tab with `storage`, which keeps every address it's given. */
function page(address: string, storage: LinkPage['storage']) {
	const url = new URL(address, 'https://partydita.test');
	const replaced: string[] = [];
	const opened: LinkPage = {
		location: { search: url.search, hash: url.hash, pathname: url.pathname },
		history: { replaceState: (_data, _unused, next) => replaced.push(next) },
		storage,
	};
	return { opened, replaced };
}

const blocked = () => {
	throw new DOMException('The operation is insecure.', 'SecurityError');
};

describe('takeObsLink', () => {
	it('reads the key and the language of an OBS link, and leaves the address without either', () => {
		const tab = tabStorage();
		const { opened, replaced } = page(
			`/?layer-name=Partydita#obs=${KEY}&lang=es`,
			() => tab.storage,
		);
		const link = takeObsLink(opened);
		expect(link?.parts).toEqual({ key: KEY, lang: 'es' });
		expect(link?.kept).toBe(true);
		expect(replaced).toEqual(['/']);
		expect(replaced.join()).not.toContain(KEY);
	});

	it('reads a link with its key in the query, and takes the query too', () => {
		const tab = tabStorage();
		const { opened, replaced } = page(`/?obs=${KEY}&lang=en`, () => tab.storage);
		expect(takeObsLink(opened)?.parts).toEqual({ key: KEY, lang: 'en' });
		expect(replaced).toEqual(['/']);
	});

	it('reads a link with no language', () => {
		const tab = tabStorage();
		const { opened } = page(`/#obs=${KEY}`, () => tab.storage);
		expect(takeObsLink(opened)?.parts).toEqual({ key: KEY });
	});

	it('opens the stream page again as its stripped address reloads in the same tab, with the same link', () => {
		const tab = tabStorage();
		const first = page(`/?layer-name=Partydita#obs=${KEY}&lang=es`, () => tab.storage);
		const taken = takeObsLink(first.opened);
		const reload = page(first.replaced.at(-1) ?? '', () => tab.storage);
		const again = takeObsLink(reload.opened);
		expect(again?.parts).toEqual(taken?.parts);
		expect(again?.kept).toBe(true);
		expect(reload.replaced).toEqual([]);
	});

	it('forgets the link in the tab, after which a reload opens the app', () => {
		const tab = tabStorage();
		const first = page(`/#obs=${KEY}&lang=es`, () => tab.storage);
		takeObsLink(first.opened)?.forget();
		expect(tab.items.size).toBe(0);
		expect(takeObsLink(page('/', () => tab.storage).opened)).toBeUndefined();
	});

	it.each(['/', '/?room=KMRT&lang=es', '/#obs=short&lang=es', '/?frame_id=f&instance_id=i'])(
		'reads %s in a tab that never had an OBS link as no link, and leaves the address as it is',
		(address) => {
			const tab = tabStorage();
			const { opened, replaced } = page(address, () => tab.storage);
			expect(takeObsLink(opened)).toBeUndefined();
			expect(replaced).toEqual([]);
			expect(tab.items.size).toBe(0);
		},
	);

	// An invite, a sign-in that came back or Discord's Activity, in a tab that showed the stream page.
	it.each(['/?room=KMRT&lang=es', '/?login=ok', '/?frame_id=f&instance_id=i', '/#top'])(
		'opens the app at %s, an address of its own, even in a tab that keeps a link',
		(address) => {
			const tab = tabStorage();
			takeObsLink(page(`/#obs=${KEY}`, () => tab.storage).opened);
			expect(takeObsLink(page(address, () => tab.storage).opened)).toBeUndefined();
		},
	);

	it('reads a kept link off the API’s shape as none', () => {
		const tab = tabStorage();
		takeObsLink(page(`/#obs=${KEY}`, () => tab.storage).opened);
		for (const [name] of tab.items) tab.items.set(name, 'obs=short');
		expect(takeObsLink(page('/', () => tab.storage).opened)).toBeUndefined();
	});

	it('keeps the link in memory alone where the tab can’t store it, and throws nothing', () => {
		for (const storage of [
			blocked,
			() => ({ ...tabStorage().storage, setItem: blocked, removeItem: blocked }),
		]) {
			const { opened, replaced } = page(`/#obs=${KEY}&lang=es`, storage);
			const link = takeObsLink(opened);
			expect(link?.parts).toEqual({ key: KEY, lang: 'es' });
			expect(link?.kept).toBe(false);
			expect(replaced).toEqual(['/']);
			expect(() => link?.forget()).not.toThrow();
		}
	});

	it('opens the app where the tab can’t be read, and throws nothing', () => {
		expect(takeObsLink(page('/', blocked).opened)).toBeUndefined();
		const unreadable = () => ({ ...tabStorage().storage, getItem: blocked });
		expect(takeObsLink(page('/', unreadable).opened)).toBeUndefined();
	});

	it('never puts the key back in the address', () => {
		const tab = tabStorage();
		const first = page(`/?layer-name=Partydita#obs=${KEY}`, () => tab.storage);
		takeObsLink(first.opened);
		const reload = page('/', () => tab.storage);
		takeObsLink(reload.opened);
		expect([...first.replaced, ...reload.replaced].join()).not.toContain(KEY);
	});
});
