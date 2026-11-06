import { describe, expect, it } from 'vitest';
import { servedPolicyProblem } from './served.ts';

const expected = "default-src 'self'; script-src 'self'";

describe('servedPolicyProblem', () => {
	it('finds nothing wrong with the expected policy', () => {
		expect(servedPolicyProblem(expected, expected)).toBeUndefined();
	});

	it('fails a page served without a policy, where every load would pass for nothing', () => {
		expect(servedPolicyProblem(null, expected)).toBe(
			'The page is served without a Content-Security-Policy header.',
		);
	});

	it('fails a page served under any other policy, naming it', () => {
		const looser = "default-src 'self'; script-src 'self' 'unsafe-inline'";
		expect(servedPolicyProblem(looser, expected)).toBe(
			`The page is served under another CSP: ${looser}`,
		);
	});
});
