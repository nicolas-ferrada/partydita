<script lang="ts">
	// One answer of the category under review, as the production client's card: its text, what it's
	// worth if it stands or that it's rejected, struck through, both as the server counts them, in a
	// chip; why it counts for the letter where only its article gives it; its authors' faces and
	// names, the player's own said so; and, once anyone objects, who, and how many objections void it
	// of those that count. A button where the player may object, which a tap, the keyboard or a
	// controller's A toggles, saying what a tap does, or that the player objects, with the one ring of
	// what's picked among choices: named by what it shows, in its order.
	import { Face, Icon, ICONS, namesList, Panel, Ring } from '@partydita/game-kit';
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
	<Panel>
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
				<Face seat={play.seatOf(id)} {id} size={26} />
			{/each}
			<span class="muted">{own ? `${play.t('review.yourAnswer')} · ${authors}` : authors}</span>
		</span>
		{#if objections !== ''}
			<span class="objections">
				<span class="who">{objections}</span>
				{#if tally !== ''}
					<span class="tally"><span aria-hidden="true">·&nbsp;</span>{tally}</span>
				{/if}
			</span>
		{/if}
		{#if onobject}
			<span class="said">
				<Icon icon={objecting ? ICONS.check : ICONS.close} size={18} />
				<span>{play.t(objecting ? 'review.objecting' : 'review.notObjecting')}</span>
			</span>
		{/if}
	</Panel>
{/snippet}

{#if onobject}
	<!-- Its words name it, so that a voice saying what it shows presses it: the faces say nothing
	     more, and their initials aren't part of the name. -->
	<button type="button" class="card" aria-pressed={objecting} {disabled} onclick={onobject}>
		{@render card()}
		{#if objecting}
			<Ring radius="var(--ui-radius-card)" />
		{/if}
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
		border-radius: var(--ui-radius-card);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Under a mouse, which nothing depends on, and as it's pressed: its card a shade lighter. */
	@media (hover: hover) {
		button.card:hover:not(:disabled) :global(.panel) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 4%), rgb(var(--ui-text-rgb) / 4%));
		}
	}

	button.card:active:not(:disabled) :global(.panel) {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
	}

	/* The one look of what can't be used. */
	button.card:disabled {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	button.card:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) button.card:focus:not(:focus-visible) {
		outline: none;
	}

	.top {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		font: var(--ui-text-heading);
	}

	.voided {
		text-decoration: line-through;
	}

	.chip {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		white-space: nowrap;
	}

	.muted,
	.objections,
	.said {
		display: block;
		margin-top: var(--ui-space-2);
	}

	.muted,
	.tally {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.authors {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	.authors .muted {
		margin-top: 0;
	}

	.who {
		font: var(--ui-text-label);
	}

	/* What a tap does, or that the player objects. */
	.said {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		font: var(--ui-text-label);
	}
</style>
