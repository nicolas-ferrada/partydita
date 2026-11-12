<script lang="ts">
	// The awards one took, at the end of their row on the night's table, as the production client's:
	// the icons of the first few, each in its color, and how many more, as one button, which unfolds
	// under the row every award they took, by its title and its game, and folds them at a second
	// press, where the production client named them on hover alone.
	import { Icon, type GameTranslate } from '@partydita/game-kit';
	import { iconsOf, type AwardMark } from '../table';
	import type { en } from '../texts/en';

	let {
		t,
		name,
		marks,
	}: {
		t: GameTranslate<typeof en>;
		/** Their name alone, as the button says it to a screen reader. */
		name: string;
		/** The awards they took, in their order: one at least. */
		marks: readonly AwardMark[];
	} = $props();

	const id = $props.id();
	let open = $state(false);
	const icons = $derived(iconsOf(marks));
</script>

{#snippet look(mark: AwardMark)}
	<span class={{ look: true, teases: mark.teases }}><Icon icon={mark.icon} size={18} /></span>
{/snippet}

<button
	type="button"
	class="marks"
	aria-label={t('tableAwardsOf', { name })}
	aria-expanded={open}
	aria-controls="{id}-awards"
	onclick={() => (open = !open)}
>
	{#each icons.shown as mark (mark.id)}
		{@render look(mark)}
	{/each}
	{#if icons.more > 0}
		<span class="more">{t('tableMore', { count: icons.more })}</span>
	{/if}
</button>
<ul id="{id}-awards" class="unfolded" hidden={!open}>
	{#each marks as mark (mark.id)}
		<li>
			{@render look(mark)}
			<span class="said">{t('tableAward', { title: mark.title, game: mark.game })}</span>
		</li>
	{/each}
</ul>

<style>
	/* Gold for an award to be proud of, pink for one that teases, as the production client's. */
	.look {
		display: inline-flex;
		flex: none;
		color: var(--kit-yellow);
	}

	.look.teases {
		color: var(--kit-pink);
	}

	/* Its icons 2 px apart and "+N" after them, quiet until pressed, before the row's points. */
	.marks {
		display: inline-flex;
		flex: none;
		gap: 2px;
		align-items: center;
		min-height: 36px;
		margin: 0 var(--ui-space-2) 0 var(--ui-space-1);
		padding: 0 var(--ui-space-1);
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Never smaller than a finger, where the pointer is one. */
	@media (pointer: coarse) {
		.marks {
			min-height: var(--ui-size-touch);
		}
	}

	@media (hover: hover) {
		.marks:hover {
			background: var(--ui-raised);
		}
	}

	.marks:active,
	.marks[aria-expanded='true'] {
		background: var(--ui-raised);
	}

	.marks:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .marks:focus:not(:focus-visible) {
		outline: none;
	}

	.more {
		margin-left: 2px;
		color: var(--ui-muted);
		font: var(--ui-text-chip);
		white-space: nowrap;
	}

	/* Under the whole row, each award on a line of its own. */
	.unfolded {
		display: flex;
		flex: 0 0 100%;
		flex-direction: column;
		order: 1;
		gap: var(--ui-space-1);
		margin: var(--ui-space-1) 0 var(--ui-space-2);
		padding: 0 0 0 var(--ui-space-7);
		list-style: none;
	}

	.unfolded[hidden] {
		display: none;
	}

	li {
		display: flex;
		gap: var(--ui-space-2);
		align-items: center;
		font: var(--ui-text-small);
	}
</style>
