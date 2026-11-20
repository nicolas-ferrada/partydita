// The plaza's mood on its light: the sky's light and the sun dimmed, the haze darkened with them,
// and the sky turned toward night, as a dressing of the table asks. Each is a value of a light or a
// uniform, so nothing compiles again as it changes.
import * as THREE from 'three';
import type { Mood } from '../dressing/dressing';
import type { Lights } from './light';
import type { Sky } from './sky';

/** Returns what puts `mood` on the plaza's `lights` and `sky`, from how they were built. */
export function moodLight(lights: Lights, sky: Sky): (mood: Mood) => void {
	const base = {
		sky: lights.sky.intensity,
		sun: lights.sun.intensity,
		fog: lights.fog.color.clone(),
	};
	const fog = new THREE.Color();
	return (mood) => {
		lights.sky.intensity = base.sky * mood.light;
		lights.sun.intensity = base.sun * mood.light;
		lights.fog.color.copy(fog.copy(base.fog).multiplyScalar(mood.light));
		sky.setNight(mood.night);
	};
}
