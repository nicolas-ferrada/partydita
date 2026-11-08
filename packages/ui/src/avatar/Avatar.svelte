<script lang="ts">
	// A player's avatar, drawn from the key the server sends: their initial on their own color, a
	// preset's icon on its color, or their photo or their 3D character's portrait, with the initial
	// in its place until it's there and if it fails. Its words come from whoever draws it, so that a
	// game, which has only its own texts, draws the same avatar as the app.
	import { PRESET_ICONS } from './icons';
	import { avatarLook, INK } from './look';
	import { providedPortraits } from './portraits';

	let {
		id,
		nickname,
		avatar,
		size,
		label,
	}: {
		/** The player's id. */
		id: string;
		nickname: string;
		/** The avatar key, as the server sends it. */
		avatar: string | null;
		/** Its width and height, in CSS pixels. */
		size: number;
		/**
		 * Whose avatar it is, for screen readers and for a photo that can't show. Without it, it's only
		 * a look, which screen readers skip, beside a name that says who it is.
		 */
		label?: string;
	} = $props();

	const look = $derived(avatarLook(id, nickname, avatar));
	// The portrait's image, by its character's key, once the app has rendered it.
	let portrait = $state.raw<{ readonly key: string; readonly src: string | null }>();
	$effect(() => {
		if (look.kind !== 'portrait') return;
		const { key, character } = look;
		return providedPortraits()?.watch(key, character, (src) => (portrait = { key, src }));
	});
	const src = $derived(
		look.kind === 'photo'
			? look.src
			: look.kind === 'portrait' && portrait?.key === look.key
				? portrait.src
				: null,
	);
	// The photos and portraits that loaded and that failed, by their address, so that a new one
	// starts hidden behind the initial. Each is read off the image that loaded or failed, which is the
	// one it was given then, whatever it is now.
	let loaded = $state<string | null>(null);
	let failed = $state<string | null>(null);
	const photo = $derived(src !== null && src !== failed ? src : null);
	const photoShown = $derived(photo !== null && photo === loaded);
</script>

<span
	class="avatar"
	role={label === undefined ? undefined : 'img'}
	aria-label={label}
	aria-hidden={label === undefined ? 'true' : undefined}
	style:--size="{size}px"
	style:background={look.color}
	style:color={look.kind === 'preset' ? look.ink : INK}
>
	{#if look.kind === 'preset'}
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{#each PRESET_ICONS[look.preset] as d, i (i)}
				<path {d} />
			{/each}
		</svg>
	{:else if !photoShown}
		<span aria-hidden="true">{look.initial}</span>
	{/if}
	{#if photo !== null}
		<!-- Shown once it has loaded, and gone if it fails, so a browser never draws a broken image
		     or its alt text over the initial. -->
		<img
			src={photo}
			alt={label ?? ''}
			class={{ shown: photoShown }}
			onload={(event) => (loaded = event.currentTarget.getAttribute('src'))}
			onerror={(event) => (failed = event.currentTarget.getAttribute('src'))}
		/>
	{/if}
</span>

<style>
	.avatar {
		position: relative;
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--size);
		height: var(--size);
		overflow: hidden;
		border-radius: 50%;
		font-size: calc(var(--size) / 2);
		font-weight: 700;
		line-height: 1;
		vertical-align: middle;
	}

	/* An icon of round strokes, as wide as the circle's middle. */
	svg {
		width: 62.5%;
		height: 62.5%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
	}

	img.shown {
		opacity: 1;
	}
</style>
