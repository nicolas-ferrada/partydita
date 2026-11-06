// Listeners to call with each new value, each with the function that takes it off again.

export interface Listeners<T> {
	/** Calls `listener` on every emit from now on, until the returned function is called. */
	add(listener: (value: T) => void): () => void;
	emit(value: T): void;
	/** Takes every listener off. */
	clear(): void;
}

export function createListeners<T>(): Listeners<T> {
	const listeners = new Set<(value: T) => void>();
	return {
		add(listener) {
			// Its own entry, so that adding the same function twice takes it off only once.
			const entry = (value: T): void => listener(value);
			listeners.add(entry);
			return () => {
				listeners.delete(entry);
			};
		},
		emit(value) {
			// A listener may take itself or another off while they're called.
			for (const listener of [...listeners]) listener(value);
		},
		clear() {
			listeners.clear();
		},
	};
}
