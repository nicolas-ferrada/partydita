<script lang="ts">
	// ¡Cambio!'s screen, as the production client's: in its frame, under a header that says which
	// block, or the one more microgame for those who fell together, and its speed, with the rules and
	// the host's "End game", asked first. Through the blocks, the stage, which stays as they come; on
	// the game's end, the podium. As a round of the Zapping, its one block with no title, whose
	// banner names the round, and rules with no hearts; the match goes on to its standings, so the
	// round has no podium. Where this app can't play the block, as when the room plays another version
	// of the rules, it says so and sends nothing. While the room opens again, a banner says so, and
	// results wait for it. The game asks for the screen's height until its end.
	import {
		ActionNote,
		createAsks,
		EndGameButton,
		EndGameDialog,
		Frame,
		gameRefusalOf,
		Header,
		IconButton,
		ICONS,
		namesOf,
		RulesDialog,
		sayGameRefusal,
		type GameContext,
		type GameRefusal,
	} from '@partydita/game-kit';
	import { cambioFinish, cambioResult, endGame, type Action } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import Play from './parts/Play.svelte';
	import GameOver from './phases/GameOver.svelte';
	import type { Result } from './runner';
	import { enterOf, screenOf } from './screen';
	import type { en } from './texts/en';

	let { context }: { context: GameContext<typeof en> } = $props();

	/** What the screen asks the room for, as the host. Results go out on their own. */
	type AskKind = 'end' | 'finish';

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	// The game says no refusal in words of its own: game-kit's say those every game says alike.
	const asks = createAsks<AskKind, GameRefusal<never>>(given.act, (code) =>
		gameRefusalOf<never>({}, code),
	);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const names = namesOf(kit, () => screen);
	const seatOf = (id: string) => screen.seats.get(id);

	const send = (kind: AskKind, action: Action<string>): void => {
		if (!screen.live) return;
		void asks.send(kind, action, screen.step);
	};
	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// A result goes out as its play ends, with no step: the block says which one it is.
	const sendResult = (result: Result): void => {
		const view = game?.view;
		if (view === undefined || view.block !== result.block) return;
		const action = cambioResult(view, result);
		if (action !== null) void given.act(action);
	};

	// Through the blocks the stage fills the height the game asks for; the podium lets it go.
	const playing = $derived(game !== null && game.phase !== 'game_over');
	$effect(() => (playing ? given.claimHeight() : undefined));

	// As a round of the Zapping, whose banner names the round, there's no title, and no hearts in its
	// rules.
	const zapping = $derived(game?.view.mode === 'zapping');
	const title = $derived.by((): string | null => {
		if (game === null) return '';
		if (game.phase === 'game_over') return t('title.over');
		if (zapping) return null;
		return game.view.otra > 0 ? t('title.otra') : t('title.block', { block: game.view.block });
	});
	const rules = $derived(
		zapping
			? [t('rule1'), t('zapping.rule2'), t('zapping.rule3')]
			: [t('rule1'), t('rule2'), t('rule3')],
	);
	const speed = $derived(
		game === null || game.phase === 'game_over'
			? undefined
			: t('speed', { speed: (game.view.speed / 10).toFixed(1) }),
	);

	// A layer of the game's own over its screen: the rules, or the end of the game asked.
	let layer = $state<'rules' | 'end' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet help()}
	<IconButton
		icon={ICONS.help}
		label={kit('kit.rules')}
		haspopup="dialog"
		onclick={() => (layer = 'rules')}
	/>
	{#if screen.hosting}
		<EndGameButton
			{kit}
			disabled={!screen.live || waiting('end')}
			onclick={() => (layer = 'end')}
		/>
	{/if}
{/snippet}

<div class="cambio" out:fade={{ duration: exit() }}>
	<Frame
		{kit}
		live={screen.live}
		crowd={screen.crowd}
		share={given.share}
		again={given.again}
		family={given.family}
		enter={enterOf(game)}
		startLine={room.current.started ? t('startLine') : null}
		covered={layer !== null}
		fill={playing}
	>
		{#snippet header()}
			<Header
				{kit}
				{title}
				deadline={null}
				clock={given.clock}
				{...speed === undefined ? {} : { aside: speed }}
				{help}
			/>
		{/snippet}

		{#snippet layers()}
			{#if layer === 'rules'}
				<RulesDialog
					{kit}
					{rules}
					claimBack={(onBack) => given.claimBack(onBack)}
					onclose={close}
				/>
			{:else if layer === 'end'}
				<EndGameDialog
					{kit}
					disabled={!screen.live}
					claimBack={(onBack) => given.claimBack(onBack)}
					onclose={close}
					onend={() => send('end', endGame())}
				/>
			{/if}
		{/snippet}

		{#if game === null}
			<p class="note">{t('unknown')}</p>
		{:else if game.phase === 'game_over'}
			<GameOver
				view={game.view}
				{t}
				{kit}
				clock={given.clock}
				sound={given.sound}
				deadline={screen.deadline}
				you={screen.you}
				leading={screen.leading}
				watching={screen.watching}
				disabled={!screen.live || waiting('finish')}
				{seatOf}
				nameOf={names.nameOf}
				labelOf={(id) => names.labelOf(id, { away: false })}
				onback={() => send('finish', cambioFinish())}
			/>
		{:else if screen.plays === 'outdated' || screen.plays === 'unsupported'}
			<p class="note">{t(screen.plays)}</p>
		{:else}
			<Play
				view={game.view}
				open={game.phase === 'playing'}
				plays={screen.plays ?? 'watch'}
				own={screen.own}
				live={screen.live}
				you={screen.you}
				{t}
				clock={given.clock}
				sound={given.sound}
				{seatOf}
				nameOf={names.nameOf}
				onresult={sendResult}
			/>
		{/if}
		<ActionNote
			{kit}
			note={asked.current.note}
			step={screen.step}
			say={(refusal) => sayGameRefusal(kit, refusal, (text) => text)}
			onretry={asks.retry}
			centered
		/>
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.cambio {
		height: 100%;
	}

	.note {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}
</style>
