<script lang="ts">
	// The discussion, when the options have one: the players talk it over, each points at who they
	// suspect for everyone to see, and says they're ready to vote. The clues stay in sight. The host
	// may open the vote early, asked first.
	import { Button } from '@partydita/game-kit';
	import {
		impostorMarkSuspect,
		impostorReadyToVote,
		impostorStartVote,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { suspectedBy } from '../ballot';
	import { lineUp } from '../lineUp';
	import Card from '../parts/Card.svelte';
	import Confirm from '../parts/Confirm.svelte';
	import Pick from '../parts/Pick.svelte';
	import Turns from '../parts/Turns.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		atTable,
		waiting,
		note,
	}: {
		view: ImpostorPhaseViews['discussion'];
		screen: Screen;
		play: Play;
		/** Who the strip shows at the table, from left to right, while it shows. */
		atTable: readonly string[];
		/** A mark or "Ready to vote" is on its way. */
		waiting: { readonly mark: boolean; readonly ready: boolean };
		note: Snippet;
	} = $props();

	const players = $derived(lineUp(view.players, atTable));
	const by = $derived(suspectedBy(view));
	const marked = $derived(
		Object.prototype.hasOwnProperty.call(view.suspicions, screen.you)
			? (view.suspicions[screen.you] ?? null)
			: null,
	);
	const ready = $derived(view.ready.includes(screen.you));
	const names = (ids: readonly string[]): string => ids.map((id) => play.nameOf(id)).join(', ');

	const mark = (id: string): void => {
		play.send('mark', impostorMarkSuspect(view.round, marked === id ? null : id));
	};
</script>

<div class="phase">
	<h2>{play.t('discussion.title')}</h2>
	{#if !screen.watching}
		<p class="hint">{play.t('discussion.hint')}</p>
	{/if}
	<ul class="players">
		{#each players as id (id)}
			{@const suspecting = by.get(id) ?? []}
			<li>
				<Pick
					{id}
					{play}
					pressed={marked === id}
					onpick={screen.watching || id === screen.you ? undefined : () => mark(id)}
					disabled={!screen.live || waiting.mark}
				>
					{#if suspecting.length > 0}
						<span class="by">{play.t('discussion.suspectedBy', { names: names(suspecting) })}</span>
					{/if}
				</Pick>
			</li>
		{/each}
	</ul>
	{@render note()}
	{#if !screen.watching}
		{#if ready}
			<p class="lead" role="status">{play.t('discussion.isReady')}</p>
		{:else}
			<div class="go">
				<Button
					big
					disabled={!screen.live || waiting.ready}
					onclick={() => play.send('ready', impostorReadyToVote(view.round))}
				>
					{play.t('discussion.ready')}
				</Button>
			</div>
		{/if}
	{/if}
	<p class="count">
		{play.t('discussion.count', { ready: view.ready.length, total: view.players.length })}
	</p>
	{#if !screen.watching}
		<Card card={screen.card} hideWord={view.options.hideWord} {play} small />
	{/if}
	<Turns {view} now={null} {play} />
	{#if screen.hosting}
		<Confirm
			label={play.t('discussion.startVote')}
			question={play.t('discussion.startVoteAsk')}
			confirm={play.t('discussion.startVote')}
			cancel={play.t('ask.cancel')}
			disabled={!screen.live}
			claimBack={play.claimBack}
			onconfirm={() => play.send('startVote', impostorStartVote(view.round))}
		/>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	h2 {
		margin: 0;
		font-size: 1.25rem;
	}

	p {
		margin: 0;
	}

	.hint,
	.count {
		font-size: 0.9375rem;
		opacity: 0.85;
	}

	.players {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.by {
		font-size: 0.8125rem;
		opacity: 0.85;
	}

	.lead {
		text-align: center;
	}

	.go {
		display: flex;
	}
</style>
