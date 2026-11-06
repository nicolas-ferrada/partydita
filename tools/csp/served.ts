// Whether a deployed page is served under the policy the check expects. Its loads would pass for
// nothing if the page were served under a looser policy, or under none.

/** What's wrong with the policy a page was served under, or undefined if it's the expected one. */
export function servedPolicyProblem(served: string | null, expected: string): string | undefined {
	if (served === null) return 'The page is served without a Content-Security-Policy header.';
	if (served !== expected) return `The page is served under another CSP: ${served}`;
	return undefined;
}
