<script lang="ts">
	// A room member's avatar, with a crown when they host the room, and dimmed while they're away.
	// Only a look: the words beside it say the same to screen readers, which skip it.
	import { Avatar, type I18n } from '@partydita/ui';
	import type { Member } from './roomMembers';

	let {
		i18n,
		member,
		size,
	}: {
		i18n: I18n;
		member: Member;
		/** The avatar's width and height, in CSS pixels. */
		size: number;
	} = $props();
</script>

<span class={{ face: true, away: member.away }} aria-hidden="true" style:--size="{size}px">
	<Avatar
		id={member.id}
		nickname={member.name}
		avatar={member.avatar}
		{size}
		label={i18n.t('avatar.label', { name: member.name })}
	/>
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

	/* On the avatar's top right, in gold with the plaza's ink around it. */
	.crown {
		position: absolute;
		top: calc(var(--size) * -0.22);
		right: calc(var(--size) * -0.22);
		width: calc(var(--size) * 0.55);
		height: calc(var(--size) * 0.55);
		fill: #ffc94a;
		stroke: rgb(29 20 64);
		stroke-width: 2;
		stroke-linejoin: round;
		paint-order: stroke;
	}
</style>
