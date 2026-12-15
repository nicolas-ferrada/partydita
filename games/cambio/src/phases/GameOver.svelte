<script lang="ts">
	// The game's end, on game-kit's (one game over for every game): how far each one got, ranked as
	// the room counts it, their points in the game under their name, which order those who fell in the
	// same microgame, and who won as it names them, or nobody; with 2, the pair's score, and its record
	// of the night, a new one celebrated; or that it ended for too few people. Whoever leads the
	// room's flow and is seated goes back to the lobby: its host, or in a public room anyone seated in
	// it. It plays its fanfare as it comes, to the winners and to a pair that beat its record.
	import {
		GameEnd,
		namesList,
		pointsOf,
		soundsOf,
		standingsOf,
		type GameSeat,
		type GameSound,
		type GameTranslate,
		type KitTranslate,
		type ServerClock,
	} from '@partydita/game-kit';
	import { cambioReachedOf, type CambioPhaseViews } from '@partydita/protocol';
	import { onMount, untrack } from 'svelte';
	import { endingOf } from '../ending';
	import type { en } from '../texts/en';

	let {
		view,
		t,
		kit,
		clock,
		sound,
		deadline,
		you,
		leading,
		watching,
		disabled,
		seatOf,
		nameOf,
		labelOf,
		onback,
	}: {
		view: CambioPhaseViews['game_over'];
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		clock: ServerClock;
		sound: GameSound;
		deadline: number | null;
		you: string;
		/** The player leads the room's flow: "Back to the lobby" is theirs, where they're seated. */
		leading: boolean;
		watching: boolean;
		/** "Back to the lobby" can't be pressed now. */
		disabled: boolean;
		seatOf: (id: string) => GameSeat | undefined;
		nameOf: (id: string) => string;
		labelOf: (id: string) => string;
		onback: () => void;
	} = $props();

	const ending = $derived(endingOf(view));
	const standings = $derived(standingsOf(view.scores, view.players, view.winners));
	const points = (score: number): string => t('reached', { count: cambioReachedOf(score) });
	const detailOf = (id: string): string => pointsOf(kit, view.points[id] ?? 0);

	const headline = $derived.by((): string | null => {
		switch (ending.kind) {
			case 'early':
				return null;
			case 'nobody':
				return t('over.nobody');
			case 'pair':
				return t('over.together', { count: ending.score });
			case 'winners': {
				const names = namesList(ending.winners.map(nameOf), t('and'));
				return t(ending.winners.length === 1 ? 'over.wins' : 'over.win', { names });
			}
		}
	});
	const detail = $derived.by((): string | null => {
		if (ending.kind !== 'pair') return null;
		if (ending.newRecord) return t('newRecord');
		return ending.record > 0 ? t('record', { record: ending.record }) : null;
	});

	// Its fanfare, once, as the podium comes.
	onMount(() => {
		const won = untrack(() =>
			ending.kind === 'pair' ? ending.newRecord : view.winners.includes(you),
		);
		soundsOf(
			untrack(() => sound),
			['gameWin', 'reveal'],
		).play(won ? 'gameWin' : 'reveal');
	});
</script>

<GameEnd
	{kit}
	{clock}
	{deadline}
	{standings}
	early={ending.kind === 'early'}
	{headline}
	{detail}
	{seatOf}
	{nameOf}
	{labelOf}
	{points}
	{detailOf}
	{leading}
	{watching}
	{disabled}
	{onback}
/>
