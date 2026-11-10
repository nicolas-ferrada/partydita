<script lang="ts">
	// The stream page, as OBS lays it over the streamer's scene: transparent around what it draws, on
	// a 16:9 stage laid out once and scaled evenly to fit the source, centered. While it waits for its
	// owner's room, the app's name and that it waits for the game; once its link no longer works,
	// that it doesn't, and how to get a new one. In the room, its players at the stage's left, in the
	// room's order, each with their avatar in their rank's ring, their name as the room shows it, the
	// host's crown, dimmed while away, and the LIVE chip on whoever is live; in the middle, that it
	// waits for the game. Nothing on it takes the focus or a press: nobody can press anything in OBS.
	import type { StreamStay, Translate } from '@partydita/core';
	import { LiveChip, MemberFace } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import { membersOf } from '../roomMembers';
	import { fitStage, STAGE } from './stage';

	let {
		t,
		stay,
	}: {
		/** The page's texts, in the link's language. */
		t: Translate;
		/** Where the stream screen's stay stands, which the page draws. */
		stay: Pick<StreamStay, 'subscribe'>;
	} = $props();

	const stand = $derived(fromStore(stay));
	const shown = $derived(stand.current);
	const members = $derived(shown.phase === 'in' ? membersOf(shown.room) : []);
	// The source's size, which OBS gives the page: the stage's own until the page says it.
	let width = $state<number>(STAGE.width);
	let height = $state<number>(STAGE.height);
	const fit = $derived(fitStage(width, height));
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} />

<div class="page">
	<div
		class="stage"
		data-stream={shown.phase}
		style:width="{STAGE.width}px"
		style:height="{STAGE.height}px"
		style:transform="translate({fit.x}px, {fit.y}px) scale({fit.scale})"
	>
		{#if shown.phase === 'in'}
			<ul class="players" aria-label={t('room.members')}>
				{#each members as member (member.id)}
					<li class={{ away: member.away }}>
						<MemberFace {member} size={32} label={t('avatar.label', { name: member.name })} />
						<span class="name">{member.name}</span>
						{#if member.live}
							<LiveChip
								text={t('live.chip')}
								label={t('live.memberLabel', { name: member.name })}
							/>
						{/if}
					</li>
				{/each}
			</ul>
			<div class="middle">
				<p class="note">{t('stream.waiting')}</p>
			</div>
		{:else}
			<div class="card">
				<h1>{t('app.name')}</h1>
				<p>{t(shown.phase === 'bad_link' ? 'stream.badLink' : 'stream.waiting')}</p>
			</div>
		{/if}
	</div>
</div>

<style>
	/* OBS lays the page over the scene: nothing of it is painted but what it draws. */
	:global(html),
	:global(body) {
		background: transparent;
	}

	:global(html) {
		color-scheme: light;
	}

	/* The page, which never scrolls, whatever the source's size: the stage takes what fits. */
	.page {
		position: fixed;
		inset: 0;
		overflow: hidden;
		user-select: none;
	}

	/* Laid out at its own size and scaled from its top left: the stage is the same at any source's
	   size, only bigger or smaller. */
	.stage {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		grid-template-columns: 240px 1fr;
		box-sizing: border-box;
		padding: 16px;
		gap: 16px;
		color: #fff;
		transform-origin: 0 0;
	}

	/* In the plaza's ink, as the room's panel, so that the names read over any scene. */
	.players,
	.note,
	.card {
		background: rgb(29 20 64 / 88%);
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	/* Twelve players fit the stage's height, one under the other. */
	.players {
		display: flex;
		flex-direction: column;
		align-self: start;
		gap: 8px;
		min-width: 0;
		max-height: 100%;
		margin: 0;
		padding: 10px 12px;
		box-sizing: border-box;
		overflow: hidden;
		border-radius: 16px;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 32px;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		font-size: 1rem;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The avatar dims itself: the name dims with it. */
	.away .name {
		opacity: 0.55;
	}

	.middle {
		display: grid;
		place-items: center;
		min-width: 0;
	}

	.note {
		margin: 0;
		padding: 10px 20px;
		border-radius: 999px;
		font-size: 1.25rem;
		font-weight: 700;
	}

	/* Waiting, or a link that no longer works: in the middle of the stage, alone. */
	.card {
		grid-column: 1 / -1;
		place-self: center;
		max-width: 640px;
		padding: 24px 40px;
		border-radius: 24px;
		text-align: center;
	}

	h1 {
		margin: 0;
		font-size: 2.5rem;
		font-weight: 700;
		line-height: 1.1;
	}

	.card p {
		margin: 8px 0 0;
		font-size: 1.25rem;
		font-weight: 700;
		color: rgb(255 255 255 / 80%);
	}
</style>
