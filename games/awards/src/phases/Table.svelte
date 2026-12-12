<script lang="ts">
	// The night's table, the night's game over, on game-kit's (one game over for every game): who won
	// the night, the ceremony's closing words, where the view names a champion, over "Tonight's table",
	// or that alone, over everyone in the server's order, each with its place, which is its position
	// in that order, the games they played and won, and the awards they took, which unfold; "Share the
	// night", where the app offers it, with the whole night for its postcard; and the host's way back
	// to the lobby.
	import { GameEnd } from '@partydita/game-kit';
	import { awardsFinish, type AwardsPhaseViews } from '@partydita/protocol';
	import Marks from '../parts/Marks.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { nightShared } from '../share';
	import { championOf, lineOf, marksOf, placesOf } from '../table';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: AwardsPhaseViews['table'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(placesOf(view.table));
	const nightOf = (id: string) => view.table.find((row) => row.id === id);
	const points = (count: number): string => play.t('points', { count });
	const champion = $derived(
		championOf(play.t, view.champion, { nameOf: play.nameOf, you: screen.you }),
	);
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	headline={champion ?? play.t('tableTitle')}
	detail={champion === null ? null : play.t('tableTitle')}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	detailOf={(id) => {
		const night = nightOf(id);
		return night ? lineOf(play.t, night) : '';
	}}
	{points}
	shared={() => nightShared(view, play)}
	shareLabel={play.t('shareNight')}
	leading={screen.leading}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', awardsFinish())}
>
	{#snippet more({ id })}
		{@const night = nightOf(id)}
		{@const marks = night ? marksOf(night, view.awards, play) : []}
		{#if marks.length > 0}
			<Marks t={play.t} name={play.nameOf(id)} {marks} />
		{/if}
	{/snippet}
</GameEnd>
