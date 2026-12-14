<script lang="ts">
	// The shape of a game's screen while its module comes, laid out as game-kit lays every game out,
	// so that the game comes in where its shape stood rather than jumping from it: a column as wide as
	// a game's, the page's where it gives a game more room, with a phone's paddings or a computer's;
	// its header: the round's chip beside the game's words, a line under them and the chips of its
	// numbers; then its phase, a card over its main action and a line. Or a game's lobby's, as
	// game-kit's lobby lays it out as the game's world: the game's name and its line beside its
	// picture, over them "Recommended" and who picked the game where the lobby says so, its
	// description and "How to play", its options, and the foot's card at the place's foot, with the
	// faces of who's in the room and Start; on a phone, no picture where the place shows it over the
	// lobby already, "How to play" a round "?", the description two lines and the options one row; on
	// a computer, the picture at the right of the rest, staying in sight as the lobby's does, and
	// Start at the card's end. A public room's lobby is the game's short card alone, as the Zapping
	// draws it there: its name and its line, its wheel of games in the picture's place, under them on
	// a phone, and its line on how it plays, over the foot. Each game draws its own in its place,
	// coming in as its phases do.
	import { COLUMN_WIDTH } from '@partydita/game-kit/column';
	import { Skeleton } from '@partydita/ui';

	let {
		lobby = false,
		members = 4,
		recommended = false,
		pickedBy = false,
		strip = false,
		brief = false,
	}: {
		/** A game's lobby's shape, rather than a game's screen's. */
		lobby?: boolean;
		/** The lobby is the game's short card alone, as a public room's. */
		brief?: boolean;
		/** How many are in the room, whom a lobby lists, or a few where no room has said. */
		members?: number | undefined;
		/** The lobby's game is the one the table recommends, which it marks over the game's name. */
		recommended?: boolean;
		/**
		 * The lobby says who picked its game over its name, for everyone but the host where the host
		 * alone picks.
		 */
		pickedBy?: boolean;
		/**
		 * The place shows the games' pictures over the lobby, the game's among them: a phone's lobby
		 * draws none of its own.
		 */
		strip?: boolean;
	} = $props();

	// The faces the lobby's foot shows, as many as it does (game-kit's LobbyLayout).
	const faces = $derived(Array.from({ length: Math.min(members, 5) }, (_, index) => index));

	const chip = 'var(--ui-size-chip)';
</script>

<div
	class={{ frame: true, lobby, strip, brief: lobby && brief }}
	style:--column="var(--kit-column, {COLUMN_WIDTH}px)"
>
	{#if lobby}
		<div class="title">
			{#if recommended && !brief}
				<span class="mark"><Skeleton text="chip" width="7.5em" /></span>
			{/if}
			{#if pickedBy}
				<Skeleton text="chip" width="40%" />
			{/if}
			<Skeleton text="display" width="80%" />
			<Skeleton text="subheading" width="60%" />
		</div>
		{#if brief}
			<div class="stage"><span class="disc"><Skeleton round width="100%" /></span></div>
			<div class="pitch">
				<Skeleton text="label" width="95%" />
				<Skeleton text="label" width="55%" />
			</div>
		{:else}
			<div class="picture"><Skeleton surface height="100%" radius="tile" /></div>
		{/if}
		{#if !brief}
			<span class="how"><Skeleton round width="var(--ui-size-round)" /></span>
			<div class="about">
				<Skeleton text="body" width="95%" />
				<Skeleton text="body" width="70%" />
				<span class="rules">
					<Skeleton width="45%" height="var(--ui-size-control-small)" radius="buttonSmall" />
				</span>
			</div>
			<div class="options">
				<span class="setting">
					<Skeleton text="label" width="20%" />
					<Skeleton height="var(--ui-size-control)" radius="segmented" />
				</span>
				<span class="chips">
					<Skeleton height="var(--ui-size-option-chip)" radius="buttonSmall" />
				</span>
			</div>
		{/if}
		<div class="foot">
			<div class="card">
				<div class="who">
					<span class="faces">
						{#each faces as face (face)}
							<Skeleton round width="34px" />
						{/each}
					</span>
					<Skeleton text="label" width="30%" />
				</div>
				<div class="start">
					<Skeleton height="var(--ui-size-control)" radius="button" />
				</div>
			</div>
		</div>
	{:else}
		<div class="header">
			<div class="row">
				<Skeleton text="heading" width="40%" />
				<Skeleton width="calc(4 * {chip})" height={chip} radius="chip" />
			</div>
			<Skeleton text="small" width="45%" />
			<div class="row">
				<Skeleton width="calc(3.5 * {chip})" height={chip} radius="chip" />
				<Skeleton round width="var(--ui-size-round)" />
			</div>
		</div>
		<div class="phase">
			<Skeleton surface height="150px" radius="card" />
			<Skeleton height="var(--ui-size-control)" radius="button" />
			<Skeleton text="small" width="20%" />
		</div>
	{/if}
</div>

<style>
	/* The place's height, its parts a step apart, with a game's frame's paddings, a phone's or a
	   computer's, within the width of a game's column. */
	.frame {
		--pad-top: var(--ui-space-4);
		--pad-side: var(--ui-space-4);
		--pad-foot: var(--ui-space-5);
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-5);
		width: 100%;
		max-width: var(--column);
		margin: 0 auto;
		padding: var(--pad-top) var(--pad-side) var(--pad-foot);
	}

	:global(html[data-layout='computer']) .frame {
		--pad-top: var(--ui-space-6);
		--pad-side: var(--ui-space-7);
		--pad-foot: var(--ui-space-6);
	}

	.header,
	.phase {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.phase {
		align-items: center;
		gap: var(--ui-space-4);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}

	/* On a computer, the phase in the middle of the place's height under the header. */
	:global(html[data-layout='computer']) .phase {
		margin-block: auto;
	}

	/* A lobby, as game-kit lays one out as the game's world, its pieces apart by the same margins, in
	   a place that has its own sides already: on a phone, the name and the picture side by side over
	   the rest, and the foot's card at the end of the place's height. */
	.lobby {
		--picture: clamp(96px, calc(34vw / var(--ui-scale)), 168px);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-rows: auto auto auto 1fr auto;
		grid-template-areas:
			'title picture'
			'about about'
			'options options'
			'. .'
			'foot foot';
		gap: 0 var(--ui-space-4);
		padding: 0;
	}

	.title {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--ui-space-1);
		grid-area: title;
	}

	/* "Recommended", as tall as the lobby's chip, its words' line and its padding. */
	.mark {
		display: flex;
		padding: 2px 0;
	}

	.picture {
		grid-area: picture;
		width: var(--picture);
		aspect-ratio: 1 / 1;
	}

	/* A public room's short card, as the Zapping draws it: the name across the column, its wheel
	   under it in what the card leaves over the foot, a disc about as big as the wheel, and its line
	   on how it plays under it. */
	.brief {
		grid-template-rows: auto 1fr auto auto;
		grid-template-areas:
			'title title'
			'stage stage'
			'pitch pitch'
			'foot foot';
	}

	.stage {
		display: flex;
		align-items: center;
		justify-content: center;
		grid-area: stage;
		min-height: var(--picture);
		margin-top: var(--ui-space-4);
	}

	.disc {
		display: block;
		width: min(90%, calc(2 * var(--picture)));
		aspect-ratio: 1 / 1;
	}

	.pitch {
		display: flex;
		flex-direction: column;
		grid-area: pitch;
		margin-top: var(--ui-space-4);
	}

	/* Each layout's own pieces: a computer's "How to play" and its options' label over its control,
	   and a phone's round "?" and its options' one row. */
	.rules,
	.setting {
		display: contents;
	}

	.how,
	.chips {
		display: none;
	}

	/* On a phone, "How to play" a round "?", at the end of the name's row where the place shows the
	   picture over the lobby already, which it then draws none of, and over the picture's foot
	   elsewhere; the options one row of chips; and on a short phone, the pieces closer. */
	:global(html:not([data-layout='computer'])) .rules,
	:global(html:not([data-layout='computer'])) .setting {
		display: none;
	}

	:global(html:not([data-layout='computer'])) .chips {
		display: contents;
	}

	:global(html:not([data-layout='computer'])) .how {
		display: block;
		grid-area: picture;
		align-self: start;
		justify-self: end;
		margin: calc(var(--picture) - var(--ui-size-round) - var(--ui-space-1)) var(--ui-space-1) 0 0;
	}

	:global(html:not([data-layout='computer'])) .strip {
		grid-template-areas:
			'title how'
			'about about'
			'options options'
			'. .'
			'foot foot';
	}

	:global(html:not([data-layout='computer'])) .strip .picture {
		display: none;
	}

	:global(html:not([data-layout='computer'])) .strip .how {
		grid-area: how;
		align-self: center;
		margin: 0;
	}

	:global(html:not([data-layout='computer'])[data-short~='700']) .about,
	:global(html:not([data-layout='computer'])[data-short~='700']) .options {
		margin-top: var(--ui-space-3);
	}

	.about,
	.options {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-3);
		grid-area: about;
		margin-top: var(--ui-space-4);
	}

	.options {
		align-items: stretch;
		gap: var(--ui-space-2);
		grid-area: options;
	}

	.foot {
		grid-area: foot;
		padding: var(--ui-space-3) 0 calc(var(--ui-space-3) + env(safe-area-inset-bottom));
	}

	/* Who's in the room and Start in one row, as the foot's; on a phone, the faces over how many,
	   as many whole faces as fit, and Start as wide. */
	.card {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-foot);
	}

	.who {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
		min-height: var(--ui-size-touch);
	}

	.faces {
		display: inline-flex;
	}

	.faces > :global(* + *) {
		margin-left: calc(-1 * var(--ui-space-2));
	}

	.start {
		flex: 1 1 0;
	}

	:global(html:not([data-layout='computer'])) .who {
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
	}

	:global(html:not([data-layout='computer'])) .faces {
		flex-wrap: wrap;
		max-width: 100%;
		height: 34px;
		overflow: hidden;
	}

	/* On a computer, the picture at the right of the rest, and Start at the foot's card's end. */
	:global(html[data-layout='computer']) .lobby {
		grid-template-columns: minmax(0, 1fr) min(38%, 380px);
		grid-template-areas:
			'title picture'
			'about picture'
			'options picture'
			'. picture'
			'foot foot';
		column-gap: var(--ui-space-7);
	}

	:global(html[data-layout='computer']) .picture {
		position: sticky;
		top: var(--ui-space-6);
		width: 100%;
	}

	/* A public room's: the wheel in the picture's square, its line with the name. */
	:global(html[data-layout='computer']) .brief {
		grid-template-rows: auto auto 1fr auto;
		grid-template-areas:
			'title stage'
			'pitch stage'
			'. stage'
			'foot foot';
	}

	:global(html[data-layout='computer']) .stage {
		align-self: start;
		min-height: 0;
		margin-top: 0;
		aspect-ratio: 1 / 1;
	}

	:global(html[data-layout='computer']) .disc {
		width: 77%;
	}

	:global(html[data-layout='computer']) .about {
		margin-top: var(--ui-space-5);
	}

	:global(html[data-layout='computer']) .foot {
		padding-bottom: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .card {
		padding: var(--ui-space-3) var(--ui-space-3) var(--ui-space-3) var(--ui-space-5);
	}

	:global(html[data-layout='computer']) .who {
		flex: 1;
	}

	:global(html[data-layout='computer']) .start {
		flex: 0 1 auto;
		width: min(100%, var(--ui-size-aside));
	}
</style>
