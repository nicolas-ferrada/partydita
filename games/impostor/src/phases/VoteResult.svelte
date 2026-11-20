<script lang="ts">
	// The vote's result, as the production client's beat of suspense: the face of who got the most
	// votes and their name, dots one at a time, and at the moment the game set, the verdict pops, in
	// yellow for the impostor; a tie, with whom the runoff is between and their faces, or no votes.
	// Then every vote falls in, one after another, each a row of one group, who voted for whom, the
	// audience's seat with its crowd. No count of each one's votes. Under them, for everyone, whom the
	// audience named and its share of the
	// audience's votes, while the room's last vote is this ballot's. On a computer, the votes are a
	// grid of cards as wide as the phase, two to a row.
	import { AudienceLine, Enter, Face, Icon, lessMotion, namesList, Pop } from '@partydita/game-kit';
	import { impostorBallotKey, type ImpostorPhaseViews } from '@partydita/protocol';
	import { ballotOptionOf } from '../ballot';
	import { ICONS } from '../icons';
	import { IMPOSTOR } from '../lobby/options';
	import type { Play } from '../play';

	let {
		view,
		play,
		revealAt,
		onreveal,
	}: {
		view: ImpostorPhaseViews['vote_result'];
		play: Play;
		/** When the verdict shows, on the server's clock, or null for at once. */
		revealAt: number | null;
		/** The verdict shows, after its suspense, on this screen. */
		onreveal: () => void;
	} = $props();

	const reveal = $derived(view.reveal);
	const accused = $derived(reveal.accusedId);
	const votes = $derived(Object.entries(reveal.votes));

	/** Whom an option of the audience's vote named, by name. */
	const optionName = (index: number): string => {
		const id = ballotOptionOf(view, reveal, index);
		return id === undefined ? '' : play.nameOf(id);
	};

	const due = (): boolean => {
		const now = play.clock.now();
		return revealAt === null || now === null || now >= revealAt;
	};
	let revealed = $state(due());

	// At the moment the game set, on the server's clock, so every screen's verdict pops together.
	$effect(() => {
		if (revealed || revealAt === null) return;
		const now = play.clock.now() ?? revealAt;
		const timer = setTimeout(
			() => {
				revealed = true;
				onreveal();
			},
			Math.max(0, revealAt - now),
		);
		return () => clearTimeout(timer);
	});

	// The dots, one at a time, then held. One at once with less motion.
	const still = lessMotion();
	let dots = $state(still ? 3 : 1);
	$effect(() => {
		if (still || dots >= 3) return;
		const timer = setTimeout(() => (dots += 1), 500);
		return () => clearTimeout(timer);
	});
</script>

<div class="phase">
	{#if accused !== null}
		<Face seat={play.seatOf(accused)} size={64} />
	{/if}
	<p class="headline" role="status">
		{#if accused !== null}
			{play.t('result.accused', { name: play.nameOf(accused) })}
		{:else if reveal.tiedIds.length > 0}
			{play.t('result.tie')}
		{:else}
			{play.t('result.noVotes')}
		{/if}
	</p>
	{#if accused !== null && reveal.accusedIsImpostor !== null}
		<div class="sub" aria-live="polite">
			{#if revealed}
				<Pop trigger={view.round} to={1.3} duration={520}>
					<p class={{ verdict: true, caught: reveal.accusedIsImpostor }}>
						{play.t(reveal.accusedIsImpostor ? 'result.impostor' : 'result.innocent')}
					</p>
				</Pop>
			{:else}
				<p class="verdict" aria-hidden="true">{still ? '…' : '.'.repeat(dots)}</p>
			{/if}
		</div>
	{:else if reveal.tiedIds.length > 0 && !reveal.runoff}
		<p class="sub muted">
			{play.t('vote.runoff', {
				names: namesList(
					reveal.tiedIds.map((id) => play.nameOf(id)),
					play.t('and'),
				),
			})}
		</p>
	{/if}
	{#if accused === null && reveal.tiedIds.length > 0}
		<!-- The tied, face by face: the line over them names them. -->
		<ul class="tied" aria-hidden="true">
			{#each reveal.tiedIds as id (id)}
				<li>
					<Face seat={play.seatOf(id)} {id} size={64} />
					<span class="tie">{play.nameOf(id)}</span>
				</li>
			{/each}
		</ul>
	{/if}
	{#if votes.length > 0}
		<ul class="ballots">
			{#each votes as [voter, target], i (voter)}
				<li>
					<Enter offset={-0.8} delay={220 * i}>
						<span
							class="ballot"
							role="img"
							aria-label={play.t('result.votedFor', {
								voter: play.nameOf(voter),
								target: play.nameOf(target),
							})}
						>
							<Face seat={play.seatOf(voter)} id={voter} />
							<span class="name">{play.nameOf(voter)}</span>
							<span class="arrow"><Icon icon={ICONS.arrow} size={18} /></span>
							<Face seat={play.seatOf(target)} id={target} />
							<span class="name">{play.nameOf(target)}</span>
						</span>
					</Enter>
				</li>
			{/each}
		</ul>
	{/if}
	<AudienceLine
		kit={play.kit}
		game={IMPOSTOR}
		voteKey={impostorBallotKey(view.round, reveal.runoff)}
		option={optionName}
	/>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: var(--ui-space-3);
		text-align: center;
	}

	p {
		margin: 0;
	}

	.headline {
		margin-top: var(--ui-space-2);
		font: var(--ui-text-title);
	}

	.sub {
		margin-top: var(--ui-space-1);
	}

	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.verdict {
		font: var(--ui-text-heading);
	}

	.caught {
		color: var(--kit-yellow);
	}

	.tied {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--ui-space-3) var(--ui-space-7);
		margin: var(--ui-space-4) 0 0;
		padding: 0;
		list-style: none;
	}

	.tied > li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-2);
		max-width: 96px;
	}

	.tie {
		max-width: 100%;
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* One group of rows on a card, who voted for whom on each, each apart from the next by a line. */
	.ballots {
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-4) 0 0;
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.ballots > li {
		display: flex;
		align-items: center;
		min-height: var(--ui-size-touch);
		padding: var(--ui-space-1) 0;
	}

	.ballots > li + li {
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	.ballot {
		display: flex;
		align-items: center;
		min-width: 0;
		color: var(--ui-text);
		font: var(--ui-text-body);
	}

	.name {
		min-width: 0;
		margin-left: var(--ui-space-2);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.arrow {
		display: inline-flex;
		flex: none;
		margin: 0 var(--ui-space-3);
		color: var(--ui-muted);
	}

	/* On a computer, a card each, two to a row, across the phase's width. */
	:global(html[data-layout='computer']) .ballots {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-3);
		max-width: none;
		padding: 0;
		background: none;
	}

	:global(html[data-layout='computer']) .ballots > li {
		padding: var(--ui-space-1) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global(html[data-layout='computer']) .ballots > li + li {
		border-top: 0;
	}
</style>
