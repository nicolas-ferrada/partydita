<script lang="ts">
	// A game's lobby for one stay in the room: the element the game draws it in, as wide as the place
	// it shows in, and while the game's module loads, a line that says so, or, once it failed, why,
	// with "Try again".
	import type { RoomConnection } from '@partydita/core';
	import { Button, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { LobbyLauncher } from './lobby';
	import type { ListedGame } from './registry';

	let {
		i18n,
		game,
		connection,
		launch,
	}: {
		i18n: I18n;
		game: ListedGame;
		/** The stay, which is this lobby's for as long as it shows. */
		connection: RoomConnection;
		launch: LobbyLauncher;
	} = $props();

	const launched = untrack(() => launch(game, connection));
	const shown = fromStore(launched);
</script>

{#if shown.current === 'loading'}
	<p role="status">{i18n.t('game.loading')}</p>
{:else if shown.current === 'failed'}
	<div class="failed" role="alert">
		<p>{i18n.t('game.loadFailed')}</p>
		<Button variant="secondary" onclick={launched.retry}>{i18n.t('failure.retry')}</Button>
	</div>
{/if}
<div class="lobby" hidden={shown.current !== 'shown'} {@attach launched.attach}></div>

<style>
	p {
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.failed {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	/* The game's lobby takes the place's width, and sets its own. */
	.lobby {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	.lobby[hidden] {
		display: none;
	}
</style>
