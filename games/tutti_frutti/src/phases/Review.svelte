<script lang="ts">
	// The round's answers reviewed one category at a time, as the production client's: the category's
	// name, with a person before it for a player's or the host's own, and its place among those
	// voted; then a card for each answer, coming in one after another, which a player taps to object
	// to it, never their own, shown at once and then as the view has it once the room answered; what
	// an answer is worth, the objections that count and how many void it, all as the server counts
	// them; the answers that didn't start with the letter, those with a word that isn't allowed, and
	// who gave none. "Ready" is at the frame's foot (`ReadyBar`). One who watches sees it all, and
	// can't object, nor can someone in the audience, who's told so where its seat played the round.
	// On a computer, the table's row goes over it all, with who's ready, and the round's letter stands
	// big at the left.
	import { AudienceWait, Enter, Icon, namesList } from '@partydita/game-kit';
	import {
		tuttiFruttiSetObjection,
		type TuttiFruttiGroup,
		type TuttiFruttiPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { ownCategory } from '../categories';
	import { ICONS } from '../icons';
	import BesideLetter from '../parts/BesideLetter.svelte';
	import GroupCard from '../parts/GroupCard.svelte';
	import type { Play } from '../play';
	import { canObject, marked, objectingOf, reviewAt, stepOf, type Marks } from '../review';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		objecting,
		table,
	}: {
		view: TuttiFruttiPhaseViews['review'];
		screen: Screen;
		play: Play;
		/** An objection of the player's is on its way. */
		objecting: boolean;
		/** The table's row, with who's ready. */
		table?: Snippet | undefined;
	} = $props();

	const step = $derived(stepOf(view));
	const at = $derived(reviewAt(view));
	// The player objects: one at the table, never the audience.
	const votes = $derived(!screen.watching && !screen.inAudience);
	const own = $derived(step !== null && ownCategory(step.category.id));

	// The player's taps while their objections are on their way.
	let marks = $state.raw<Marks | null>(null);

	const shown = (group: TuttiFruttiGroup): boolean =>
		objectingOf(group, screen.you, marks, at, objecting);

	const object = (group: TuttiFruttiGroup): void => {
		const now = !shown(group);
		marks = marked(marks, at, group.id, now, objecting);
		play.send('objection', tuttiFruttiSetObjection(view.round, view.reviewIndex, group.id, now));
	};

	const names = (ids: readonly string[]): string =>
		namesList(
			ids.map((id) => play.nameOf(id)),
			play.t('and'),
		);
</script>

{@render table?.()}
<BesideLetter letter={view.letter} {play}>
	{#if step}
		{@const category = step.category}
		<div class="phase">
			<div class="head">
				<h3 class="name">
					{#if own}<span class="own"><Icon icon={ICONS.person} size={20} /></span
						>{/if}{category.name}
				</h3>
				<span class="progress">
					{play.t('review.progress', { position: step.position, count: step.count })}
				</span>
			</div>
			{#if votes}
				<p class="muted">{play.t('review.tap')}</p>
			{:else if screen.inAudience && !screen.watching}
				<div class="wait"><AudienceWait text={play.t('audience.noObjection')} /></div>
			{/if}
			<ul class="cards">
				{#each category.groups as group, i (group.id)}
					<li>
						<Enter offset={0.25} delay={60 * i}>
							<GroupCard
								{group}
								letter={view.letter}
								articles={view.articles}
								players={view.players}
								{play}
								objecting={shown(group)}
								{...canObject(group, screen.you, !votes)
									? { onobject: () => object(group), disabled: !screen.live }
									: {}}
							/>
						</Enter>
					</li>
				{/each}
			</ul>
			{#if category.wrongLetter.length > 0}
				<p class="muted">
					{play.t('review.wrongLetter', {
						letter: view.letter,
						answers: category.wrongLetter
							.map(({ playerId, text }) => `${play.nameOf(playerId)} (${text})`)
							.join(', '),
					})}
				</p>
			{/if}
			{#if category.blocked.length > 0}
				<p class="muted">{play.t('review.blocked', { names: names(category.blocked) })}</p>
			{/if}
			{#if category.empty.length > 0}
				<p class="muted">{play.t('review.empty', { names: names(category.empty) })}</p>
			{/if}
		</div>
	{/if}
</BesideLetter>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
	}

	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.head {
		display: flex;
		align-items: baseline;
		gap: var(--ui-space-2);
	}

	.name {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--ui-space-1);
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
		font: var(--ui-text-heading);
	}

	.own {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.progress {
		flex: none;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		font-weight: 700;
	}

	/* Far enough apart for the ring outside an answer objected to. */
	.cards {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		margin: var(--ui-space-1) 0;
		padding: 0;
		list-style: none;
	}

	/* On a phone turned sideways, whose height is short, the answers two by two. */
	:global(html[data-sideways]) .phase {
		max-width: none;
	}

	:global(html[data-sideways]) .cards {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
</style>
