<script lang="ts">
	// Another table in one line: its players' faces, overlapping, each with a small check once they
	// stood or the hand ended; their names joined by "vs", with what each one's hand reads for screen
	// readers alone; and once every hand turned, who won there and with what, under the names, in the
	// words the player's own table says it in, its place kept until then on a computer, where the hand
	// sits in the middle of the height, so that nothing moves as it comes. No cards: those are the
	// player's table's alone.
	import { Face, Icon, ICONS } from '@partydita/game-kit';
	import type { Play } from '../play';
	import { sayVerdict } from '../result';
	import type { TableLine } from '../table';

	let { play, line }: { play: Play; line: TableLine } = $props();

	/** How big a face is, in CSS pixels. */
	const FACE = 28;

	/** How big the check over a face is, in CSS pixels. */
	const CHECK = 15;
</script>

<li class="line">
	<span class="faces" aria-hidden="true">
		{#each line.seats as { id, done } (id)}
			<span class="face">
				<Face seat={play.seatOf(id)} left={{ id, name: play.nameOf(id) }} size={FACE} />
				{#if done}
					<span class="check" style:--check="{CHECK}px">
						<Icon icon={ICONS.check} size={CHECK - 4} />
					</span>
				{/if}
			</span>
		{/each}
	</span>
	<p class="words">
		<!-- "vs" and what a screen reader alone hears keep their spaces within them, where a block's
		     edge would drop them, so that the words read apart, one space between two; a long line
		     breaks after "vs". -->
		<span class="names">
			{#each line.seats as { id, done }, index (id)}
				{#if index > 0}<span class="vs">&nbsp;{play.t('table.vs')}&nbsp;<wbr /></span>{/if}<span
					class="name">{play.nameOf(id)}</span
				><span class="unseen">&nbsp;{play.t(done ? 'state.stood' : 'state.thinking')}</span>
			{/each}
		</span>
		{#if line.verdict}
			<span class="verdict">{sayVerdict(play.t, play.nameOf, line.verdict)}</span>
		{:else}
			<span class="verdict kept" aria-hidden="true">&nbsp;</span>
		{/if}
	</p>
</li>

<style>
	/* As tall as a finger's target, its padding within. */
	.line {
		display: flex;
		box-sizing: border-box;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: var(--ui-space-1) 0;
	}

	/* A line in the raised tone between two tables, across their card. */
	.line:not(:first-child) {
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	.faces {
		display: flex;
		flex: none;
	}

	/* Each face a little over the one before it, its check at its bottom right, over the next face. */
	.face {
		position: relative;
		display: flex;
	}

	.face + .face {
		margin-left: -6px;
	}

	.check {
		position: absolute;
		z-index: 1;
		right: -4px;
		bottom: -3px;
		display: grid;
		place-items: center;
		width: var(--check);
		height: var(--check);
		border-radius: 50%;
		background: var(--ui-success);
		color: var(--ui-ink);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		margin: 0;
	}

	.names {
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.vs {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		font-weight: 700;
	}

	.verdict {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* A phone, where the hand sits at the top, gives up the verdict's place until it's said. */
	:global(html:not([data-layout='computer'])) .kept {
		display: none;
	}

	/* For screen readers alone. */
	.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
