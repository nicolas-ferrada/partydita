<svelte:options namespace="svg" />

<script module lang="ts">
	/**
	 * The drawing's frame, in units of which 120 make one of the avatar's own (`BODY_PROFILE`'s): the
	 * character stands on its bottom edge, in its middle.
	 */
	export const FIGURE_FRAME = { width: 120, height: 136, perUnit: 120 } as const;

	/**
	 * Its face: smiling, as the plaza's; straining, its eyes shut and its cheeks puffed; delighted, its
	 * eyes curved shut and its mouth open; or knocked out, its eyes crossed.
	 */
	export type Expression = 'happy' | 'effort' | 'joy' | 'ko';

	/** What it wears on its head: on it, off it, or that alone, as knocked off. */
	export type HatShown = 'on' | 'off' | 'only';
</script>

<script lang="ts">
	// A character drawn flat, from the front, where the 3D one can't be, for an SVG of the drawing's
	// frame to hold, a game's scene or the app's own frame: the same body, pattern and pieces on its
	// head, face and neck, and their colors, as the plaza draws, in its ink, from the plaza's own
	// colors for each name. A game may give it a face of its own, and draw what it wears on its head
	// apart. It's only a picture: whoever shows it names it.
	import type { Character } from '@partydita/protocol';
	import { ACCENT_COLORS, BODY_COLORS, PIECE_COLORS } from '@partydita/ui/characterColors';
	import { INK } from '@partydita/ui/plazaPalette';

	let {
		character,
		expression = 'happy',
		hat = 'on',
	}: {
		character: Character;
		/** Its face, smiling when left out. */
		expression?: Expression;
		/** What it draws of what it wears on its head, on it when left out. */
		hat?: HatShown;
	} = $props();

	// The body's own clip, apart from any other drawing's on the page, for a pattern on it.
	const uid = $props.id();
	const clip = `${uid}-body`;

	const body = $derived(BODY_COLORS[character.body]);
	const accent = $derived(ACCENT_COLORS[character.accent]);
	// The body's outline, which its pattern keeps within.
	const BODY =
		'M60 124.4C80 124.4 97.4 112 97.4 90.8C97.4 66 82 42.6 60 42.6C38 42.6 22.6 66 22.6 90.8C22.6 112 40 124.4 60 124.4Z';
	// The eyes' middles across, and the cheeks'.
	const EYES = [46.2, 73.8] as const;
	// The plaza's own white, as on the eyes and their light.
	const WHITE = ACCENT_COLORS.white;
	// The plaza's own bright colors, as on the cheeks, a hat's band, a flower's heart, a crown's gems
	// and the pieces' trims.
	const {
		pink: PINK,
		yellow: YELLOW,
		mint: MINT,
		sky: SKY,
		lilac: LILAC,
		teal: TEAL,
	} = BODY_COLORS;
	const GEMS = [
		{ x: 48, color: PINK },
		{ x: 60, color: YELLOW },
		{ x: 72, color: MINT },
	] as const;
	// The crown of flowers' six, from the left: the accent's, then a white one and a lilac one.
	const FLOWERS = [
		{ x: 30, y: 60, color: null },
		{ x: 41, y: 50.5, color: WHITE },
		{ x: 53.5, y: 46, color: LILAC },
		{ x: 66.5, y: 46, color: null },
		{ x: 79, y: 50.5, color: WHITE },
		{ x: 90, y: 60, color: LILAC },
	] as const;
	// The laurels' leaves on each side, from the temple up to the crown, turned along their stem.
	const LEAVES = [
		{ dx: 28.5, y: 63, turn: 70 },
		{ dx: 25, y: 55, turn: 55 },
		{ dx: 19, y: 49, turn: 38 },
		{ dx: 11.5, y: 45, turn: 20 },
	] as const;
	// The polka dots, some of them cut by the body's outline as it turns away.
	const DOTS = [
		{ x: 32, y: 104 },
		{ x: 45, y: 112 },
		{ x: 58, y: 104 },
		{ x: 71, y: 113 },
		{ x: 85, y: 104 },
		{ x: 38, y: 121 },
		{ x: 62, y: 121 },
		{ x: 84, y: 117 },
	] as const;
	// The bandana's white dots.
	const SPECKS = [
		{ x: 52, y: 106 },
		{ x: 68, y: 106 },
		{ x: 60, y: 113 },
		{ x: 60, y: 104 },
	] as const;
	// The eyes of every face but the smile's, a stroke of the ink for each of `EYES`: shut as two
	// arrowheads, curved shut, or crossed.
	const EYE_STROKES: Readonly<Record<Exclude<Expression, 'happy'>, readonly [string, string]>> = {
		effort: ['M38 70L53 77L38 84', 'M82 70L67 77L82 84'],
		joy: ['M37 80Q46.2 68 55.4 80', 'M64.6 80Q73.8 68 83 80'],
		ko: ['M39 70L53 84M53 70L39 84', 'M67 70L81 84M81 70L67 84'],
	};
	// The cheeks of each face, puffed with effort: a knock-out has none.
	const CHEEKS: Readonly<Record<Expression, { rx: number; ry: number; opacity: number } | null>> = {
		happy: { rx: 6.5, ry: 3.8, opacity: 0.55 },
		effort: { rx: 9, ry: 6, opacity: 0.8 },
		joy: { rx: 6.5, ry: 3.8, opacity: 0.55 },
		ko: null,
	};
	const cheeks = $derived(CHEEKS[expression]);
	// A heart round each eye, from its point at the bottom.
	const heart = (x: number): string =>
		`M${x} 87C${x - 13.2} 78 ${x - 12.2} 64 ${x - 5.2} 64C${x - 1.7} 64 ${x} 67 ${x} 69C${x} 67 ${x + 1.8} 64 ${x + 5.2} 64C${x + 12.2} 64 ${x + 13.2} 78 ${x} 87Z`;
</script>

{#snippet strokes(paths: readonly string[])}
	{#each paths as d (d)}
		<path {d} fill="none" stroke-width="3.5" stroke-linecap="round" />
	{/each}
{/snippet}

<g stroke={INK} stroke-linejoin="round">
	{#if hat !== 'only'}
		{@render figure()}
	{/if}
	{#if hat !== 'off'}
		{@render headPiece()}
	{/if}
	{#if hat !== 'only'}
		{@render facePiece()}
	{/if}
</g>

{#snippet figure()}
	<!-- The feet, in a shade of the body, and the arms, behind it. -->
	{#each [44.4, 75.6] as x (x)}
		<ellipse cx={x} cy="126" rx="12" ry="7" fill={body} stroke-width="2.5" />
		<ellipse cx={x} cy="126" rx="12" ry="7" fill={INK} fill-opacity="0.28" stroke="none" />
	{/each}
	{#each [-1, 1] as side (side)}
		<ellipse
			cx={60 + side * 37}
			cy="94"
			rx="7"
			ry="13"
			fill={body}
			stroke-width="2.5"
			transform="rotate({side * -24} {60 + side * 37} 94)"
		/>
	{/each}
	<path d={BODY} fill={body} stroke-width="3" />
	<!-- The pattern, the body's own: a lighter belly, or stripes or dots within its outline. -->
	{#if character.pattern === 'belly'}
		<ellipse cx="60" cy="108" rx="24" ry="13" fill={WHITE} fill-opacity="0.45" stroke="none" />
	{:else if character.pattern === 'stripes' || character.pattern === 'dots'}
		<defs>
			<clipPath id={clip}><path d={BODY} /></clipPath>
		</defs>
		<g clip-path="url(#{clip})" fill={accent} stroke="none">
			{#if character.pattern === 'stripes'}
				{#each [99, 109, 119] as y (y)}
					<rect x="0" {y} width="120" height="5" />
				{/each}
			{:else}
				{#each DOTS as { x, y } (`${x} ${y}`)}
					<circle cx={x} cy={y} r="3.4" />
				{/each}
			{/if}
		</g>
		<path d={BODY} fill="none" stroke-width="3" />
	{/if}
	{#if character.neck === 'scarf'}
		<rect
			x="69.6"
			y="103"
			width="12"
			height="28"
			rx="3"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(-11 75.6 117)"
		/>
		<rect x="23" y="97" width="74" height="14" rx="7" fill={accent} stroke-width="2.5" />
	{/if}
	<!-- The face: smiling, the eyes' whites and pupils, with a glint, the cheeks and a smile; or the
	     game's, its eyes, cheeks and mouth. -->
	{#if expression === 'happy'}
		{#each EYES as x (x)}
			<ellipse cx={x} cy="76.4" rx="11" ry="13" fill={WHITE} stroke-width="2.5" />
			<circle cx={x} cy="77.6" r="7" fill={INK} stroke="none" />
			<circle cx={x - 2.4} cy="73" r="2.4" fill={WHITE} stroke="none" />
		{/each}
	{:else}
		{@render strokes(EYE_STROKES[expression])}
	{/if}
	{#if cheeks !== null}
		{#each EYES as x (x)}
			<ellipse
				cx={x < 60 ? 34.2 : 85.8}
				cy="92"
				rx={cheeks.rx}
				ry={cheeks.ry}
				fill={PINK}
				fill-opacity={cheeks.opacity}
				stroke="none"
			/>
		{/each}
	{/if}
	{#if expression === 'happy'}
		<path d="M53.8 89Q60 96 66.2 89" fill="none" stroke-width="2.6" stroke-linecap="round" />
	{:else if expression === 'effort'}
		<path d="M54 93H66" fill="none" stroke-width="3" stroke-linecap="round" />
	{:else if expression === 'joy'}
		<path d="M50 88Q60 104 70 88Z" fill={INK} stroke-width="2" />
	{:else}
		<path
			d="M49 94Q54.5 89 60 94Q65.5 99 71 94"
			fill="none"
			stroke-width="2.6"
			stroke-linecap="round"
		/>
	{/if}

	{#if character.neck === 'bandana'}
		<path d="M38 100Q60 107 82 100L60 122Z" fill={accent} stroke-width="2.5" />
		{#each SPECKS as { x, y } (`${x} ${y}`)}
			<circle cx={x} cy={y} r="1.8" fill={WHITE} stroke="none" />
		{/each}
	{:else if character.neck === 'poncho'}
		{@const [upper, lower] = PIECE_COLORS.ponchoStripes}
		<path d="M24 100Q60 93 96 100L101 117Q60 129 19 117Z" fill={accent} stroke-width="2.5" />
		<path d="M22.2 106Q60 99 97.8 106" fill="none" stroke={upper} stroke-width="3.5" />
		<path d="M20.8 111.5Q60 104.5 99.2 111.5" fill="none" stroke={lower} stroke-width="3.5" />
		<path
			d="M24 120V125M32 122V127M40 123.5V128.5M48 124.5V129.5M56 125V130M64 125V130M72 124.5V129.5M80 123.5V128.5M88 122V127M96 120V125"
			fill="none"
			stroke={accent}
			stroke-width="2.5"
			stroke-linecap="round"
		/>
	{:else if character.neck === 'medal'}
		<path
			d="M46 98L56 112L60 108L64 112L74 98L68 98L60 106L52 98Z"
			fill={PIECE_COLORS.ribbon}
			stroke-width="2"
		/>
		<circle cx="60" cy="116" r="8.5" fill={PIECE_COLORS.medal} stroke-width="2.2" />
		<path
			d="M60 111L61.6 114.4L65.3 114.8L62.5 117.3L63.3 121L60 119.1L56.7 121L57.5 117.3L54.7 114.8L58.4 114.4Z"
			fill={PIECE_COLORS.medalStar}
			stroke="none"
		/>
	{/if}
{/snippet}

{#snippet headPiece()}
	{#if character.accessory === 'beanie'}
		<path d="M27.4 62A32.6 34.3 0 0 1 92.6 62Z" fill={accent} stroke-width="2.5" />
		<rect x="26.5" y="55" width="67" height="12" rx="6" fill={accent} stroke-width="2.5" />
		<rect
			x="26.5"
			y="55"
			width="67"
			height="12"
			rx="6"
			fill={INK}
			fill-opacity="0.15"
			stroke="none"
		/>
		<circle cx="60" cy="27" r="9" fill={accent} stroke-width="2.5" />
		<circle cx="60" cy="27" r="9" fill={WHITE} fill-opacity="0.4" stroke="none" />
	{:else if character.accessory === 'cap'}
		<path d="M27.6 62A32.4 32.4 0 0 1 92.4 62Z" fill={accent} stroke-width="2.5" />
		<ellipse cx="60" cy="63" rx="26" ry="6" fill={accent} stroke-width="2.5" />
		<ellipse cx="60" cy="63" rx="26" ry="6" fill={INK} fill-opacity="0.12" stroke="none" />
		<circle cx="60" cy="29.6" r="3.6" fill={accent} stroke-width="2" />
	{:else if character.accessory === 'tophat'}
		<g transform="rotate(-8 60 128)">
			<rect x="36.5" y="10.4" width="47" height="42" rx="2" fill={accent} stroke-width="2.5" />
			<rect x="35.4" y="41" width="49.2" height="8.4" fill={PINK} stroke-width="2" />
			<rect x="24" y="50.6" width="72" height="5" rx="2.5" fill={accent} stroke-width="2.5" />
			<rect
				x="24"
				y="50.6"
				width="72"
				height="5"
				rx="2.5"
				fill={INK}
				fill-opacity="0.1"
				stroke="none"
			/>
		</g>
	{:else if character.accessory === 'straw'}
		<ellipse cx="60" cy="54" rx="52.8" ry="7" fill={accent} stroke-width="2.5" />
		<path d="M34.8 54A25.2 26.5 0 0 1 85.2 54Z" fill={accent} stroke-width="2.5" />
		<path d="M34.8 54A25.2 26.5 0 0 1 85.2 54Z" fill={WHITE} fill-opacity="0.08" stroke="none" />
		<rect x="35.2" y="45.4" width="49.6" height="6.4" fill={PINK} stroke-width="2" />
	{:else if character.accessory === 'headphones'}
		<path
			d="M22.2 74A37.8 37.8 0 0 1 97.8 74"
			fill="none"
			stroke-width="10"
			stroke-linecap="round"
		/>
		<path
			d="M22.2 74A37.8 37.8 0 0 1 97.8 74"
			fill="none"
			stroke={accent}
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		{#each [21.6, 98.4] as x (x)}
			<rect x={x - 6} y="62.6" width="12" height="23" rx="5" fill={accent} stroke-width="2.5" />
		{/each}
	{:else if character.accessory === 'bow'}
		<ellipse
			cx="70.8"
			cy="48.8"
			rx="12"
			ry="7.8"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(-28.6 70.8 48.8)"
		/>
		<ellipse
			cx="88.8"
			cy="53.6"
			rx="12"
			ry="7.8"
			fill={accent}
			stroke-width="2.5"
			transform="rotate(28.6 88.8 53.6)"
		/>
		<circle cx="79.8" cy="51.2" r="4.8" fill={accent} stroke-width="2" />
		<circle cx="79.8" cy="51.2" r="4.8" fill={INK} fill-opacity="0.12" stroke="none" />
	{:else if character.accessory === 'flower'}
		{#each [0, 1, 2, 3, 4] as i (i)}
			<circle
				cx={37.2 + Math.cos((i / 5) * Math.PI * 2) * 6.6}
				cy={56 - Math.sin((i / 5) * Math.PI * 2) * 6.6}
				r="5.4"
				fill={accent}
				stroke-width="2"
			/>
		{/each}
		<circle cx="37.2" cy="56" r="4.2" fill={YELLOW} stroke-width="2" />
	{:else if character.accessory === 'crown'}
		<path
			d="M41.4 45.8L39.6 30.2L46 18L52.5 30.2L60 16L67.5 30.2L74 18L80.4 30.2L78.6 45.8Z"
			fill={accent}
			stroke-width="2.5"
		/>
		{#each GEMS as gem (gem.x)}
			<circle cx={gem.x} cy="38" r="2.8" fill={gem.color} stroke-width="1.5" />
		{/each}
	{:else if character.accessory === 'party'}
		<path d="M42 48L60.5 14L79 48Q60.5 53 42 48Z" fill={accent} stroke-width="2.5" />
		<circle cx="53" cy="39.1" r="3" fill={PINK} stroke="none" />
		<circle cx="65" cy="31" r="3" fill={YELLOW} stroke="none" />
		<circle cx="69" cy="43.1" r="3" fill={YELLOW} stroke="none" />
		<circle cx="59" cy="24.5" r="2.4" fill={WHITE} stroke="none" />
		<circle cx="60.5" cy="14" r="5" fill={YELLOW} stroke-width="2.2" />
	{:else if character.accessory === 'cat'}
		<path d="M29 61L33 27L53 46Z" fill={accent} stroke-width="2.5" />
		<path d="M34.5 50L36 35L45.5 44.5Z" fill={PIECE_COLORS.catEar} stroke="none" />
		<path d="M91 61L87 27L67 46Z" fill={accent} stroke-width="2.5" />
		<path d="M85.5 50L84 35L74.5 44.5Z" fill={PIECE_COLORS.catEar} stroke="none" />
	{:else if character.accessory === 'chullo'}
		<path d="M26.5 60L25.5 84Q29.5 90 34 84L35 60Z" fill={accent} stroke-width="2.5" />
		<path d="M93.5 60L94.5 84Q90.5 90 86 84L85 60Z" fill={accent} stroke-width="2.5" />
		<path d="M29.8 87V97M90.2 87V97" fill="none" stroke-width="2" />
		<circle cx="29.8" cy="100" r="3.5" fill={YELLOW} stroke-width="2" />
		<circle cx="90.2" cy="100" r="3.5" fill={YELLOW} stroke-width="2" />
		<path d="M27.4 63A32.6 35 0 0 1 92.6 63Z" fill={accent} stroke-width="2.5" />
		<path
			d="M31 55L37 49L43 55L49 49L55 55L61 49L67 55L73 49L79 55L85 49L89 53"
			fill="none"
			stroke={WHITE}
			stroke-width="3"
		/>
		<path
			d="M37 41L42.5 37L48 41L54 37L60 41L66 37L72 41L77.5 37L83 41"
			fill="none"
			stroke={YELLOW}
			stroke-width="3"
		/>
		<circle cx="60" cy="25" r="7" fill={MINT} stroke-width="2.5" />
	{:else if character.accessory === 'flowers'}
		<path d="M28 63Q60 33 92 63" fill="none" stroke-width="7" stroke-linecap="round" />
		<path
			d="M28 63Q60 33 92 63"
			fill="none"
			stroke={TEAL}
			stroke-width="3.5"
			stroke-linecap="round"
		/>
		{#each FLOWERS as flower (flower.x)}
			<circle cx={flower.x} cy={flower.y} r="6" fill={flower.color ?? accent} stroke-width="2" />
			<circle cx={flower.x} cy={flower.y} r="2.3" fill={YELLOW} stroke="none" />
		{/each}
	{:else if character.accessory === 'vueltiao'}
		<ellipse cx="60" cy="53" rx="50" ry="8" fill={PIECE_COLORS.cane} stroke-width="2.5" />
		<ellipse cx="60" cy="53" rx="42" ry="6.2" fill="none" stroke-width="2" />
		<ellipse cx="60" cy="53" rx="34" ry="4.8" fill="none" stroke-width="2" />
		<path
			d="M41 52L44 22Q60 18 76 22L79 52Q60 56 41 52Z"
			fill={PIECE_COLORS.cane}
			stroke-width="2.5"
		/>
		<path
			d="M43.2 30L46 34L49 30L52 34L55 30L58 34L61 30L64 34L67 30L70 34L73 30L76.6 34"
			fill="none"
			stroke-width="1.8"
		/>
		<path d="M42.6 39H77.4" fill="none" stroke-width="2.2" />
		<path
			d="M41.9 45L45 49L48 45L51 49L54 45L57 49L60 45L63 49L66 45L69 49L72 45L75 49L78.1 45"
			fill="none"
			stroke-width="1.8"
		/>
	{:else if character.accessory === 'pinata'}
		<ellipse cx="60" cy="46" rx="16" ry="4" fill={LILAC} stroke-width="2" />
		<path d="M51 29L60 9L69 29Z" fill={YELLOW} stroke-width="2.2" />
		<path d="M50 27L25 20L47 41Z" fill={SKY} stroke-width="2.2" />
		<path d="M70 27L95 20L73 41Z" fill={MINT} stroke-width="2.2" />
		<circle cx="60" cy="33.5" r="14" fill={accent} stroke-width="2.5" />
		<path d="M46.6 29.5Q60 25.5 73.4 29.5" fill="none" stroke={WHITE} stroke-width="2.6" />
		<path d="M46.5 37Q60 33 73.5 37" fill="none" stroke={YELLOW} stroke-width="2.6" />
		<g fill="none" stroke-width="2.4" stroke-linecap="round">
			<path d="M60 9L57 5M60 9L63 5" stroke={PINK} />
			<path d="M25 20L19 17M25 20L19.5 23.5" stroke={YELLOW} />
			<path d="M95 20L101 17M95 20L100.5 23.5" stroke={PINK} />
		</g>
	{:else if character.accessory === 'detective'}
		<path d="M28 62A32 34 0 0 1 92 62Z" fill={PIECE_COLORS.tweed} stroke-width="2.5" />
		<path
			d="M40 37V61M52 30V61M68 30V61M80 37V61M30.5 50H89.5M36.5 40H83.5"
			fill="none"
			stroke-width="1.6"
			stroke-opacity="0.3"
		/>
		<path d="M28 62A32 34 0 0 1 92 62Z" fill="none" stroke-width="2.5" />
		<!-- The peak and the knot on top, a shade darker. -->
		<path d="M34 61Q60 73 86 61Q60 66 34 61Z" fill={PIECE_COLORS.tweed} stroke-width="2.2" />
		<path d="M34 61Q60 73 86 61Q60 66 34 61Z" fill={INK} fill-opacity="0.15" stroke="none" />
		{#each [55.5, 64.5] as x (x)}
			<circle cx={x} cy="27.5" r="3.6" fill={PIECE_COLORS.tweed} stroke-width="1.8" />
			<circle cx={x} cy="27.5" r="3.6" fill={INK} fill-opacity="0.15" stroke="none" />
		{/each}
	{:else if character.accessory === 'wizard'}
		<ellipse cx="60" cy="54" rx="40" ry="6.5" fill={PIECE_COLORS.wizard} stroke-width="2.5" />
		<path
			d="M38 53Q48 39.8 52 22.3Q55 11.7 72 10Q64 18.8 68 29.3Q74 43.3 82 53Q60 58 38 53Z"
			fill={PIECE_COLORS.wizard}
			stroke-width="2.5"
		/>
		<path d="M40 50Q60 55 80 50" fill="none" stroke={accent} stroke-width="3" />
		<path
			d="M58 32.6L60 27.6L62 32.6L67 34.6L62 36.6L60 41.6L58 36.6L53 34.6ZM69 42.3L70.5 38.8L72 42.3L75.5 43.8L72 45.3L70.5 48.8L69 45.3L65.5 43.8Z"
			fill={YELLOW}
			stroke="none"
		/>
	{:else if character.accessory === 'grad'}
		<path d="M40 44V56Q60 63 80 56V44" fill={accent} stroke-width="2.5" />
		<path d="M40 44V56Q60 63 80 56V44" fill={INK} fill-opacity="0.12" stroke="none" />
		<path d="M22 38L60 26L98 38L60 50Z" fill={accent} stroke-width="2.5" />
		<path d="M60 38L88 42V58" fill="none" stroke={YELLOW} stroke-width="2.5" />
		<path d="M85 58L88 68L91 58Z" fill={YELLOW} stroke-width="1.8" />
		<circle cx="60" cy="38" r="2.6" fill={YELLOW} stroke-width="1.5" />
	{:else if character.accessory === 'laurel'}
		<path d="M31 68Q33 52 55 43M89 68Q87 52 65 43" fill="none" stroke={accent} stroke-width="2.5" />
		<path
			d="M31 68Q33 52 55 43M89 68Q87 52 65 43"
			fill="none"
			stroke-opacity="0.3"
			stroke-width="2.5"
		/>
		{#each [-1, 1] as side (side)}
			{#each LEAVES as leaf (leaf.dx)}
				<ellipse
					cx={60 + side * leaf.dx}
					cy={leaf.y}
					rx="6.5"
					ry="3.2"
					fill={accent}
					stroke-width="2"
					transform="rotate({side * leaf.turn} {60 + side * leaf.dx} {leaf.y})"
				/>
			{/each}
		{/each}
	{:else if character.accessory === 'santa'}
		<path
			d="M30 57C34 34 52 20 70 22C84 24 94 34 97 46C90 40 82 38 78 42C84 46 88 52 90 57Z"
			fill={PIECE_COLORS.holiday}
			stroke-width="2.5"
		/>
		<rect x="26" y="52" width="68" height="11" rx="5.5" fill={WHITE} stroke-width="2.5" />
		<circle cx="97" cy="47" r="6" fill={WHITE} stroke-width="2.2" />
	{/if}
{/snippet}

{#snippet facePiece()}
	{#if character.face === 'glasses'}
		{#each EYES as x (x)}
			<circle cx={x} cy="76.4" r="13.5" fill="none" stroke-width="6" />
			<circle cx={x} cy="76.4" r="13.5" fill="none" stroke={accent} stroke-width="3" />
		{/each}
		<path d="M59.4 75.4H60.6" fill="none" stroke-width="6" />
		<path d="M58.5 75.4H61.5" fill="none" stroke={accent} stroke-width="3" />
	{:else if character.face === 'nose'}
		<circle cx="60" cy="84" r="6.2" fill={PIECE_COLORS.nose} stroke-width="2.2" />
		<circle cx="58" cy="82" r="1.8" fill={WHITE} stroke="none" />
	{:else if character.face === 'hearts'}
		{#each EYES as x (x)}
			<path d={heart(x)} fill="none" stroke-width="6" />
			<path d={heart(x)} fill={accent} fill-opacity="0.35" stroke={accent} stroke-width="3" />
		{/each}
		<path d="M58.5 70H61.5" fill="none" stroke-width="6" />
		<path d="M58 70H62" fill="none" stroke={accent} stroke-width="3" />
	{:else if character.face === 'mustache'}
		<path
			d="M60 87.5C56 83 49 82 45 85C42 87 39 87 37 85C39 91 46 93 52 91C56 90 58 89 60 88.5C62 89 64 90 68 91C74 93 81 91 83 85C81 87 78 87 75 85C71 82 64 83 60 87.5Z"
			fill={PIECE_COLORS.mustache}
			stroke-width="2"
		/>
	{:else if character.face === 'mask'}
		<!-- Over the eyes, which show through its holes smaller, and the accent's dots at its temples:
		     the face's own eyes, where it isn't smiling, as they would show through. -->
		<path
			d="M23 72C26 62 38 61 47 63C54 64.5 58 67 60 70C62 67 66 64.5 73 63C82 61 94 62 97 72C98 82 90 88 80 87C72 86.5 66 82 60 78C54 82 48 86.5 40 87C30 88 22 82 23 72Z"
			fill={PIECE_COLORS.mask}
			stroke-width="2.5"
		/>
		{#each EYES as x, i (x)}
			<ellipse cx={x} cy="75.5" rx="8.5" ry="8.8" fill={WHITE} stroke-width="2" />
			{#if expression === 'happy'}
				<circle cx={x} cy="76.5" r="5.6" fill={INK} stroke="none" />
				<circle cx={x - 1.9} cy="73.4" r="1.9" fill={WHITE} stroke="none" />
			{:else}
				<g transform="translate({x} 75.5) scale(0.7) translate({-x} -77)">
					{@render strokes([EYE_STROKES[expression][i] ?? ''])}
				</g>
			{/if}
		{/each}
		{#each [29, 91] as x (x)}
			<circle cx={x} cy="70" r="1.8" fill={accent} stroke="none" />
		{/each}
	{/if}
{/snippet}
