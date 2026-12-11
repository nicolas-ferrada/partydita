// The accessibility check: builds the client, offering Portuguese and the games only the dev
// environment's server plays, as the test build does, serves it under Discord's CSP as the CSP
// check does, and plays every screen state in its list, at 1280x720
// and at 390x844 with touch, in English and Spanish, at 390x844 in Portuguese, and at 1920x1080 in
// English, where the interface draws 1.333 times bigger, and again with the interface's size at
// 200% in the settings, 2.666 times bigger, with the server faked in the page, auditing each with
// axe-core against WCAG 2.0, 2.1 and 2.2 at levels A and AA. Then it walks each: by the keyboard and
// a simulated controller at 1280x720 and 1920x1080 in English, and with the interface's size at
// 200%, a phone's layout turned sideways, closing the layer the state opened; with less motion
// asked for at 390x844 in Spanish; and zoomed to 200% from 1280x720, and from 390x844 in Spanish
// and Portuguese, at 640x360 and 320x568, and with the interface's size at 200%, as it is; and in
// every look, a foot stuck over what scrolls, as a lobby's Start bar: its clear edges must take no
// press, and with what it sticks over scrolled to its end, it must cover none of it. Then short
// phones, at 360x640 in Spanish and at 348x671 in Portuguese, as a phone's Play app gives the page,
// play every game's lobby alone, as its host and as a guest, with every option the room holds and
// the 3D plaza drawn on the CPU, its strip over the table, its Start bar covering none of it once
// it's scrolled to its end. It fails on a serious or critical finding, and on anything a walk
// finds, and lists the rest, with what axe-core couldn't decide, for review. It fails too on a
// state that didn't play as its data says. --state <name> plays only that state and the ones under
// it, such as `impostor` for every one of the Impostor's, its lobby on the short phones too, and
// may come more than once. --report-only lists every finding without failing on it, and --shots
// <folder> saves a screenshot of each state in each look there, as it's audited or failed to
// play, and zoomed in.
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { runnerImport } from 'vite';
import { auditStates, type Look } from './a11y/run.ts';
import type { State } from './a11y/state.ts';
import { formatState, summarize, type Audit } from './a11y/verdict.ts';
import { DISCORD_CSP_HEADER } from './csp/policy.ts';
import { serve } from './csp/serve.ts';
import { readBuild } from './size/build.ts';

const ROOT = resolve(import.meta.dirname, '..');

// The states read the games' fixtures, whose imports only a bundler resolves, so Vite loads them.
const STATES_MODULE = resolve(import.meta.dirname, 'a11y/screens/states.ts');

const PHONE: Look['device'] = {
	viewport: { width: 390, height: 844 },
	deviceScaleFactor: 3,
	isMobile: true,
	hasTouch: true,
};
const DESKTOP: Look['device'] = { viewport: { width: 1280, height: 720 } };
// A big screen, where the page's zoom draws a 1440x810 page 1.333 times bigger: what's read off
// the screen there must still match what's drawn.
const BIG: Look['device'] = { viewport: { width: 1920, height: 1080 } };
// The interface made as big as the settings make it, twice its own size: a big screen laid out as
// a phone's 720x405, 2.666 times bigger, where the browser's zoom on it can't add to its own.
const BIGGEST = { 'partydita.interfaceSize': '2' };

// The page at 200% zoom: half the computer's viewport at twice its pixel ratio, and a phone's
// at the 320 CSS pixels WCAG's reflow asks for.
const DESKTOP_ZOOMED = { width: 640, height: 360, deviceScaleFactor: 2 };
const PHONE_ZOOMED = { width: 320, height: 568, deviceScaleFactor: 2 };
// The big screen as it is, where the interface made twice as big is the page at 200% already: read
// as the zoom's walk reads a zoomed page.
const BIG_AS_IS = { width: 1920, height: 1080, deviceScaleFactor: 1 };

// Short phones, where a game's lobby shows under the 3D plaza's strip: the narrower as a phone's
// Play app gives the page, and the shorter.
const SHORT_PHONES: readonly Look[] = [
	{
		name: '360x640 es',
		device: { ...PHONE, viewport: { width: 360, height: 640 } },
		language: 'es',
	},
	{
		name: '348x671 pt',
		device: { ...PHONE, viewport: { width: 348, height: 671 } },
		language: 'pt',
	},
];

const LOOKS: readonly Look[] = [
	{ name: '1280x720 en', device: DESKTOP, language: 'en', keys: true, zoom: DESKTOP_ZOOMED },
	{ name: '1280x720 es', device: DESKTOP, language: 'es' },
	{ name: '390x844 en', device: PHONE, language: 'en' },
	{ name: '390x844 es', device: PHONE, language: 'es', lessMotion: true, zoom: PHONE_ZOOMED },
	{ name: '390x844 pt', device: PHONE, language: 'pt', zoom: PHONE_ZOOMED },
	{ name: '1920x1080 en', device: BIG, language: 'en', keys: true },
	{
		name: '1920x1080 en 200%',
		device: BIG,
		language: 'en',
		storage: BIGGEST,
		keys: true,
		zoom: BIG_AS_IS,
	},
];

async function main(): Promise<boolean> {
	const { values } = parseArgs({
		options: {
			state: { type: 'string', multiple: true },
			shots: { type: 'string' },
			channel: { type: 'string' },
			'report-only': { type: 'boolean', default: false },
		},
	});
	const { states, shortLobbies } = await loadStates(values.state);
	console.log('Building the client...');
	// Production's build, offering Portuguese besides, as the test build does, so that a look can be in
	// it, and every language picker lists it; and the games only the dev environment's server plays,
	// so that their screens are audited too.
	const { files } = readBuild(ROOT, undefined, {
		VITE_EXTRA_LOCALES: 'pt',
		VITE_EXTRA_GAMES: 'cambio',
	});
	const server = await serve(files, DISCORD_CSP_HEADER);
	try {
		console.log(
			`Auditing ${counted(states.length)} in ${LOOKS.length} looks, and ${counted(shortLobbies.length)} in ${SHORT_PHONES.length} short phones' looks, under Discord's CSP, against WCAG 2.2 A and AA.\n`,
		);
		const started = performance.now();
		const options = {
			channel: values.channel,
			shots: values.shots && resolve(values.shots),
			// Each page is a renderer of its own: one per core, but no more than a few.
			workers: Math.max(1, Math.min(4, availableParallelism())),
			onState: (state: State, audits: readonly Audit[]) => {
				for (const line of formatState(state.name, audits)) console.log(line);
			},
		};
		const audits = [
			...(states.length > 0 ? await auditStates(server.url, states, LOOKS, options) : []),
			...(shortLobbies.length > 0
				? await auditStates(server.url, shortLobbies, SHORT_PHONES, { ...options, plaza: true })
				: []),
		];
		const { lines, ok } = summarize(audits, values['report-only']);
		const seconds = Math.round((performance.now() - started) / 1000);
		console.log(`\n${lines.join('\n')}\nIn ${seconds} s.`);
		if (!ok) console.error('\nThe accessibility check failed.');
		return ok;
	} finally {
		await server.close();
	}
}

/** How many states, in words. */
const counted = (count: number): string => (count === 1 ? '1 state' : `${count} states`);

/**
 * The list of states, and of the lobbies the short phones play, or the ones `only` names, which
 * name one at least.
 */
async function loadStates(
	only: readonly string[] | undefined,
): Promise<{ states: readonly State[]; shortLobbies: readonly State[] }> {
	const { module } = await runnerImport<{
		STATES: readonly State[];
		SHORT_LOBBIES: readonly State[];
	}>(STATES_MODULE, {
		configFile: false,
		logLevel: 'error',
		// game-kit, which the fixtures import, holds components too: they compile as the app's do,
		// their styles kept in their code, which is all a module loaded outside a page can take.
		plugins: [svelte({ configFile: resolve(ROOT, 'svelte.config.js'), emitCss: false })],
	});
	const named = (state: State, name: string) =>
		state.name === name || state.name.startsWith(`${name}/`);
	const pick = (states: readonly State[]) =>
		only === undefined ? states : states.filter((state) => only.some((name) => named(state, name)));
	const states = pick(module.STATES);
	const shortLobbies = pick(module.SHORT_LOBBIES);
	if (states.length + shortLobbies.length === 0) {
		throw new Error(`No state is named ${only?.join(' or ')}.`);
	}
	return { states, shortLobbies };
}

main().then(
	(ok) => {
		if (!ok) process.exitCode = 1;
	},
	(error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	},
);
