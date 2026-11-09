<script lang="ts">
	// The players' categories in a draw before round 1, as the production client's: a highlight runs
	// through them, slower and slower, and lands on the one the server drew, which then says it's
	// played. Never who wrote which: nobody learns that until the end. Where it can't spin, it holds
	// still on the drawn one from the start (`wheel.ts`), as on a screen that comes in late, and with
	// less motion asked for.
	import { lessMotion, Pop } from '@partydita/game-kit';
	import type { TuttiFruttiPhaseViews } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { highlightAt, landedAt, WHEEL_PAUSES_MS, wheelOf } from '../wheel';

	let {
		view,
		screen,
		play,
		onstep,
	}: {
		view: TuttiFruttiPhaseViews['category_draw'];
		screen: Screen;
		play: Play;
		/** Each step of the spin, `landed` on its last: where its ticks and its landing sound. */
		onstep?: (landed: boolean) => void;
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
</script>

<div class="phase">
	<p class="help">{play.t('draw.help')}</p>
	<ul class="wheel">
		{#each view.candidates as candidate, index (index)}
			<li class={{ pill: true, on: index === at }}>{candidate.name}</li>
		{/each}
	</ul>
	<div role="status">
		{#if played}
			<Pop trigger={played.id}>
				<p class="played">{play.t('draw.played', { name: played.name })}</p>
			</Pop>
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
		color: rgb(255 255 255 / 70%);
	}

	.wheel {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.pill {
		padding: 8px 12px;
		border: 1px solid var(--kit-sky);
		border-radius: 999px;
		background: rgb(255 255 255 / 6%);
		font-weight: 700;
	}

	.on {
		background: var(--kit-sky);
		color: var(--kit-ink);
	}

	.played {
		padding-top: 16px;
		font-size: 20px;
		font-weight: 900;
		line-height: 1.3;
		text-align: center;
	}
</style>
