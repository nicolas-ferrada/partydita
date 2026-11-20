// The presets' icons, as the paths of a 24-unit square drawn with round 2-unit strokes. Eleven are
// Lucide's (https://lucide.dev), version 1.70.0, under its license in ../lucide-license.txt, which
// the chrome's icons share: its paw-print, rabbit, bird, pizza, ice-cream-cone, rocket, gamepad-2,
// music, zap, heart and drama. Lucide has no bee, so the bee is drawn here in its style.
import type { AvatarPreset } from '@partydita/protocol';

/** A circle as a path: two half turns from its left edge. */
const circle = (cx: number, cy: number, r: number): string =>
	`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** An ellipse as a path, the same way. */
const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
	`M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

export const PRESET_ICONS: Readonly<Record<AvatarPreset, readonly string[]>> = {
	paw: [
		circle(11, 4, 2),
		circle(18, 8, 2),
		circle(20, 16, 2),
		'M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z',
	],
	rabbit: [
		'M13 16a3 3 0 0 1 2.24 5',
		'M18 12h.01',
		'M18 21h-8a4 4 0 0 1-4-4 7 7 0 0 1 7-7h.2L9.6 6.4a1 1 0 1 1 2.8-2.8L15.8 7h.2c3.3 0 6 2.7 6 6v1a2 2 0 0 1-2 2h-1a3 3 0 0 0-3 3',
		'M20 8.54V4a2 2 0 1 0-4 0v3',
		'M7.612 12.524a3 3 0 1 0-1.6 4.3',
	],
	bird: [
		'M16 7h.01',
		'M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20',
		'm20 7 2 .5-2 .5',
		'M10 18v3',
		'M14 17.75V21',
		'M7 18a6 6 0 0 0 3.84-10.61',
	],
	// Seen from the side, facing left: a striped body with a sting, an eye, and two wings, each an
	// ellipse tilted 25° out.
	bee: [
		ellipse(11, 15.5, 7, 5),
		'M9 10.7v9.6',
		'M13 10.7v9.6',
		'M18 15.5h2.5',
		'M6.5 14.5h.01',
		'M6.19 7.85a2 3.5 -25 1 0 3.62-1.7a2 3.5 -25 1 0-3.62 1.7',
		'M12.19 6.15a2 3.5 25 1 0 3.62 1.7a2 3.5 25 1 0-3.62-1.7',
	],
	pizza: [
		'm12 14-1 1',
		'm13.75 18.25-1.25 1.42',
		'M17.775 5.654a15.68 15.68 0 0 0-12.121 12.12',
		'M18.8 9.3a1 1 0 0 0 2.1 7.7',
		'M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z',
	],
	icecream: [
		'm7 11 4.08 10.35a1 1 0 0 0 1.84 0L17 11',
		'M17 7A5 5 0 0 0 7 7',
		'M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4',
	],
	rocket: [
		'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5',
		'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09',
		'M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z',
		'M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05',
	],
	gamepad: [
		'M6 11h4',
		'M8 9v4',
		'M15 12h.01',
		'M18 10h.01',
		'M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z',
	],
	music: [
		'M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19',
		circle(18, 16, 3),
		circle(6, 19, 3),
	],
	bolt: [
		'M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z',
	],
	heart: [
		'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
	],
	masks: [
		'M10 11h.01',
		'M14 6h.01',
		'M18 6h.01',
		'M6.5 13.1h.01',
		'M22 5c0 9-4 12-6 12s-6-3-6-12c0-2 2-3 6-3s6 1 6 3',
		'M17.4 9.9c-.8.8-2 .8-2.8 0',
		'M10.1 7.1C9 7.2 7.7 7.7 6 8.6c-3.5 2-4.7 3.9-3.7 5.6 4.5 7.8 9.5 8.4 11.2 7.4.9-.5 1.9-2.1 1.9-4.7',
		'M9.1 16.5c.3-1.1 1.4-1.7 2.4-1.4',
	],
};
