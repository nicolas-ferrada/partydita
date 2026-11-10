<script lang="ts">
	// A fake game, for the tests alone: never imported by a game. It draws its room with game-kit's
	// pieces as every game does, knowing nothing of a stream page beyond handing its frame the room's
	// reading: the host's "End game" in its header, its line as it starts, a first-time tip and the
	// host's own "Next" in its vote, and the game's end with the host's "Back to the lobby".
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { GameContext } from './context';
	import EndGameButton from './EndGameButton.svelte';
	import Frame from './Frame.svelte';
	import GameButton from './GameButton.svelte';
	import GameEnd from './GameEnd.svelte';
	import Header from './Header.svelte';
	import { screenRoomOf } from './reading';
	import { standingsOf } from './standings';
	import Tip from './Tip.svelte';
	import { takeTip } from './tips';

	let { context }: { context: GameContext } = $props();

	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const screen = $derived(screenRoomOf(room.current));
	const ids = $derived([...screen.seats.keys()]);
</script>

<Frame
	{kit}
	live={screen.live}
	onStream={screen.onStream}
	enter={room.current.phase}
	startLine={room.current.started ? t('startLine') : null}
>
	{#snippet header()}
		<Header {kit} title={t(`phase.${room.current.phase}`)} deadline={null} clock={given.clock}>
			{#snippet help()}
				{#if screen.hosting}
					<EndGameButton {kit} onclick={() => {}} />
				{/if}
			{/snippet}
		</Header>
	{/snippet}
	{#if room.current.phase === 'vote'}
		<Tip text={t('tip')} when={true} take={() => takeTip(given.memory, 'vote')} />
		{#if screen.hosting}
			<GameButton text onclick={() => {}}>{t('next')}</GameButton>
		{/if}
	{:else}
		<GameEnd
			{kit}
			clock={given.clock}
			deadline={null}
			standings={standingsOf(Object.fromEntries(ids.map((id) => [id, 0])), ids)}
			podium={false}
			headline={t('over')}
			seatOf={(id) => screen.seats.get(id)}
			nameOf={(id) => screen.seats.get(id)?.name ?? id}
			labelOf={(id) => screen.seats.get(id)?.name ?? id}
			hosting={screen.hosting}
			disabled={!screen.live}
			onback={() => {}}
		/>
	{/if}
</Frame>
