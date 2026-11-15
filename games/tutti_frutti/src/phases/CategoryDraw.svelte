<script lang="ts">
	// The players' categories in a draw before round 1, as the production client's: a highlight runs
	// through them, slower and slower, and lands on the one the server drew, which then says it's
	// played, on a card that comes into sight. Never who wrote which: nobody learns that until the
	// end. Where it can't spin, it holds still on the drawn one from the start (`wheel.ts`), as on a
	// screen that comes in late, and with less motion asked for. The highlight is the one ring of
	// what's picked among choices, and the one it lands on gets its check. On a computer, under the
	// table's row, the categories lie two by two, as wide as the phase.
	import { Icon, ICONS, lessMotion, Pop, Ring } from '@partydita/game-kit';
	import type { TuttiFruttiPhaseViews } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { highlightAt, landedAt, WHEEL_PAUSES_MS, wheelOf } from '../wheel';

	let {
		view,
		screen,
		play,
		onstep,
		table,
	}: {
		view: TuttiFruttiPhaseViews['category_draw'];
		screen: Screen;
		play: Play;
		/** Each step of the spin, `landed` on its last: where its ticks and its landing sound. */
		onstep?: (landed: boolean) => void;
		/** The table's row. */
		table?: Snippet | undefined;
	} = $props();

	// Decided as the screen opens, with what's left of the draw then: it doesn't start over.
	const wheel = untrack(() =>
		wheelOf({
			candidates: view.candidates,
			drawn: view.drawn,
			deadline: screen.deadline,
			now: play.clock.now(),
			still: lessMotion(),
		}),
	);

	let step = $state(0);
	const at = $derived(highlightAt(wheel, view.candidates.length, step));
	const played = $derived(
		landedAt(wheel, step) && wheel.landing !== null ? view.candidates[wheel.landing] : undefined,
	);

	// One step after each pause, slower and slower, until it lands.
	$effect(() => {
		if (!wheel.spins) return;
		let taken = 0;
		let timer: number | undefined;
		const next = (): void => {
			timer = window.setTimeout(() => {
				taken += 1;
				step = taken;
				const landed = landedAt(wheel, taken);
				onstep?.(landed);
				if (!landed) next();
			}, WHEEL_PAUSES_MS[taken] ?? 0);
		};
		next();
		return () => window.clearTimeout(timer);
	});

	// What's played comes into sight under a long list, wherever it was scrolled to.
	const show = (node: HTMLElement): void => node.scrollIntoView({ block: 'nearest' });
</script>

<div class="phase">
	{@render table?.()}
	<p class="help">{play.t('draw.help')}</p>
	<ul class="wheel">
		{#each view.candidates as candidate, index (index)}
			{@const on = index === at}
			<li class={{ pill: true, on }}>
				<span class="name">{candidate.name}</span>
				{#if on && played}
					<span class="check"><Icon icon={ICONS.check} size={20} /></span>
				{/if}
				{#if on}
					<Ring radius="var(--ui-radius-option)" />
				{/if}
			</li>
		{/each}
	</ul>
	<div role="status">
		{#if played}
			<div class="played" {@attach show}>
				<Pop trigger={played.id}>
					<p class="words">
						<span class="star"><Icon icon={ICONS.star} size={24} /></span>
						<span>{play.t('draw.played', { name: played.name })}</span>
					</p>
				</Pop>
			</div>
		{/if}
	</div>
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
	}

	.help {
		font: var(--ui-text-body);
	}

	/* One under another, far enough apart for the ring outside each. */
	.wheel {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		margin: var(--ui-space-3) 0 0;
		padding: 0;
		list-style: none;
	}

	.pill {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-option);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-option);
		background: var(--ui-surface);
		font: var(--ui-text-option);
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.on {
		font-weight: 700;
	}

	.check {
		display: inline-flex;
		flex: none;
		color: var(--ui-success);
	}

	.played {
		margin-top: var(--ui-space-3);
		padding: var(--ui-space-5) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		scroll-margin-bottom: var(--ui-space-4);
	}

	.words {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-2);
		font: var(--ui-text-heading);
		text-align: center;
	}

	.star {
		display: inline-flex;
		color: var(--kit-yellow);
	}

	:global(html[data-layout='computer']) .phase {
		max-width: none;
	}

	:global(html[data-layout='computer']) .wheel {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
</style>
