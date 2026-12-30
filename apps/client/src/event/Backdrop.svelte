<script lang="ts">
	// What's behind an event's screens, over the theme's sky: the night coming down from its top and
	// its bokeh; a string of lights across the top, and, where people gather, the plaza at the foot,
	// its houses lit and its ground, for the characters to stand on. Only a picture, which takes no
	// press, and which holds still with less motion.
	import { LIGHT_COLORS, lights } from './lights';

	let {
		wide = false,
		strung = true,
		plaza = false,
		rows = 1,
	}: {
		/** For the big screen rather than a phone. */
		wide?: boolean;
		/** The string of lights shows. */
		strung?: boolean;
		/** The plaza shows. */
		plaza?: boolean;
		/** How many rows of people stand in it, which its ground reaches up behind. */
		rows?: number;
	} = $props();

	const frame = $derived(wide ? { width: 1600, height: 170 } : { width: 360, height: 84 });
	const string = $derived(wide ? lights(1600, [84, 62, 84], 8) : lights(360, [40, 34], 5));
	const colors = Array.from({ length: LIGHT_COLORS }, (_, i) => i);
	const uid = $props.id();

	// The plaza's houses, from the left: where each starts, its width, its height, and its roof's kind.
	const HOUSES = [
		{ x: -10, width: 150, height: 92, roof: 'flat' },
		{ x: 140, width: 120, height: 118, roof: 'gable' },
		{ x: 260, width: 170, height: 84, roof: 'flat' },
		{ x: 430, width: 110, height: 126, roof: 'flat' },
		{ x: 540, width: 130, height: 96, roof: 'gable' },
		{ x: 910, width: 140, height: 104, roof: 'gable' },
		{ x: 1050, width: 160, height: 80, roof: 'flat' },
		{ x: 1210, width: 120, height: 122, roof: 'flat' },
		{ x: 1330, width: 150, height: 94, roof: 'gable' },
		{ x: 1480, width: 140, height: 114, roof: 'flat' },
	] as const;
	const FOOT = 196;
	const TREES = [
		{ x: 262, r: 27 },
		{ x: 676, r: 32 },
		{ x: 902, r: 30 },
		{ x: 1332, r: 28 },
	] as const;

	/** A house's outline, its foot under the ground's edge. */
	function outline({ x, width, height, roof }: (typeof HOUSES)[number]): string {
		const top = FOOT - height;
		const crown =
			roof === 'gable'
				? `L${x - 6} ${top}L${x + width / 2} ${top - 30}L${x + width + 6} ${top}`
				: `V${top}H${x - 5}V${top - 9}H${x + width + 5}V${top}H${x + width}`;
		return `M${x} ${FOOT + 20}${crown}L${x + width} ${FOOT + 20}Z`;
	}

	/** Its windows, in rows of the ones that fit, a few of them dark. */
	const windows = HOUSES.flatMap(({ x, width, height }, house) => {
		const across = Math.floor((width - 20) / 34);
		const down = Math.floor((height - 26) / 38);
		const gap = (width - across * 15) / (across + 1);
		return Array.from({ length: across * down }, (_, i) => ({
			x: x + gap + (i % across) * (15 + gap),
			y: FOOT - height + 18 + Math.floor(i / across) * 38,
			lit: (house * 5 + i * 3) % 7 > 1,
		}));
	});
</script>

<div class={['backdrop', { wide }]} style:--rows={rows} aria-hidden="true">
	<div class="night"></div>
	<div class="bokeh"><span></span><span></span><span></span><span></span><span></span></div>
	<svg
		class={['plaza', { away: !plaza }]}
		viewBox="0 0 1600 260"
		preserveAspectRatio="xMidYMax slice"
	>
		<g class="houses">
			{#each HOUSES as house (house.x)}<path d={outline(house)} />{/each}
			<!-- The church, in the middle. -->
			<path d="M690 216V96H704V58L730 24L756 58V96H824V58L850 24L876 58V96H890V216Z" />
			<path d="M756 96Q790 52 824 96Z" />
		</g>
		<g class="lit">
			{#each windows as { x, y, lit } (`${x} ${y}`)}
				<path
					class={{ dark: !lit }}
					d="M{x} {y + 21}V{y + 7}Q{x + 7.5} {y - 3} {x + 15} {y + 7}V{y + 21}Z"
				/>
			{/each}
			<path d="M722 82V68Q730 58 738 68V82Z" />
			<path d="M842 82V68Q850 58 858 68V82Z" />
			<circle cx="790" cy="116" r="12" />
			<path d="M774 200V164Q790 142 806 164V200Z" />
		</g>
		<g class="trees">
			{#each TREES as { x, r } (x)}
				<path d="M{x - 4} 210V{196 - r}H{x + 4}V210Z" />
				<circle cx={x} cy={176 - r / 2} {r} />
				<circle cx={x - r * 0.7} cy={184 - r / 3} r={r * 0.7} />
				<circle cx={x + r * 0.7} cy={184 - r / 3} r={r * 0.7} />
			{/each}
		</g>
		<path class="ground" d="M0 206Q400 188 800 192T1600 206V261H0Z" />
	</svg>
	<div class={['floor', { away: !plaza }]}></div>
	<svg
		class={['lights', { away: !strung }]}
		viewBox="0 0 {frame.width} {frame.height}"
		preserveAspectRatio="xMidYMin slice"
	>
		<defs>
			{#each colors as color (color)}
				<radialGradient id="{uid}-{color}" class="glow-{color}">
					<stop offset="0" stop-opacity="0.6" />
					<stop offset="0.4" stop-opacity="0.2" />
					<stop offset="1" stop-opacity="0" />
				</radialGradient>
			{/each}
		</defs>
		<path class="wire" d={string.wire} />
		{#each string.bulbs as { x, y, color }, i (i)}
			{@const size = wide ? 1.55 : 0.8}
			<g transform="translate({x} {y}) scale({size})">
				<circle class="glow" cy="11" r="26" fill="url(#{uid}-{color})" />
				<rect class="socket" x="-2.6" y="-1" width="5.2" height="6" rx="1.4" />
				<path
					class="bulb glow-{color}"
					d="M-2.4 5C-6.6 8.4 -6.4 17.6 0 17.6C6.4 17.6 6.6 8.4 2.4 5Z"
				/>
			</g>
		{/each}
	</svg>
</div>

<style>
	.backdrop,
	.night,
	.bokeh {
		position: absolute;
		inset: 0;
	}

	/* Under everything on the page, over its root's own sky. */
	.backdrop {
		position: fixed;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
	}

	.night {
		background: linear-gradient(
			rgb(var(--ui-prop-ink-rgb) / 62%),
			rgb(var(--ui-prop-ink-rgb) / 22%) 55%,
			rgb(var(--ui-accent-pink-rgb) / 14%)
		);
	}

	.bokeh span {
		position: absolute;
		width: calc(44vmin / var(--ui-scale));
		aspect-ratio: 1;
		background: radial-gradient(closest-side, var(--color) 55%, transparent);
		opacity: calc(var(--ui-bokeh-strength) * 2.4);
		animation: drift 19s ease-in-out infinite alternate;
	}

	.bokeh span:nth-child(1) {
		--color: var(--ui-bokeh-2);
		top: 14%;
		left: -6%;
	}

	.bokeh span:nth-child(2) {
		--color: var(--ui-bokeh-4);
		top: 8%;
		left: 58%;
		transform: scale(0.55);
		animation-name: drift-small;
		animation-duration: 23s;
	}

	.bokeh span:nth-child(3) {
		--color: var(--ui-bokeh-1);
		top: 46%;
		left: 82%;
		animation-duration: 25s;
		animation-delay: -8s;
	}

	.bokeh span:nth-child(4) {
		--color: var(--ui-bokeh-3);
		top: 58%;
		left: 24%;
		transform: scale(0.55);
		animation-name: drift-small;
		animation-duration: 21s;
		animation-delay: -13s;
	}

	.bokeh span:nth-child(5) {
		--color: var(--ui-bokeh-1);
		top: 26%;
		left: 34%;
		transform: scale(0.3);
		animation: none;
	}

	@keyframes drift {
		to {
			transform: translate(22%, -16%);
		}
	}

	@keyframes drift-small {
		from {
			transform: scale(0.55);
		}
		to {
			transform: translate(-26%, 20%) scale(0.55);
		}
	}

	svg,
	.floor {
		position: absolute;
		left: 0;
		display: block;
		width: 100%;
		transition:
			opacity 0.5s ease-out,
			transform 0.6s cubic-bezier(0.215, 0.61, 0.355, 1);
	}

	/* Hidden too once it faded, so that nothing of it is drawn on. */
	.away {
		visibility: hidden;
		opacity: 0;
		transition:
			opacity 0.5s ease-out,
			visibility 0s 0.5s;
	}

	.lights {
		top: 0;
		height: 84px;
	}

	.wide .lights {
		height: auto;
		aspect-ratio: 1600 / 170;
	}

	.wire {
		fill: none;
		stroke: rgb(var(--ui-prop-ink-rgb) / 80%);
		stroke-width: 2;
	}

	.wide .wire {
		stroke-width: 3.4;
	}

	.socket {
		fill: var(--ui-prop-ink);
	}

	.glow-0 {
		fill: var(--ui-primary);
		stop-color: var(--ui-primary);
	}

	.glow-1 {
		fill: var(--ui-tip);
		stop-color: var(--ui-tip);
	}

	.glow-2 {
		fill: var(--ui-success);
		stop-color: var(--ui-success);
	}

	.glow-3 {
		fill: var(--ui-accent-sky);
		stop-color: var(--ui-accent-sky);
	}

	/* A gradient's stops take their color from the gradient's class. */
	stop {
		stop-color: inherit;
	}

	/* In a few steps, since each one draws the string again: a phone waits with it for a whole party. */
	.glow {
		animation: glow 3.2s steps(8) infinite alternate;
	}

	g:nth-of-type(3n + 1) .glow {
		animation-delay: -1.3s;
	}

	g:nth-of-type(3n + 2) .glow {
		animation-delay: -2.4s;
	}

	@keyframes glow {
		from {
			opacity: 0.45;
		}
	}

	.plaza {
		bottom: 0;
		height: 170px;
	}

	/* On the big screen the ground reaches up behind the rows of people, each row as deep. */
	.wide .plaza {
		--up: calc((var(--rows) - 1) * min(6.2vw, 11vh) / var(--ui-scale));
		height: auto;
		aspect-ratio: 1600 / 260;
		transform: translateY(calc(var(--up) * -1));
	}

	.floor {
		top: 100%;
		height: 100%;
		background: var(--ui-sunken);
	}

	.wide .floor {
		transform: translateY(calc((var(--rows) - 1) * min(6.2vw, 11vh) / var(--ui-scale) * -1 - 1px));
	}

	.houses {
		fill: rgb(var(--ui-prop-ink-rgb) / 55%);
	}

	.trees {
		fill: rgb(var(--ui-prop-ink-rgb) / 88%);
	}

	.lit {
		fill: rgb(var(--ui-primary-rgb) / 82%);
	}

	.lit .dark {
		fill: rgb(var(--ui-primary-rgb) / 14%);
	}

	.ground {
		fill: var(--ui-sunken);
	}

	@media (prefers-reduced-motion: reduce) {
		.bokeh span,
		.glow {
			animation: none;
		}

		svg,
		.floor,
		.away {
			transition: none;
		}
	}
</style>
