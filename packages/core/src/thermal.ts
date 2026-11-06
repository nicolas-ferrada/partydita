// The device's thermal state: how hot it runs, as a platform that knows it reports it.

/** From cool to throttling hard, as phones' systems grade it. */
export type ThermalState = 'nominal' | 'fair' | 'serious' | 'critical';

export interface Thermal {
	/**
	 * A store's subscribe: calls `run` with the state now and whenever it changes. The state is
	 * undefined until the platform reports one, and whenever it reports one it doesn't know.
	 */
	subscribe(run: (state: ThermalState | undefined) => void): () => void;
}

/**
 * Whether the device runs hot enough to lower the quality for: from serious on, the system
 * itself slows the device down, and drawing less is what lets it cool. Unknown is not hot.
 */
export function runsHot(state: ThermalState | undefined): boolean {
	return state === 'serious' || state === 'critical';
}
