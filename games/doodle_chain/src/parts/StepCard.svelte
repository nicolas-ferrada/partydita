<script lang="ts">
	// A step of an album in the reveal: who made it and how, "wrote", "drew" or "saw", or the game
	// for its own bot; and whether the game filled it as their time ran out; then a text, its rescued
	// words lit up and what they gave, or a drawing, asked of the room and drawn again stroke by stroke
	// while it's the one on screen; and its "me encanta": how many gave it, and for one who may give
	// it, the heart, pressed where it's theirs. A drawing the player may report,
	// or as the host hide, has a small button for each at its foot, each asking first. One the host
	// hid, or the player reported, says so in its place, under who drew it, with no "me encanta".
	import { Face, Icon, IconButton, ICONS as KIT_ICONS } from '@partydita/game-kit';
	import type { Drawing } from '@partydita/game-kit/draw/drawing';
	import type { DoodleStep } from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { Gone } from '../moderation';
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

	/** What the player may do about a drawing that shouldn't be on the table: each asks first. */
	interface Moderate {
		/** Reports it, where the player may. */
		readonly report: (() => void) | null;
		/** Hides it for everyone, where the player hosts. */
		readonly hide: (() => void) | null;
		/** A hiding is on its way. */
		readonly hiding: boolean;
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
		gone = null,
		moderate = { report: null, hide: null, hiding: false },
		focus = false,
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
		/** Why its drawing is gone from the player's screen, or null where it shows. */
		gone?: Gone | null;
		moderate?: Moderate;
		/**
		 * The player's report or hiding of it took the control they pressed away with the drawing:
		 * the focus goes on from the words in its place.
		 */
		focus?: boolean;
	} = $props();

	const who = $derived(step.by === null ? play.t('reveal.game') : play.nameOf(step.by));
	const how = $derived(
		index === 0 ? 'reveal.wrote' : step.kind === 'drawing' ? 'reveal.drew' : 'reveal.saw',
	);
	const said = $derived(play.t(how, { name: who }));
	// A drawing gone from the screen is never asked for.
	const blob = $derived(step.kind === 'drawing' && gone === null ? step.drawing : null);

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

	// Where the control the player pressed went with the drawing, the focus it had went nowhere: it
	// goes on from the words in the drawing's place, rather than from the page's top.
	const takeFocus = (words: HTMLElement): void => {
		const at = document.activeElement;
		if (focus && (at === null || at === document.body)) words.focus({ preventScroll: true });
	};
</script>

<article class={{ step: true, drawn: step.kind !== 'text' && gone === null }}>
	<header class="by">
		{#if step.by === null}
			<span class="bot"><Icon icon={KIT_ICONS.smartToy} size={22} /></span>
		{:else}
			<Face seat={play.seatOf(step.by)} size={22} />
		{/if}
		<span class="who">{said}</span>
		{#if step.filled}
			<span class="filled">{play.t('reveal.filled')}</span>
		{/if}
	</header>
	{#if step.kind === 'text'}
		<p class="text"><Words text={step.text} {lit} /></p>
		{#if rescued !== null}
			<p class="rescued">{rescued}</p>
		{/if}
	{:else if gone !== null}
		<p class="gone" tabindex="-1" {@attach takeFocus}>
			<Icon icon={gone === 'hidden' ? KIT_ICONS.visibilityOff : ICONS.outlinedFlag} size={22} />
			<span>{play.t(gone === 'hidden' ? 'reveal.hidden' : 'reveal.reported')}</span>
		</p>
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
	{#if gone === null && (moderate.report || moderate.hide || like.may || like.count > 0)}
		<div class="foot">
			{#if moderate.report}
				<IconButton
					icon={ICONS.outlinedFlag}
					size={20}
					label={play.t('reveal.reportOf', { step: said })}
					haspopup="dialog"
					disabled={!live}
					onclick={moderate.report}
				/>
			{/if}
			{#if moderate.hide}
				<IconButton
					icon={KIT_ICONS.visibilityOff}
					size={20}
					label={play.t('reveal.hideOf', { step: said })}
					haspopup="dialog"
					disabled={!live || moderate.hiding}
					onclick={moderate.hide}
				/>
			{/if}
			{#if like.may || like.count > 0}
				<div class="likes">
					{#if like.may}
						<button
							type="button"
							class={{ heart: true, mine: like.mine }}
							aria-pressed={like.mine}
							aria-label={play.t('reveal.likeOf', { step: said })}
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

	/* What a drawing went in place of, quieter, on the sheet's tone, as small as its words. */
	.gone {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		padding: var(--ui-space-4) var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		color: var(--ui-muted);
		font: var(--ui-text-label);
		text-align: center;
	}

	.gone:focus-visible {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* The report and the hiding at the start of the foot, the "me encanta" at its end, under them
	   where they don't fit side by side, as zoomed in. */
	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.likes {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-3);
		margin-inline-start: auto;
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

	/* On a phone turned sideways, whose height is short, the drawing at the left, as tall as the body
	   leaves it, and who drew it and what's said of it at its right. */
	:global(html[data-sideways]) .drawn {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		column-gap: var(--ui-space-4);
	}

	:global(html[data-sideways]) .drawing {
		grid-area: 1 / 1 / -1;
		width: max(120px, var(--kit-body, 100dvh / var(--ui-scale)) - var(--ui-space-7));
	}

	:global(html[data-sideways]) .drawn > .foot {
		align-self: end;
	}
</style>
