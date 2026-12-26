<script lang="ts">
	// The writing, the first turn: a phrase for someone to draw, with an idea from the deck under the
	// field, which goes into it as if typed, and "Another phrase", with how many are left, dimmed
	// while one is asked for and once none are.
	import { GameButton, Icon, ICONS } from '@partydita/game-kit';
	import { doodleAskIdea, type DoodleChainPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import TextTurn from '../parts/TextTurn.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		asking,
		note,
	}: {
		view: DoodleChainPhaseViews['write'];
		screen: Screen;
		play: Play;
		/** The phrase is on its way. */
		sending: boolean;
		/** Another idea is asked for. */
		asking: boolean;
		/** What the room said, drawn where it shows. */
		note: Snippet;
	} = $props();

	const idea = $derived(screen.own?.idea ?? null);
	const left = $derived(screen.own?.ideasLeft ?? 0);

	const another = (): void => {
		if (!screen.live || asking || left === 0) return;
		play.sound.play('tap');
		void play.send('idea', doodleAskIdea(view.turn));
	};
</script>

<TextTurn
	{view}
	{screen}
	{play}
	{sending}
	help={play.t('write.help')}
	hint={play.t('write.hint')}
	{note}
>
	{#snippet below(take: (text: string) => void)}
		{#if idea !== null}
			<div class="ideas">
				<p class="offer">{play.t('write.ideas')}</p>
				<button type="button" class="idea" onclick={() => take(idea)}>
					<span class="bulb"><Icon icon={ICONS.lightbulb} size={20} /></span>
					<span>{idea}</span>
				</button>
				<GameButton
					look="secondary"
					small
					narrow
					disabled={!screen.live || asking || left === 0}
					onclick={another}
				>
					{#if left === 0}
						{play.t('write.noMore')}
					{:else if left === 1}
						{play.t('write.anotherOne')}
					{:else}
						{play.t('write.another', { count: left })}
					{/if}
				</GameButton>
			</div>
		{/if}
	{/snippet}
</TextTurn>

<style>
	.ideas {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.offer {
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-small);
	}

	/* The idea as a card to tap, the bulb before its words, as Rate's. */
	.idea {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-option);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-option);
		text-align: start;
		overflow-wrap: anywhere;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.idea:focus-visible {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	.bulb {
		display: flex;
		flex: none;
		color: var(--ui-primary);
	}

	/* On a phone turned sideways, the idea and "Another" in a row under the offer. */
	:global(html[data-sideways]) .ideas {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--ui-space-1) var(--ui-space-2);
	}

	:global(html[data-sideways]) .offer {
		grid-column: 1 / -1;
	}
</style>
