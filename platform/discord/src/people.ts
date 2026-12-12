// How many people have the Activity open, as Discord's SDK lists its instance's participants, kept
// for whoever follows it.
import type { ActivityPeople } from '@partydita/core';

/**
 * How many people a list the SDK sends holds, each once by their id, or undefined for anything that
 * isn't a list. An entry without an id counts for nobody.
 */
export function countOf(participants: unknown): number | undefined {
	if (!Array.isArray(participants)) return undefined;
	const ids = new Set<string>();
	for (const participant of participants as unknown[]) {
		if (typeof participant !== 'object' || participant === null || !('id' in participant)) continue;
		if (typeof participant.id === 'string') ids.add(participant.id);
	}
	return ids.size;
}

export interface PeopleReports {
	readonly people: ActivityPeople;
	/** Takes each list the SDK sends, and tells followers whenever the count changes. */
	report(participants: unknown): void;
}

export function createPeopleReports(): PeopleReports {
	let count: number | undefined;
	const runs = new Set<(count: number) => void>();
	return {
		people: {
			follow(run) {
				// Its own entry, so that following with the same function twice ends only one of them.
				const entry = (value: number): void => run(value);
				runs.add(entry);
				if (count !== undefined) entry(count);
				return () => {
					runs.delete(entry);
				};
			},
		},
		report(participants) {
			const next = countOf(participants);
			if (next === undefined || next === count) return;
			count = next;
			// A follower may end itself or another while they're called.
			for (const run of [...runs]) run(next);
		},
	};
}
