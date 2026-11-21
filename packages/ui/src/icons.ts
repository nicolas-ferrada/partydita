// The chrome's icons: what the shell's controls draw, as the paths of a 24-unit square drawn with
// round 2-unit strokes, the design's stroke style. Each is Lucide's (https://lucide.dev), version
// 1.70.0, under its license in lucide-license.txt beside this file, named here for what it stands
// for. What a game or a screen shows as content, as a category, an achievement or an award, is
// game-kit's own.

/** A circle as a path: two half turns from its left edge. */
const circle = (cx: number, cy: number, r: number): string =>
	`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** A rectangle as a path, its corners rounded by `r`, clockwise from its top edge. */
const rect = (x: number, y: number, width: number, height: number, r: number): string => {
	const across = width - 2 * r;
	const down = height - 2 * r;
	const turn = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
	return `M${x + r} ${y}h${across}${turn(r, r)}v${down}${turn(-r, r)}h${-across}${turn(-r, -r)}v${-down}${turn(r, -r)}z`;
};

export const ICONS = {
	/** Lucide's users. */
	friends: [
		'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
		'M16 3.128a4 4 0 0 1 0 7.744',
		'M22 21v-2a4 4 0 0 0-3-3.87',
		circle(9, 7, 4),
	],
	/** Lucide's play. */
	play: ['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'],
	/** Lucide's settings. */
	gear: [
		'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
		circle(12, 12, 3),
	],
	/** Lucide's x. */
	close: ['M18 6 6 18', 'm6 6 12 12'],
	/** Lucide's chevron-left. */
	back: ['m15 18-6-6 6-6'],
	/** Lucide's chevron-right: where a row opens something. */
	chevron: ['m9 18 6-6-6-6'],
	/** Lucide's check: a picked choice's, where it has room. */
	check: ['M20 6 9 17l-5-5'],
	/** Lucide's dice-4. */
	dice: [rect(3, 3, 18, 18, 2), 'M16 8h.01', 'M8 8h.01', 'M8 16h.01', 'M16 16h.01'],
	/** Lucide's calendar. */
	calendar: ['M8 2v3', 'M16 2v3', rect(3, 3, 18, 18, 2), 'M3 9h18'],
	/** Lucide's crown. */
	crown: [
		'M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z',
		'M5 21h14',
	],
	/** Lucide's trophy. */
	trophy: [
		'M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2',
		'M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2',
		'M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3',
		'M4 22h16',
		'M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z',
		'M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3',
	],
	/** Lucide's clock. */
	clock: [circle(12, 12, 10), 'M12 6v6l4 2'],
	/** Lucide's circle-question-mark. */
	help: [circle(12, 12, 10), 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3', 'M12 17h.01'],
	/** Lucide's share. */
	share: ['M12 2v13', 'm16 6-4-4-4 4', 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8'],
	/** Lucide's copy: copying the room's link. */
	copy: [rect(8, 8, 14, 14, 2), 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'],
	/** Lucide's qr-code. */
	qr: [
		rect(3, 3, 5, 5, 1),
		rect(16, 3, 5, 5, 1),
		rect(3, 16, 5, 5, 1),
		'M21 16h-3a2 2 0 0 0-2 2v3',
		'M21 21v.01',
		'M12 7v3a2 2 0 0 1-2 2H7',
		'M3 12h.01',
		'M12 3h.01',
		'M12 16v.01',
		'M16 12h1',
		'M21 12v.01',
		'M12 21v-1',
	],
	/** Lucide's log-out. */
	leave: ['m16 17 5-5-5-5', 'M21 12H9', 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'],
	/** Lucide's eye: also the audience's. */
	eye: [
		'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
		circle(12, 12, 3),
	],
	/** Lucide's eye-off. */
	eyeOff: [
		'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49',
		'M14.084 14.158a3 3 0 0 1-4.242-4.242',
		'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
		'm2 2 20 20',
	],
	/** Lucide's volume-2. */
	speaker: [
		'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
		'M16 9a5 5 0 0 1 0 6',
		'M19.364 18.364a9 9 0 0 0 0-12.728',
	],
	/** Lucide's volume-x: the sound off. */
	speakerOff: [
		'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z',
		'M22 9l-6 6',
		'M16 9l6 6',
	],
	/** Lucide's globe. */
	globe: [circle(12, 12, 10), 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20', 'M2 12h20'],
	/** Lucide's a-large-small: the interface's size. */
	textSize: [
		'm15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16',
		'M15.697 14h5.606',
		'm2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16',
		'M3.304 13h6.392',
	],
	/** Lucide's box. */
	cube: [
		'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z',
		'm3.3 7 8.7 5 8.7-5',
		'M12 22V12',
	],
	/** Lucide's video. */
	camera: [
		'm16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5',
		rect(2, 6, 14, 12, 2),
	],
	/** Lucide's message-square. */
	message: [
		'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z',
	],
	/** Lucide's plus. */
	plus: ['M5 12h14', 'M12 5v14'],
	/** Lucide's lock: also blocking someone. */
	lock: [rect(3, 11, 18, 11, 2), 'M7 11V7a5 5 0 0 1 10 0v4'],
	/** Lucide's circle-alert: reporting someone. */
	report: [circle(12, 12, 10), 'M12 8v4', 'M12 16h.01'],
	/** Lucide's move. */
	move: ['M12 2v20', 'm15 19-3 3-3-3', 'm19 9 3 3-3 3', 'M2 12h20', 'm5 9-3 3 3 3', 'm9 5 3-3 3 3'],
	/** Lucide's rotate-cw: a newer version, and the room coming back. */
	reload: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
	/** Lucide's file-text: the terms. */
	terms: [
		'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
		'M14 2v5a1 1 0 0 0 1 1h5',
		'M10 9H8',
		'M16 13H8',
		'M16 17H8',
	],
	/** Lucide's pencil: editing what's shown. */
	edit: [
		'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
		'm15 5 4 4',
	],
	/** Lucide's info: what something means. */
	info: [circle(12, 12, 10), 'M12 16v-4', 'M12 8h.01'],
	/** Lucide's arrow-left-right: switching to another account. */
	switch: ['M8 3 4 7l4 4', 'M4 7h16', 'm16 21 4-4-4-4', 'M20 17H4'],
	/** Lucide's monitor-smartphone: every device. */
	devices: [
		'M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8',
		'M10 19v-3.96 3.15',
		'M7 19h5',
		rect(16, 12, 6, 10, 2),
	],
	/** Lucide's party-popper: one of Partydita's team coming into the room. */
	party: [
		'M5.8 11.3 2 22l10.7-3.79',
		'M4 3h.01',
		'M22 8h.01',
		'M15 2h.01',
		'M22 20h.01',
		'm22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10',
		'm22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17',
		'm11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7',
		'M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z',
	],
	/** Lucide's smile: the plaza's gestures and quick phrases. */
	smile: [circle(12, 12, 10), 'M8 14s1.5 2 4 2 4-2 4-2', 'M9 9h.01', 'M15 9h.01'],
	/** Lucide's trash-2: deleting for good. */
	trash: [
		'M10 11v6',
		'M14 11v6',
		'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
		'M3 6h18',
		'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
	],
} as const satisfies Record<string, readonly string[]>;

/** A chrome icon's name. */
export type IconName = keyof typeof ICONS;
