<script lang="ts">
	// One answer of the category under review, as the production client's card: its text, what it's
	// worth if it stands or that it's rejected, struck through, both as the server counts them; why it
	// counts for the letter where only its article gives it; its authors' faces and names, the
	// player's own said so; and, once anyone objects, who, and how many objections void it of those
	// that count. In yellow while the player objects. A button where the player may object, which a
	// tap, the keyboard or a controller's A toggles, named by what it shows, in its order, then by
	// whether the player objects.
	import { Face, namesList, Panel } from '@partydita/game-kit';
	import type { TuttiFruttiGroup } from '@partydita/protocol';
	import type { Play } from '../play';
	import { articleOf, objectorsOf, standingOf } from '../review';

	let {
		group,
		letter,
		articles,
		players,
		play,
		objecting,
		onobject,
		disabled = false,
	}: {
		group: TuttiFruttiGroup;
		/** The round's letter. */
		letter: string;
		/** The leading words that don't count for the letter. */
		articles: readonly string[];
		/** The room's order, which the objectors follow. */
		players: readonly string[];
		play: Play;
		/** The player objects to it, as the screen shows it now. */
		objecting: boolean;
		/** Toggles the player's objection, or nothing where they may not object. */
		onobject?: () => void;
		/** Can't be toggled for now, as while the room opens again. */
		disabled?: boolean;
	} = $props();

	const standing = $derived(standingOf(group));
	const names = (ids: readonly string[]): string =>
		namesList(
			ids.map((id) => play.nameOf(id)),
			play.t('and'),
		);
	const authors = $derived(names(group.authors));
	const own = $derived(group.authors.includes(play.you));
	const objectors = $derived(objectorsOf(group, players));
	const chip = $derived(
		standing.voided
			? play.t('review.rejected')
			: standing.worth === null
				? ''
				: play.t('review.worth', { points: standing.worth }),
	);
	const objections = $derived(
		objectors.length > 0 ? play.t('review.objections', { names: names(objectors) }) : '',
	);
	const tally = $derived(standing.tally ? play.t('review.toReject', standing.tally) : '');
</script>

{#snippet card()}
	<Panel highlight={objecting} yellow>
		<span class="top">
			<span class={{ text: true, voided: standing.voided }}>{group.text}</span>
			{#if chip !== ''}
				<span class="chip">{chip}</span>
			{/if}
		</span>
		{#if group.flag === 'article'}
			<span class="muted">
				{play.t('review.article', { letter, article: articleOf(group.text, articles) })}
			</span>
		{/if}
		<span class="authors">
			{#each group.authors as id (id)}
				<Face seat={play.seatOf(id)} {id} size={22} />
			{/each}
			<span class="muted">{own ? `${play.t('review.yourAnswer')} · ${authors}` : authors}</span>
		</span>
		{#if objections !== ''}
			<span class="objections">{objections}</span>
			{#if tally !== ''}
				<span class="muted">{tally}</span>
			{/if}
		{/if}
	</Panel>
{/snippet}

{#if onobject}
	<!-- Its words name it, so that a voice saying what it shows presses it: the faces say nothing
	     more, and their initials aren't part of the name. -->
	<button type="button" class="card" aria-pressed={objecting} {disabled} onclick={onobject}>
		{@render card()}
		<span class="said">
			{play.t(objecting ? 'review.objecting' : 'review.notObjecting')}
		</span>
	</button>
{:else}
	<div class="card">{@render card()}</div>
{/if}

<style>
	.card {
		display: block;
		width: 100%;
	}

	button.card {
		position: relative;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 16px;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.card:hover:not(:disabled) :global(.panel) {
			background-image: linear-gradient(rgb(255 255 255 / 4%), rgb(255 255 255 / 4%));
		}
	}

	button.card:active:not(:disabled) :global(.panel) {
		background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
	}

	button.card:disabled {
		cursor: default;
	}

	button.card:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) button.card:focus:not(:focus-visible) {
		outline: none;
	}

	.top {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		font-size: 20px;
		font-weight: 800;
		line-height: 1.2;
	}

	.voided {
		text-decoration: line-through;
	}

	/* A compact chip, as Material draws one. */
	.chip {
		display: inline-flex;
		flex: none;
		align-items: center;
		height: 28px;
		padding: 0 8px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		color: var(--kit-on-surface);
		font-weight: 500;
		white-space: nowrap;
	}

	.muted,
	.objections {
		display: block;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.authors {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 6px;
		margin-top: 4px;
	}

	.objections {
		margin-top: 4px;
		font-weight: 600;
	}

	/* For screen readers only. */
	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
