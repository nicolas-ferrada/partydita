<script lang="ts">
	// A player's avatar, drawn from the key the server sends: their initial on their own color, a
	// preset's icon on its color, or their photo or their 3D character's portrait, with the initial
	// in its place until it's there and if it fails. Around it, the ring of the player's rank, by the
	// level the app provides, inside the same size: the face shrinks within it. Its words come from
	// whoever draws it, so that a game, which has only its own texts, draws the same avatar as the app.
	import { fromStore } from 'svelte/store';
	import { PRESET_ICONS } from './icons';
	import { providedLevels } from './levels';
	import { avatarLook, INK } from './look';
	import { providedPortraits } from './portraits';
	import { ringOf } from './ring';

	let {
		id,
		nickname,
		avatar,
		size,
		label,
		framed = true,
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
		/**
		 * Whether it wears the ring of the player's rank. Not where it's a choice rather than the
		 * player, as the avatar picker's, nor for one who left the room.
		 */
		framed?: boolean;
	} = $props();

	// Provided once, before anything draws.
	const provided = providedLevels();
	const levels = provided && fromStore(provided);
	const ring = $derived(framed ? ringOf(levels?.current.get(id), size) : undefined);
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
	style:--color={look.color}
	style:--ring={ring && `${ring.width}px`}
	style:--ring-colors={ring && `conic-gradient(from 90deg, ${ring.colors.join(', ')})`}
	style:color={look.kind === 'preset' ? look.ink : INK}
>
	{#if look.kind === 'preset'}
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{#each PRESET_ICONS[look.preset] as d, i (i)}
				<path {d} />
			{/each}
		</svg>
	{:else if !photoShown}
		<!-- Drawn rather than written, as part of the picture: in a button named by its words, as a
		     player's row, the initial isn't one of them, for a voice saying them to press it. -->
		<span class="initial" aria-hidden="true" data-initial={look.initial}></span>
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
	/* The ring takes the avatar's edge, and the face fills what it leaves: the avatar's color is
	   drawn within its padding, and the ring's colors under it. Set here, so that a page's own
	   --ring never reaches an avatar that wears none. */
	.avatar {
		--ring: 0px;
		--ring-colors: none;
		position: relative;
		display: inline-grid;
		flex: none;
		place-items: center;
		box-sizing: border-box;
		width: var(--size);
		height: var(--size);
		padding: var(--ring);
		overflow: hidden;
		border-radius: 50%;
		background:
			linear-gradient(var(--color), var(--color)) content-box,
			var(--ring-colors);
		font-size: calc((var(--size) - 2 * var(--ring)) / 2);
		font-weight: 700;
		line-height: 1;
		vertical-align: middle;
	}

	.initial::before {
		content: attr(data-initial);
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
		inset: var(--ring);
		width: calc(100% - 2 * var(--ring));
		height: calc(100% - 2 * var(--ring));
		border-radius: 50%;
		object-fit: cover;
		opacity: 0;
	}

	img.shown {
		opacity: 1;
	}
</style>
