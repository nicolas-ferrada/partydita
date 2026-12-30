<script lang="ts">
	// What each of the host's screens looks like, drawn small beside its name: a television with a
	// podium on it, or a hand's phone with the one big button. Only a picture.
	import type { HostScreen } from './address';

	let { screen }: { screen: HostScreen } = $props();
</script>

<svg viewBox="0 0 96 76" aria-hidden="true">
	{#if screen === 'big'}
		<path class="body" d="M34 66H62L66 73H30Z" />
		<rect class="body" x="3" y="4" width="90" height="62" rx="9" />
		<rect class="glass" x="9" y="10" width="78" height="50" rx="4" />
		<path class="second" d="M20 60V44Q20 41 23 41H37V60Z" />
		<path class="third" d="M59 60V48H73Q76 48 76 51V60Z" />
		<path class="first" d="M37 60V35Q37 32 40 32H56Q59 32 59 35V60Z" />
		<circle class="one" cx="48" cy="23" r="7" />
		<circle class="two" cx="28.5" cy="33" r="6" />
		<circle class="three" cx="67.5" cy="40" r="6" />
	{:else}
		<rect class="body" x="26" y="2" width="44" height="72" rx="10" />
		<rect class="glass" x="31" y="8" width="34" height="60" rx="5" />
		<path class="line" d="M37 18H59M37 26H51" />
		<rect class="first" x="36" y="36" width="24" height="24" rx="8" />
		<path class="play" d="M45 42.5V53.5L54 48Z" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		width: 88px;
	}

	.body,
	.play {
		fill: var(--ui-prop-ink);
	}

	.glass {
		fill: var(--ui-sky-bottom);
	}

	.first {
		fill: var(--ui-primary);
	}

	.second {
		fill: var(--ui-muted);
	}

	.third {
		fill: var(--ui-accent-orange);
	}

	.one {
		fill: var(--ui-accent-pink);
	}

	.two {
		fill: var(--ui-accent-sky);
	}

	.three {
		fill: var(--ui-success);
	}

	.line {
		fill: none;
		stroke: var(--ui-muted);
		stroke-linecap: round;
		stroke-width: 4;
	}
</style>
