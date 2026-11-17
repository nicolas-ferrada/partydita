<script lang="ts">
	// The audience's vote under a reveal, as the production client's line: the audience's face and
	// "Audience: B (64%)", the option its seat played, as the game names it, and that option's share
	// of every vote. Only while the room's last vote, as the frame over it tells, is the game's on what
	// the reveal shows: never another's, and never while the room holds it back. Never who voted.
	// Where the game keeps its place, as a turn the audience's seat plays every so often, it holds a
	// line's place, unseen, while it has nothing to say, so that nothing moves as it comes and goes.
	import { AUDIENCE_SEAT } from '@partydita/protocol';
	import { audienceVoteIn } from './audienceVote';
	import { crowdUnder } from './crowd';
	import Face from './Face.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		game,
		voteKey,
		option,
		keep = false,
	}: {
		kit: KitTranslate;
		/** The game's id, as the room names it. */
		game: string;
		/**
		 * The key the room keeps the vote the reveal shows under, in the game's own words, or null
		 * where there's none to show.
		 */
		voteKey: string | null;
		/** An option as the game names it, by its index, as its letter or its words. */
		option: (index: number) => string;
		/** It keeps its place, unseen, while it has nothing to say. */
		keep?: boolean;
	} = $props();

	const crowd = crowdUnder();
	const vote = $derived(
		voteKey === null ? null : audienceVoteIn(crowd()?.last ?? null, { game, key: voteKey }),
	);
</script>

{#if vote}
	<p class="line">
		<Face seat={undefined} id={AUDIENCE_SEAT} size={22} />
		<span class="words">
			{kit('kit.audienceLine', { option: option(vote.value), percent: vote.percent })}
		</span>
	</p>
{:else if keep}
	<p class="line kept" aria-hidden="true">
		<Face seat={undefined} id={AUDIENCE_SEAT} size={22} />
		<span class="words">{kit('kit.audienceLine', { option: '', percent: 0 })}</span>
	</p>
{/if}

<style>
	.line {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin: 0;
		padding: var(--ui-space-1) 0;
		color: var(--ui-text);
		font: var(--ui-text-label);
		text-align: center;
	}

	.words {
		min-width: 0;
	}

	/* Unseen, which no screen reader reads either. */
	.kept {
		visibility: hidden;
	}
</style>
