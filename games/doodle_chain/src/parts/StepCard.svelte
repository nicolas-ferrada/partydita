<script lang="ts">
	// A step of an album in the reveal: who made it and how, "wrote", "drew" or "saw", or the game
	// for its own bot, and whether the game filled it as their time ran out; then a text, its rescued
	// words lit up and what they gave, or a drawing, asked of the room and drawn again stroke by
	// stroke while it's the one on screen; and its "me encanta": how many gave it, and for one who may
	// give it, the heart, pressed where it's theirs.
	import { Face, Icon, ICONS as KIT_ICONS } from '@partydita/game-kit';
	import type { Drawing } from '@partydita/game-kit/draw/drawing';
	import type { DoodleStep } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import Sketch from './Sketch.svelte';
	import Words from './Words.svelte';

	/** A step's "me encanta". */
	interface Like {
		/** How many gave it. */
		readonly count: number;
		/** It's the player's own "me encanta" on this album. */
		readonly mine: boolean;
		/** The player may give it to this step. */
		readonly may: boolean;
		readonly disabled: boolean;
		readonly onlike: () => void;
	}

	let {
		step,
		index,
		play,
		live,
		replay,
		lit,
		rescued,
		like,
	}: {
		step: DoodleStep;
		/** Its place in the album, from 0: the first is the phrase written. */
		index: number;
		play: Play;
		/** The room is live: a drawing it didn't give is asked for again as it comes back. */
		live: boolean;
		/** For a drawing on screen, when its replay started and how long it takes; null for whole. */
		replay: { readonly since: number; readonly ms: number } | null;
		/** Its words lit up. */
		lit: ReadonlySet<number> | undefined;
		/** What a description rescued, said, or null. */
		rescued: string | null;
		like: Like;
	} = $props();

	const who = $derived(step.by === null ? play.t('reveal.game') : play.nameOf(step.by));
	const how = $derived(
		index === 0 ? 'reveal.wrote' : step.kind === 'drawing' ? 'reveal.drew' : 'reveal.saw',
	);
	const blob = $derived(step.kind === 'drawing' ? step.drawing : null);

	let drawing = $state.raw<Drawing | undefined>();
	$effect(() => {
		const id = blob;
		if (id === null || !live) return;
		let gone = false;
		void play.blobs.get(id).then((got) => {
			if (!gone) drawing = got;
		});
		return () => {
			gone = true;
		};
	});

	const note = $derived.by(() => {
		if (step.kind !== 'drawing') return '';
		if (blob === null) return play.t('reveal.blank');
		return drawing === undefined ? play.t('reveal.loading') : '';
	});
</script>

<article class="step">
	<header class="by">
		{#if step.by === null}
			<span class="bot"><Icon icon={KIT_ICONS.smartToy} size={22} /></span>
		{:else}
			<Face seat={play.seatOf(step.by)} size={22} />
		{/if}
		<span class="who">{play.t(how, { name: who })}</span>
		{#if step.filled}
			<span class="filled">{play.t('reveal.filled')}</span>
		{/if}
	</header>
	{#if step.kind === 'text'}
		<p class="text"><Words text={step.text} {lit} /></p>
		{#if rescued !== null}
			<p class="rescued">{rescued}</p>
		{/if}
	{:else}
		<div class="drawing">
			<Sketch
				drawing={blob === null ? [] : drawing}
				label={note === '' ? play.t('reveal.drawing', { name: who }) : note}
				clock={play.clock}
				{replay}
				{note}
			/>
		</div>
	{/if}
	{#if like.may || like.count > 0}
		<div class="likes">
			{#if like.may}
				<button
					type="button"
					class={{ heart: true, mine: like.mine }}
					aria-pressed={like.mine}
					aria-label={play.t('reveal.likeOf', { step: play.t(how, { name: who }) })}
					disabled={like.disabled}
					onclick={like.onlike}
				>
					<Icon icon={like.mine ? ICONS.favorite : ICONS.favoriteBorder} size={22} />
					<span aria-hidden="true">{play.t('reveal.like')}</span>
				</button>
			{/if}
			{#if like.count > 0}
				<span class="count">
					<Icon icon={ICONS.favorite} size={16} />
					<span class="sr">{play.t('reveal.likes', { count: like.count })}</span>
					<span aria-hidden="true">{like.count}</span>
				</span>
			{/if}
		</div>
	{/if}
</article>

<style>
	.step {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		padding: var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	p {
		margin: 0;
	}

	.by {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		font: var(--ui-text-small);
	}

	.bot {
		display: flex;
	}

	.who {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	/* That the game filled it, quieter, as a chip. */
	.filled {
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-sheet);
		font: var(--ui-text-key);
	}

	.text {
		font: var(--ui-text-subheading);
	}

	.rescued {
		align-self: start;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-label);
	}

	/* A drawing as tall as a phone's height leaves room for the step around it. */
	.drawing {
		width: min(100%, calc(48dvh / var(--ui-scale)));
		margin-inline: auto;
	}

	.likes {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-3);
	}

	/* The heart, as big as a finger's press, in the pink of the plaza's love. */
	.heart {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-height: var(--ui-size-control);
		padding: 0 var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-sheet);
		color: var(--ui-text);
		font: var(--ui-text-label);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.heart.mine {
		background: var(--ui-tip);
		color: var(--ui-ink);
	}

	.heart:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.heart:focus-visible {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	.count {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		font: var(--ui-text-label);
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
