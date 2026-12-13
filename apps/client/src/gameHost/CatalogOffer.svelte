<script lang="ts">
	// The offer a public room's catalog makes as one of its games is pressed, under the strip, in place
	// rather than over the screen, so that it needs no Back, as a lobby's chip opens its choices: the
	// game's name and its card's line; "Play it in your private room", which takes the player there
	// with the game, deaf to presses while their room is looked for; and "Cancel", which closes it,
	// the focus back on the game's tile. It opens with the focus on the way there, and why the room
	// didn't come shows under it, the way going again.
	import { Button, type I18n } from '@partydita/ui';
	import type { ListedGame } from './registry';

	let {
		i18n,
		id,
		game,
		busy = false,
		failure,
		onTake,
		onClose,
	}: {
		i18n: I18n;
		/** Its id, which the game's tile names as what it opens. */
		id: string;
		/** The game pressed in the catalog. */
		game: ListedGame;
		/** The player's room is being looked for. */
		busy?: boolean;
		/** Why it didn't come, in words, until the next press. */
		failure?: string | undefined;
		/** Takes the player to their private room with the game. */
		onTake: () => void;
		onClose: () => void;
	} = $props();

	let offer: HTMLElement | undefined;

	// As it opens, the focus goes to the way there, as a chip's choices take it.
	const focusFirst = (node: HTMLElement): void => {
		offer = node;
		node.querySelector('button')?.focus();
	};

	// The tile that opened it takes the focus back as it closes.
	const close = (): void => {
		const tile = offer?.ownerDocument.querySelector<HTMLElement>(
			`[aria-controls="${id}"][aria-expanded="true"]`,
		);
		onClose();
		tile?.focus();
	};
</script>

<div {id} class="offer" role="group" aria-labelledby="{id}-name" {@attach focusFirst}>
	<p id="{id}-name" class="name">{game.entry.name[i18n.locale]}</p>
	<p class="line">{game.entry.card.line[i18n.locale]}</p>
	<div class="actions">
		<Button variant="primary" {busy} onclick={onTake}>{i18n.t('table.playPrivate')}</Button>
		<Button variant="secondary" onclick={close}>{i18n.t('kit.cancel')}</Button>
	</div>
	{#if failure !== undefined}
		<p class="failure" role="alert">{failure}</p>
	{/if}
</div>

<style>
	p {
		margin: 0;
	}

	/* On a card under the strip, as the host's name over who picks is. */
	.offer {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.name {
		font: var(--ui-text-subheading);
	}

	.line {
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-1);
	}

	.failure {
		font: var(--ui-text-small);
	}
</style>
