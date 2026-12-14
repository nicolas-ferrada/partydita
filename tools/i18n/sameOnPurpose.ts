// The Portuguese texts that say what English does on purpose, as the right Portuguese, by their
// file and key: a word the same in both ("Bronze"), one Brazilian players say in English ("Host",
// "Stop!"), or punctuation English and Brazilian Portuguese share where Spanish doesn't (“…”, no space
// before %). They aren't fillers, and a test fails on any that no longer says what English does.
export const SAME_ON_PURPOSE: Readonly<Record<string, readonly string[]>> = {
	'packages/core/src/i18n/pt.ts': ['profile.rank.bronze', 'member.host', 'night.final'],
	'packages/core/src/i18n/later/pt.ts': ['achievements.basta.name', 'daily.percent'],
	'games/awards/src/texts/pt.ts': ['quote'],
	'games/cambio/src/texts/pt.ts': ['speed', 'extra'],
	'games/hidden_word/src/texts/pt.ts': ['triedWord'],
	'games/impostor/src/texts/pt.ts': ['region.pe'],
	'games/rate/src/texts/pt.ts': ['result.quote'],
	'games/twenty_one/src/texts/pt.ts': ['state.twentyOne'],
};
