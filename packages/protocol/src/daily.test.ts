import { describe, expect, it } from 'vitest';
import {
	answerDaily,
	DAILY_ANSWER_ERROR_CODES,
	DAILY_INSTALL_ERROR_CODES,
	DAILY_LOCALES,
	DAILY_QUESTIONS,
	DAILY_START_ERROR_CODES,
	DAILY_STATUS_ERROR_CODES,
	dailyLocale,
	dailyPagePath,
	getDailyStatus,
	installDaily,
	isDailyResult,
	parseDailyStatus,
	parseDailyStep,
	startDaily,
	type DailyAnswerErrorCode,
	type DailyInstallErrorCode,
	type DailyStartErrorCode,
	type DailyStatusErrorCode,
} from './daily';
import { ProtocolError } from './parse';
import { readServerMessage } from './serverMessages';

const stats = { played: 9, perfect: 2, dist: [0, 1, 1, 3, 2, 2], bestStreak: 6, bestScore: 4620 };

const fresh = { day: 14, endsAt: 1762840800000, played: null, streak: 3, stats };

const finished = {
	...fresh,
	played: {
		mask: 0b11011,
		hits: 4,
		score: 3870,
		streak: 4,
		step: 5,
		questions: [
			{ cat: 'science', catName: 'Science', text: 'Which planet is red?', answer: 'Mars' },
		],
	},
	streak: 4,
};

const asked = {
	day: 14,
	index: 0,
	total: 5,
	question: {
		cat: 'geo',
		catName: 'Geography',
		text: 'Which is the longest river?',
		options: ['Nile', 'Amazon', 'Yangtze', 'Danube'],
	},
	opensIn: 3200,
	answerMs: 20000,
	state: 'v1.opaque.token',
};

const progress = {
	game: 'daily',
	xp: 14,
	levelFrom: 4,
	level: 5,
	into: 6,
	needed: 90,
	unlocked: ['full_week'],
	founder: true,
};

const result = {
	done: true,
	day: 14,
	endsAt: 1762840800000,
	mask: 0b10111,
	hits: 4,
	score: 3870,
	streak: 4,
	results: [
		{
			cat: 'geo',
			catName: 'Geography',
			text: 'Which is the longest river?',
			options: ['Nile', 'Amazon', 'Yangtze', 'Danube'],
			pick: 0,
			correct: 0,
			right: true,
			points: 940,
		},
		{
			cat: 'art',
			catName: 'Art',
			text: 'Who painted it?',
			options: ['Kahlo', 'Rivera', 'Botero', 'Varo'],
			pick: -1,
			correct: 1,
			right: false,
			points: null,
		},
	],
	progress,
	stats,
};

describe('DAILY_QUESTIONS', () => {
	it('is the API’s five questions a day', () => {
		expect(DAILY_QUESTIONS).toBe(5);
	});
});

describe('parseDailyStatus', () => {
	it('reads a day not played yet, with the streak and the stats', () => {
		expect(parseDailyStatus(fresh)).toEqual(fresh);
	});

	it('reads a finished play, with its questions and their answers', () => {
		expect(parseDailyStatus(finished)).toEqual(finished);
	});

	it('reads a play started and not finished, its questions still none', () => {
		const started = {
			...fresh,
			played: { mask: 0b1, hits: 1, score: 870, streak: 4, step: 2, questions: [] },
		};
		expect(parseDailyStatus(started)).toEqual(started);
	});

	it('reads whether it was asked from the server’s Daily Trivia channel, which is missing elsewhere', () => {
		expect(parseDailyStatus({ ...fresh, here: true })).toEqual({ ...fresh, here: true });
		expect(parseDailyStatus(fresh)).not.toHaveProperty('here');
	});

	it('ignores fields it doesn’t know, at any depth', () => {
		const extended = {
			...finished,
			played: {
				...finished.played,
				extra: 1,
				questions: [{ ...finished.played.questions[0], id: 7 }],
			},
			stats: { ...stats, worst: 0 },
			lang: 'en',
		};
		expect(parseDailyStatus(extended)).toEqual(finished);
	});

	it('refuses an off-shape answer', () => {
		const [first] = finished.played.questions;
		const offShape = [
			{ ...fresh, day: '14' },
			{ ...fresh, endsAt: undefined },
			{ ...fresh, played: undefined },
			{ ...fresh, streak: null },
			{ ...fresh, stats: undefined },
			{ ...fresh, stats: { ...stats, dist: 3 } },
			{ ...fresh, stats: { ...stats, bestScore: undefined } },
			{ ...finished, played: { ...finished.played, mask: '27' } },
			{ ...finished, played: { ...finished.played, step: undefined } },
			{ ...finished, played: { ...finished.played, questions: [{ ...first, answer: 3 }] } },
			{ ...fresh, here: false },
			{ ...fresh, here: 'yes' },
		];
		for (const body of offShape) expect(() => parseDailyStatus(body)).toThrow(ProtocolError);
	});
});

describe('parseDailyStep', () => {
	it('reads a question, its options in the player’s order', () => {
		const step = parseDailyStep(asked);
		expect(step).toEqual(asked);
		expect(isDailyResult(step)).toBe(false);
	});

	it('reads the result, with what the play gave and each question for the review', () => {
		const step = parseDailyStep(result);
		expect(step).toEqual(result);
		expect(isDailyResult(step)).toBe(true);
	});

	it('reads what the play gave with the same reader as the progress after a game', () => {
		const message = readServerMessage(JSON.stringify({ t: 'progress', ...progress }));
		const step = parseDailyStep(result);
		expect(isDailyResult(step) && { t: 'progress', ...step.progress }).toEqual(message);
	});

	it('ignores fields it doesn’t know', () => {
		expect(parseDailyStep({ ...asked, hint: 'x', question: { ...asked.question, id: 3 } })).toEqual(
			asked,
		);
		expect(
			parseDailyStep({ ...result, share: 'x', progress: { ...progress, rank: 'silver' } }),
		).toEqual(result);
	});

	it('refuses an off-shape answer', () => {
		const [review] = result.results;
		const offShape = [
			undefined,
			null,
			[],
			{ ...asked, state: undefined },
			{ ...asked, opensIn: '3200' },
			{ ...asked, answerMs: undefined },
			{ ...asked, question: { ...asked.question, options: 'Nile' } },
			{ ...asked, question: { ...asked.question, catName: undefined } },
			{ ...result, done: false },
			{ ...result, progress: undefined },
			{ ...result, progress: { ...progress, unlocked: 'full_week' } },
			{ ...result, results: [{ ...review, right: 'yes' }] },
			{ ...result, results: [{ ...review, points: undefined }] },
			{ ...result, stats: undefined },
		];
		for (const body of offShape) expect(() => parseDailyStep(body)).toThrow(ProtocolError);
	});
});

describe('the calls', () => {
	it('asks for today’s status in a language, with the session', () => {
		const call = getDailyStatus('es');
		expect(call).toMatchObject({ method: 'GET', path: '/api/daily?lang=es', session: 'required' });
		expect(call.body).toBeUndefined();
		expect(call.parse(fresh)).toEqual(fresh);
		expect(getDailyStatus('en').path).toBe('/api/daily?lang=en');
	});

	it('names the Discord server’s channel it’s asked from, only where it’s given one', () => {
		const channel = { guildId: '1100000000000000001', channelId: '1200000000000000002' };
		expect(getDailyStatus('es', channel).path).toBe(
			'/api/daily?lang=es&guild=1100000000000000001&channel=1200000000000000002',
		);
		expect(getDailyStatus('en', undefined).path).toBe('/api/daily?lang=en');
	});

	it('starts or resumes today’s play in a language', () => {
		const call = startDaily('en');
		expect(call).toMatchObject({
			method: 'POST',
			path: '/api/daily/start',
			session: 'required',
			body: { lang: 'en' },
		});
		expect(call.parse(asked)).toEqual(asked);
		expect(call.parse(result)).toEqual(result);
	});

	it('sends the Activity’s instance with the start, only where the app runs in one', () => {
		expect(startDaily('es', '1209876543').body).toEqual({
			lang: 'es',
			discordInstanceId: '1209876543',
		});
		expect(startDaily('en', undefined).body).toEqual({ lang: 'en' });
		expect(startDaily('en').body).not.toHaveProperty('discordInstanceId');
	});

	it('asks for the link that brings the Daily Trivia to an Activity’s channel, in a language', () => {
		const call = installDaily('1209876543', 'en');
		expect(call).toMatchObject({
			method: 'POST',
			path: '/api/daily/install',
			session: 'required',
			body: { discordInstanceId: '1209876543', lang: 'en' },
		});
		const link = { url: 'https://discord.com/oauth2/authorize?client_id=1&guild_id=2' };
		expect(call.parse(link)).toEqual(link);
		expect(call.parse({ ...link, expires: 1 })).toEqual(link);
		expect(installDaily('1209876543', 'es').body).toEqual({
			discordInstanceId: '1209876543',
			lang: 'es',
		});
	});

	it('asks in Portuguese for the Portuguese Daily Trivia', () => {
		expect(getDailyStatus('pt').path).toBe('/api/daily?lang=pt');
		expect(startDaily('pt', '1209876543').body).toEqual({
			lang: 'pt',
			discordInstanceId: '1209876543',
		});
		expect(startDaily('pt').body).toEqual({ lang: 'pt' });
		expect(installDaily('1209876543', 'pt').body).toEqual({
			discordInstanceId: '1209876543',
			lang: 'pt',
		});
	});

	it('refuses an install link that isn’t an https URL, which the app opens', () => {
		const call = installDaily('1209876543', 'es');
		const offShape = [
			null,
			{},
			{ url: 7 },
			{ url: 'javascript:alert(1)' },
			{ url: 'http://discord.com/oauth2/authorize' },
		];
		for (const body of offShape) expect(() => call.parse(body)).toThrow(ProtocolError);
	});

	it('answers with the place on screen, which is the server’s order for this player', () => {
		const call = answerDaily(asked, 2);
		expect(call).toMatchObject({
			method: 'POST',
			path: '/api/daily/answer',
			session: 'required',
			body: { state: asked.state, choice: 2 },
		});
		expect(answerDaily(asked, 0)?.body).toEqual({ state: asked.state, choice: 0 });
		expect(answerDaily(asked, 3)?.body).toEqual({ state: asked.state, choice: 3 });
	});

	it('answers none once the time ran out', () => {
		expect(answerDaily(asked, null)?.body).toEqual({ state: asked.state, choice: null });
	});

	it('builds nothing for a place off the options', () => {
		for (const place of [-1, 4, 1.5, Number.NaN]) expect(answerDaily(asked, place)).toBeNull();
		const three = { ...asked, question: { ...asked.question, options: ['a', 'b', 'c'] } };
		expect(answerDaily(three, 3)).toBeNull();
	});

	it('lists each call’s own codes', () => {
		const status: readonly DailyStatusErrorCode[] = getDailyStatus('es').errors;
		const start: readonly DailyStartErrorCode[] = startDaily('es').errors;
		const answer: readonly DailyAnswerErrorCode[] = answerDaily(asked, 1)?.errors ?? [];
		const install: readonly DailyInstallErrorCode[] = installDaily('1', 'es').errors;
		expect(status).toEqual(DAILY_STATUS_ERROR_CODES);
		expect([...DAILY_STATUS_ERROR_CODES]).toEqual(['no_daily']);
		expect(start).toEqual(DAILY_START_ERROR_CODES);
		expect([...DAILY_START_ERROR_CODES].sort()).toEqual(
			['already_played', 'consent_required', 'no_daily', 'session_revoked'].sort(),
		);
		expect(answer).toEqual(DAILY_ANSWER_ERROR_CODES);
		expect([...DAILY_ANSWER_ERROR_CODES].sort()).toEqual(
			[
				'bad_choice',
				'bad_state',
				'consent_required',
				'no_daily',
				'session_revoked',
				'stale_state',
				'too_early',
			].sort(),
		);
		expect(install).toEqual(DAILY_INSTALL_ERROR_CODES);
		expect([...DAILY_INSTALL_ERROR_CODES].sort()).toEqual(
			[
				'bad_instance',
				'instance_check_failed',
				'instance_check_unavailable',
				'no_daily',
				'not_in_instance',
				'not_in_server',
				'too_many_rooms',
			].sort(),
		);
	});
});

describe('dailyLocale', () => {
	// What `offeredLocales` gives for a build's setting: production's names no other language, and
	// the test build's names Portuguese.
	const withoutPortuguese = ['es', 'en'] as const;
	const withPortuguese = ['es', 'en', 'pt'] as const;

	it('is Spanish, English or Portuguese, the languages the Daily Trivia comes in', () => {
		expect(DAILY_LOCALES).toEqual(['es', 'en', 'pt']);
	});

	it('is Spanish for Spanish and English for English, in every build', () => {
		for (const offered of [withoutPortuguese, withPortuguese]) {
			expect(dailyLocale('es', offered)).toBe('es');
			expect(dailyLocale('en', offered)).toBe('en');
		}
	});

	it('is Portuguese for Portuguese where the build offers it', () => {
		expect(dailyLocale('pt', withPortuguese)).toBe('pt');
	});

	it('is Spanish for Portuguese where the build doesn’t offer it, as production asks today', () => {
		const lang = dailyLocale('pt', withoutPortuguese);
		expect(lang).toBe('es');
		expect(getDailyStatus(lang).path).toBe('/api/daily?lang=es');
		expect(startDaily(lang).body).toEqual({ lang: 'es' });
		expect(installDaily('1209876543', lang).body).toEqual({
			discordInstanceId: '1209876543',
			lang: 'es',
		});
		expect(dailyPagePath(lang, 14)).toBe('/hoy/14');
	});
});

describe('dailyPagePath', () => {
	it('is the day’s public page in each language', () => {
		expect(dailyPagePath('en', 14)).toBe('/today/14');
		expect(dailyPagePath('es', 14)).toBe('/hoy/14');
		expect(dailyPagePath('es', 1)).toBe('/hoy/1');
		expect(dailyPagePath('pt', 14)).toBe('/hoje/14');
	});
});
