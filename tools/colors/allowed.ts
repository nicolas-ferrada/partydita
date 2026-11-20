// The components that write a color as it is, rather than reading the theme's custom properties:
// only what a brand needs, the providers' sign-in buttons in Google's and Discord's own colors, now
// that every other component reads the theme. Nothing joins it: the raw-color test fails on a color
// written outside it, and on a file here that no longer writes one.
export const RAW_COLOR_FILES: readonly string[] = [
	'apps/client/src/LinkedAccounts.svelte',
	'apps/client/src/ProviderButton.svelte',
];
