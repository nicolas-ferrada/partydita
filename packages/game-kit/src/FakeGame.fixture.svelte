<script lang="ts">
	// A fake game, for the tests alone: never imported by a game. It draws its room with game-kit's
	// pieces as every game does, knowing nothing of the audience beyond handing its frame the room's
	// reading: the player's points and the host's "End game" in its header, its line as it starts, a
	// first-time tip, everyone's points and "Next" in its vote for whoever leads the room's flow, with
	// the audience's wait line for someone in it, the audience's line under its reveal, and the game's
	// end with "Back to the lobby" for whoever leads, the game's own controls that move it on only for
	// one with a seat in it. Its view may
	// say who plays (`players`), their points (`scores`), the key of the vote its reveal shows (`key`),
	// and that a bar with "Ready" goes under the phase (`foot`); without them, the seats play, with no
	// points, and there's no bar. The player's private view may hold a secret (`secret`), which it
	// draws under its title, or in streamer mode only in the secret card.
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import AudienceLine from './AudienceLine.svelte';
	import AudienceWait from './AudienceWait.svelte';
	import type { GameContext } from './context';
	import EndGameButton from './EndGameButton.svelte';
	import Frame from './Frame.svelte';
	import GameButton from './GameButton.svelte';
	import GameEnd from './GameEnd.svelte';
	import Header from './Header.svelte';
	import { namesOf, pointsOf } from './points';
	import { chipTotalOf, leadSeated, privateViewOf, screenRoomOf, watchingOf } from './reading';
	import ScoreChip from './ScoreChip.svelte';
	import ScoreRow from './ScoreRow.svelte';
	import SecretCard from './SecretCard.svelte';
	import { standingsOf } from './standings';
	import Tip from './Tip.svelte';
	import { takeTip } from './tips';

	let { context }: { context: GameContext } = $props();

	/** The fake game's id, as its audience's votes name it. */
	const GAME = 'fake';
	const LETTERS = ['A', 'B', 'C', 'D'];

	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const screen = $derived(screenRoomOf(room.current));
	const names = namesOf(kit, () => screen);
	const view = $derived(
		room.current.view as {
			readonly players?: readonly string[];
			readonly scores?: Readonly<Record<string, number>>;
			readonly key?: string;
			readonly foot?: boolean;
		},
	);
	const secret = $derived(
		(privateViewOf(room.current) as { readonly secret?: string } | null)?.secret ?? null,
	);
	const ids = $derived(view.players ?? [...screen.seats.keys()]);
	const watching = $derived(watchingOf(room.current, ids));
	const seen = $derived({ ...screen, watching });
	const standings = $derived(
		standingsOf(Object.fromEntries(ids.map((id) => [id, view.scores?.[id] ?? 0])), ids),
	);
</script>

{#snippet secretCard()}
	<SecretCard {kit} memory={given.kitMemory}>
		<span class="own">{secret}</span>
	</SecretCard>
{/snippet}
{#snippet bar()}
	<div class="bar"><GameButton onclick={() => {}}>{t('ready')}</GameButton></div>
{/snippet}

<Frame
	{kit}
	live={screen.live}
	crowd={screen.crowd}
	enter={room.current.phase}
	startLine={room.current.started ? t('startLine') : null}
	foot={view.foot === true ? bar : undefined}
	secret={screen.streamerMode && secret !== null ? secretCard : undefined}
>
	{#snippet header()}
		<Header {kit} title={t(`phase.${room.current.phase}`)} deadline={null} clock={given.clock}>
			{#snippet score()}
				<ScoreChip
					{kit}
					total={chipTotalOf(seen, view.scores?.[screen.you] ?? 0)}
					onopen={() => {}}
				/>
			{/snippet}
			{#snippet help()}
				{#if screen.hosting}
					<EndGameButton {kit} onclick={() => {}} />
				{/if}
			{/snippet}
		</Header>
	{/snippet}
	{#if secret !== null && !screen.streamerMode}
		<p class="own">{secret}</p>
	{/if}
	{#if room.current.phase === 'vote'}
		<Tip text={t('tip')} when={true} take={() => takeTip(given.memory, 'vote', screen)} />
		{#if screen.inAudience}
			<AudienceWait text={t('wait')} />
		{/if}
		<ol class="points">
			{#each standings as { id, total, place } (id)}
				<li>
					<ScoreRow
						{place}
						seat={screen.seats.get(id)}
						{id}
						name={names.labelOf(id)}
						points={pointsOf(kit, total)}
					/>
				</li>
			{/each}
		</ol>
		{#if leadSeated(seen)}
			<GameButton look="secondary" onclick={() => {}}>{t('next')}</GameButton>
		{/if}
	{:else if room.current.phase === 'reveal'}
		<AudienceLine {kit} game={GAME} voteKey={view.key ?? ''} option={(i) => LETTERS[i] ?? '?'} />
	{:else}
		<GameEnd
			{kit}
			clock={given.clock}
			deadline={null}
			{standings}
			headline={t('over')}
			seatOf={(id) => screen.seats.get(id)}
			nameOf={names.nameOf}
			labelOf={(id) => names.labelOf(id)}
			leading={screen.leading}
			{watching}
			disabled={!screen.live}
			onback={() => {}}
		/>
	{/if}
</Frame>

<style>
	.own {
		margin: 0;
		font-size: 20px;
		font-weight: 900;
		text-align: center;
	}

	.bar {
		padding: 8px 16px 12px;
	}
</style>
