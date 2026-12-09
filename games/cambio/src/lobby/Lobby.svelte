<script lang="ts">
	// ¡Cambio!'s lobby, wherever it's launched from, before a game, laid out as the game's world: it
	// has no options, so only its line, its rules, the room's bots and "Start", which whoever may start
	// the game presses, and everyone else reads who starts it. Each ask is an action the room decides
	// on: a refusal says why, with "Try again" for one that got no answer.
	import { createLobbyRequests, LobbyLayout, type LobbyContext } from '@partydita/game-kit';
	import { addBot, removeBot, startGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { CAMBIO } from '../microgames';
	import type { en } from '../texts/en';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, room } = given;
	const lobby = fromStore(room);
	const picked = $derived(lobby.current.selected?.id === CAMBIO);
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const starting = $derived(asked.current.waiting.includes('start'));

	const start = (): void => {
		if (!starting) requests.send('start', startGame);
	};
</script>

<LobbyLayout
	context={given}
	lobby={lobby.current}
	busy={asked.current.waiting.length > 0}
	description={t('description')}
	rules={[t('rule1'), t('rule2'), t('rule3')]}
	note={asked.current.note}
	onRetry={requests.retry}
	onAddBot={() => requests.send('bots', addBot)}
	onRemoveBot={(bot) => requests.send('bots', () => removeBot(bot))}
	startDisabled={!picked || starting}
	onstart={start}
>
	{#snippet settings()}{/snippet}
	{#snippet reason()}
		{#if !picked}
			<p class="reason">{t('lobby.pickGame')}</p>
		{/if}
	{/snippet}
</LobbyLayout>

<style>
	.reason {
		margin: var(--ui-space-2) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
