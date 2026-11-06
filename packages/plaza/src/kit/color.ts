// Darker and lighter versions of a color: toward the ink, or toward white.
import { Color } from 'three';
import { INK } from './palette';

/** The color `t` of the way to the ink, as a hex string. */
export function shade(hex: string, t: number): string {
	return `#${new Color(hex).lerp(new Color(INK), t).getHexString()}`;
}

/** The color `t` of the way to white, as a hex string. */
export function tint(hex: string, t: number): string {
	return `#${new Color(hex).lerp(new Color('#ffffff'), t).getHexString()}`;
}
