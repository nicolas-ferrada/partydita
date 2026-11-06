// A capability that a platform either offers or says it doesn't: never left undefined.

/** What a platform answers for a capability it doesn't offer. */
export interface Unavailable {
	readonly available: false;
}

export const UNAVAILABLE: Unavailable = Object.freeze({ available: false });

/** A capability: its members when the platform offers it, or `{ available: false }`. */
export type Capability<T extends object> = (T & { readonly available: true }) | Unavailable;
