<script lang="ts">
	// A description turn: the drawing before the player's in their chain, asked of the room as the
	// turn opens and drawn again stroke by stroke as it comes, over the field for what they see. A
	// blank drawing says nothing was drawn; one that didn't come says to describe what they imagine,
	// and is asked for again as the room comes back.
	import type { Drawing } from '@partydita/game-kit/draw/drawing';
	import type { DoodleChainPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import Sketch from '../parts/Sketch.svelte';
	import TextTurn from '../parts/TextTurn.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: DoodleChainPhaseViews['describe'];
		screen: Screen;
		play: Play;
		/** The description is on its way. */
		sending: boolean;
		/** What the room said, drawn where it shows. */
		note: Snippet;
	} = $props();

	const prev = $derived(screen.own?.prev);
	// The drawing's blob id, null for a blank one, undefined before the player's own view comes.
	const blob = $derived(prev?.kind === 'drawing' ? prev.drawing : undefined);

	let drawing = $state.raw<Drawing | undefined>();
	// When it came, on the server's clock, from when it's drawn again.
	let came = $state<number | null>(null);
	let missing = $state(false);

	$effect(() => {
		const id = blob;
		if (typeof id !== 'string' || !screen.live || drawing !== undefined) return;
		let gone = false;
		void play.blobs.get(id).then((got) => {
			if (gone) return;
			missing = got === undefined;
			if (got === undefined) return;
			drawing = got;
			came = play.clock.now();
		});
		return () => {
			gone = true;
		};
	});

	const shown = $derived(blob === null ? [] : drawing);
	const said = $derived.by(() => {
		if (blob === null) return play.t('describe.blank');
		if (drawing !== undefined) return '';
		return play.t(missing ? 'describe.missing' : 'describe.loading');
	});
</script>

<TextTurn
	{view}
	{screen}
	{play}
	{sending}
	help={play.t('describe.help')}
	hint={play.t('describe.hint')}
	{note}
>
	{#snippet above()}
		<div class="drawing">
			<Sketch
				drawing={shown}
				label={said === '' ? play.t('describe.drawing') : said}
				clock={play.clock}
				replay={came === null ? null : { since: came, ms: view.pace.drawing }}
				note={said}
			/>
		</div>
	{/snippet}
</TextTurn>

<style>
	/* As wide as the column, but never taller than a phone's height leaves room for the field. */
	.drawing {
		width: min(100%, calc(52dvh / var(--ui-scale)));
		margin-inline: auto;
	}

	/* On a phone, as large as leaves the field, "Listo" and who's done in sight under it, about 170 px
	   with the body's padding: whoever describes never scrolls between the drawing and the field. */
	:global(html:not([data-layout='computer'])) .drawing {
		width: min(100%, max(160px, var(--kit-body, 100dvh / var(--ui-scale)) - 170px));
	}

	/* Turned sideways, beside them, as tall as the body. */
	:global(html[data-sideways]) .drawing {
		width: max(120px, var(--kit-body, 100dvh / var(--ui-scale)) - var(--ui-space-4));
	}
</style>
