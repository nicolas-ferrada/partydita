// A value the host keeps and tells: a store's subscribe and the value now, as a game or a screen
// reads it, and the host's own setter.
import type { Readable } from '@partydita/game-kit';

export interface Store<Value> extends Readable<Value> {
	/** Replaces the value, and tells it unless `same` says it's the one there. */
	set(value: Value): void;
}

export function createStore<Value>(
	initial: Value,
	same: (a: Value, b: Value) => boolean = Object.is,
): Store<Value> {
	let value = initial;
	const runs = new Set<(value: Value) => void>();
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (now: Value): void => run(now);
			runs.add(entry);
			entry(value);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return value;
		},
		set(next) {
			if (same(value, next)) return;
			value = next;
			// A subscriber may end itself or another while they're called.
			for (const run of [...runs]) run(value);
		},
	};
}
