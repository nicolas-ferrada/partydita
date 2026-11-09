<script lang="ts">
	// One row of the night's table, as the production client's: its place, the face, the name with
	// the games played and won under it, the icons of the first awards it took, each in its color, and
	// how many more, and the night's points. The icons and "+N" are one button, which unfolds in place
	// under the row every award it took, by its title and its game, and folds them at a second press,
	// where the production client named them on hover alone.
	import { Face, Icon, type GameSeat, type GameTranslate } from '@partydita/game-kit';
	import { iconsOf, type AwardMark } from '../table';
	import type { en } from '../texts/en';

	let {
		t,
		place,
		seat,
		left,
		label,
		name,
		line,
		points,
		marks,
	}: {
		t: GameTranslate<typeof en>;
		/** Its position in the server's order, from 1. */
		place: number;
		/** Their seat, or undefined for one who left or the audience's seat. */
		seat: GameSeat | undefined;
		/** Who they are where they have no seat, as the ceremony names them. */
		left: { readonly id: string; readonly name: string };
		/** Their name as the table says it, with "(you)". */
		label: string;
		/** Their name alone, as the button that unfolds their awards says it to a screen reader. */
		name: string;
		/** The games played and won, as "7 games · 4 wins". */
		line: string;
		/** Their night's points, written. */
		points: string;
		/** The awards they took, in their order. */
		marks: readonly AwardMark[];
	} = $props();

	const id = $props.id();
	let open = $state(false);
	const icons = $derived(iconsOf(marks));
</script>

{#snippet look(mark: AwardMark)}
	<span class={{ look: true, teases: mark.teases }}><Icon icon={mark.icon} size={18} /></span>
{/snippet}

<div class="row">
	<div class="line">
		<span class="place">{place}.</span>
		<Face {seat} {left} size={32} />
		<span class="who">
			<span class="name">{label}</span>
			<span class="detail">{line}</span>
		</span>
		{#if marks.length > 0}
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
		{/if}
		<span class="points">{points}</span>
	</div>
	{#if marks.length > 0}
		<ul id="{id}-awards" class="unfolded" hidden={!open}>
			{#each marks as mark (mark.id)}
				<li>
					{@render look(mark)}
					<span class="said">{t('tableAward', { title: mark.title, game: mark.game })}</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	/* The production client's row: 5 px over and under it, the place in a 30 px box, 800; the face,
	   32 px; 10 to the name, 700, over its line, muted 12; the icons, 18 px, 2 apart, and "+N",
	   muted 13/800, 4 after them; and 10 to the points, 900. Nothing in it wraps: a long name ends
	   in an ellipsis. */
	.row {
		padding: 5px 0;
	}

	.line {
		display: flex;
		align-items: center;
		min-width: 0;
	}

	.place {
		flex: none;
		width: 30px;
		font-weight: 800;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		margin-left: 10px;
	}

	.name,
	.detail {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name {
		font-weight: 700;
	}

	.detail {
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
		line-height: 1.33;
	}

	/* Gold for an award to be proud of, pink for one that teases, as the production client's. */
	.look {
		display: inline-flex;
		flex: none;
		color: var(--kit-yellow);
	}

	.look.teases {
		color: var(--kit-pink);
	}

	/* A finger's height, its icons where the production client's sit, and quiet until pressed. */
	.marks {
		display: inline-flex;
		flex: none;
		gap: 2px;
		align-items: center;
		height: 36px;
		margin: 0 0 0 4px;
		padding: 0 4px;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.marks:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	.marks:active,
	.marks[aria-expanded='true'] {
		background: rgb(255 255 255 / 10%);
	}

	.marks:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .marks:focus:not(:focus-visible) {
		outline: none;
	}

	.more {
		margin-left: 2px;
		color: rgb(255 255 255 / 70%);
		font-size: 13px;
		font-weight: 800;
		white-space: nowrap;
	}

	.points {
		flex: none;
		margin-left: 10px;
		font-weight: 900;
		white-space: nowrap;
	}

	/* Under the name, each award on a line of its own. */
	.unfolded {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 4px 0 2px;
		padding: 0 0 0 72px;
		list-style: none;
	}

	.unfolded[hidden] {
		display: none;
	}

	li {
		display: flex;
		gap: 8px;
		align-items: center;
		font-size: 13px;
		line-height: 1.33;
	}
</style>
