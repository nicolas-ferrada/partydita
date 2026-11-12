<script lang="ts">
	// A room member's avatar, with a crown when they host the room, and dimmed while they're away, as
	// the room's panel, a member's menu and a game's lobby draw it. Only a look: the words beside it
	// say the same to screen readers, which skip it.
	import Avatar from './Avatar.svelte';

	let {
		member,
		size,
		label,
	}: {
		member: {
			readonly id: string;
			/** Their name in the room. */
			readonly name: string;
			/** Their avatar key, or null for the initial. */
			readonly avatar: string | null;
			readonly host: boolean;
			/** Not connected now. */
			readonly away: boolean;
		};
		/** The avatar's width and height, in CSS pixels. */
		size: number;
		/** Whose avatar it is, for a photo that can't show. */
		label: string;
	} = $props();
</script>

<span class={{ face: true, away: member.away }} aria-hidden="true" style:--size="{size}px">
	<Avatar id={member.id} nickname={member.name} avatar={member.avatar} {size} {label} />
	{#if member.host}
		<svg class="crown" viewBox="0 0 24 24">
			<path d="M3 19h18l1-12-6 4.5L12 4l-4 7.5L2 7z" />
		</svg>
	{/if}
</span>

<style>
	.face {
		position: relative;
		display: inline-grid;
		flex: none;
		width: var(--size);
		height: var(--size);
	}

	.away {
		filter: grayscale(1);
		opacity: 0.5;
	}

	/* On the avatar's top right, in yellow with the ink of words on a bright fill around it. */
	.crown {
		position: absolute;
		top: calc(var(--size) * -0.22);
		right: calc(var(--size) * -0.22);
		width: calc(var(--size) * 0.55);
		height: calc(var(--size) * 0.55);
		fill: var(--ui-accent-yellow);
		stroke: var(--ui-ink);
		stroke-width: 2;
		stroke-linejoin: round;
		paint-order: stroke;
	}
</style>
