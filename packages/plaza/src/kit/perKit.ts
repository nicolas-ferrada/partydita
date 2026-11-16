// Something made once for each kit a scene is built with, such as a drawing every seat's prop
// shares: a dressing of the table is built with a kit of its own, so it's made again for the next
// one, and goes with it.
import type { SceneKit } from '../sceneKit';

/** `make`'s result, made the first time it's asked for with each kit. */
export function perKit<T>(make: (kit: SceneKit) => T): (kit: SceneKit) => T {
	const made = new WeakMap<SceneKit, T>();
	return (kit) => {
		if (made.has(kit)) return made.get(kit) as T;
		const value = make(kit);
		made.set(kit, value);
		return value;
	};
}
