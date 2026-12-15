<script lang="ts">
	// Whom one who watches a round follows (follow.ts), under the match's banner: "You're watching
	// Beto", then the round's people's faces, each a button that follows them instead, the one followed
	// ringed, as anything picked is. Screen readers hear each by its name, "Watch Beto", the one
	// followed as pressed. The faces go after the words, or under them where the row has no room for
	// both, as on a phone.
	import { Face, Ring, type GameSeat, type GameTranslate } from '@partydita/game-kit';
	import type { en } from '../texts/en';

	let {
		t,
		people,
		followed,
		seatOf,
		nameOf,
		onfollow,
	}: {
		t: GameTranslate<typeof en>;
		/** The round's people the player may follow, by id, in the room's order. */
		people: readonly string[];
		/** The one they follow, one of them. */
		followed: string;
		seatOf: (id: string) => GameSeat | undefined;
		/** Who `id` is, by name. */
		nameOf: (id: string) => string;
		/** A press on `id`'s face. */
		onfollow: (id: string) => void;
	} = $props();
</script>

<div class="follow">
	<p class="who">{t('follow.watching', { name: nameOf(followed) })}</p>
	<ul class="faces">
		{#each people as id (id)}
			<li>
				<button
					type="button"
					class="face"
					aria-pressed={id === followed}
					aria-label={t('follow.switch', { name: nameOf(id) })}
					onclick={() => onfollow(id)}
				>
					<span class="ringed">
						<Face seat={seatOf(id)} {id} size={32} />
						{#if id === followed}
							<Ring radius="50%" />
						{/if}
					</span>
				</button>
			</li>
		{/each}
	</ul>
</div>

<style>
	.follow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--ui-space-2);
		margin-top: var(--ui-space-1);
	}

	.who {
		flex: 1 1 10rem;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-label);
		overflow-wrap: anywhere;
	}

	.faces {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* As big as a finger's target, the face in its middle, with room for its ring. */
	.face {
		display: grid;
		place-items: center;
		width: var(--ui-size-touch);
		height: var(--ui-size-touch);
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		cursor: pointer;
		/* No double-tap zoom, so a tap follows at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.face:active {
		transform: scale(0.94);
	}

	.face:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .face:focus:not(:focus-visible) {
		outline: none;
	}

	.ringed {
		position: relative;
		display: flex;
		border-radius: 50%;
	}
</style>
