<script lang="ts">
	// A question, as the production client's: "Double points!" over one that counts double, beating
	// as it shows, ringed in yellow; its text, big, on the sky; while it's read alone, its options'
	// place, kept as they'll lie but unseen and out of reach, "Get ready…" in its middle, so that the
	// question never moves as they open; once they open, the options in the player's own order,
	// each coming in from the side after the one before, with the letter and the gradient of its place
	// on screen. The player answers once, with a tap, a click, the d-pad and A, or 1 to 4 and A to D on
	// a keyboard: the pick shows at once, ringed and the rest faded, then as the room holds it, and
	// "Answer sent", by a check in the mint of what's done, once the room has it, in a place kept
	// unseen from the question's first showing, so that nothing moves as it comes. The options stay
	// reachable once spent, so that the d-pad keeps its place.
	// Who answered shows under them, never what, in the table's row, which on a computer draws first,
	// under the header, with everyone's points, while the options lie two by two, larger. Someone in
	// the audience answers as its seat, each answer a vote: theirs shows at once, as the screen keeps
	// it, the rest stay open, and another press changes it until answering closes, which the line
	// under "Answer sent" says, its place kept as that one's. One who watches reads that they play
	// from the next question, as a round of a match only that they watch, over dimmed options they
	// can't press. No question takes the focus.
	import {
		AnswerTile,
		answerKeys,
		Enter,
		Icon,
		ICONS,
		Panel,
		Pop,
		TableRow,
		watchingLineOf,
		type ChoiceTap,
	} from '@partydita/game-kit';
	import { quizAnswer, type QuizPhaseViews } from '@partydita/protocol';
	import type { AskNote } from '../asks';
	import { optionOrder } from '../order';
	import { canAnswer, looksOf, shownAnswer } from '../pick';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { questionTable } from '../table';

	let {
		view,
		screen,
		play,
		reading,
		said,
		heard,
		sending,
		onwaiting,
	}: {
		view: QuizPhaseViews['question'];
		screen: Screen;
		play: Play;
		/** The question is read alone: its options are still closed, by the server's clock. */
		reading: boolean;
		/** What the room said of the player's last action that didn't go through. */
		said: AskNote | undefined;
		/** The player's private view as it came, to tell a newer one. */
		heard: unknown;
		/** The player's answer is on its way. */
		sending: boolean;
		/**
		 * Whether the question still waits on the player's pick, each time that changes: until they
		 * pick, for one who plays it. Where answering's last seconds tick.
		 */
		onwaiting?: (waits: boolean) => void;
	} = $props();

	const options = $derived(view.question.options);
	// Past this many characters, a question takes more than three lines on a phone, at a title's size.
	const LONG = 70;
	const order = $derived(optionOrder(screen.you, view.index, options.length));
	const playing = $derived(!screen.watching);
	const table = $derived(questionTable(view, { seatOf: play.seatOf, you: screen.you }));

	// Raw, so that the private view it holds stays the one that came, to tell a newer one by.
	let tapped = $state.raw<ChoiceTap<number> | null>(null);
	// In the audience, the vote the screen keeps, since no view says it.
	const picked = $derived.by(() => {
		if (!playing) return null;
		if (screen.inAudience) return play.votedOn(view.index);
		return shownAnswer(tapped, {
			index: view.index,
			own: screen.own,
			heard,
			failed: said?.ask === 'answer',
		});
	});
	const looks = $derived(
		looksOf(order, {
			picked,
			pressable: playing && screen.live,
			changeable: screen.inAudience,
		}),
	);
	const sent = $derived(picked !== null && !sending);

	const waits = $derived(playing && picked === null);
	$effect(() => onwaiting?.(waits));

	/** Answers with the option at `place` on screen, a vote in the audience, and says whether it did. */
	const answer = (place: number): boolean => {
		const choice = order[place];
		if (choice === undefined) return false;
		const at = { playing, live: screen.live, reading, picked, audience: screen.inAudience };
		const action = canAnswer(at, choice) ? quizAnswer(view, choice) : null;
		if (action === null) return false;
		if (screen.inAudience) {
			play.vote({ index: view.index, choice }, action);
		} else {
			tapped = { choice, question: view.index, heard };
			play.send('answer', action);
		}
		return true;
	};
</script>

{#snippet tile(place: number, option: number)}
	<AnswerTile
		kit={play.kit}
		{place}
		text={options[option] ?? ''}
		look={looks[place] ?? 'dimmed'}
		{...playing ? { onpick: () => void answer(place) } : {}}
	/>
{/snippet}

<div class="question" {@attach answerKeys(() => order.length, answer)}>
	{#if view.question.double}
		<div class="double">
			<Pop trigger={view.index} to={1.12} duration={600} within>
				<Panel highlight yellow>
					<p class="banner">{play.t('question.double')}</p>
				</Panel>
			</Pop>
		</div>
	{/if}
	<p class={{ text: true, long: view.question.text.length > LONG }}>{view.question.text}</p>
	<!-- Read alone, the options lie where they'll open, unseen and out of reach, so that their place
	     is theirs to the pixel, long words and Spanish included; as they open, they come in again,
	     from the side. -->
	<div class="place">
		<div class={{ kept: true, unseen: reading }} inert={reading}>
			{#if !playing}
				<div class="watching">
					<Panel><p>{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
				</div>
			{/if}
			<ul class="options">
				{#each order as option, place (place)}
					<li>
						{#if reading}
							{@render tile(place, option)}
						{:else}
							<Enter sideways offset={0.08} delay={70 * place}>
								{@render tile(place, option)}
							</Enter>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
		{#if reading}
			<p class="ready">{play.t('question.ready')}</p>
		{/if}
	</div>
	<!-- What a pick says is there from the question's first showing, unseen until it's said, so that
	     nothing moves as it comes; "Answer sent" in a line that's there before it says it, so that
	     screen readers hear it as it shows. -->
	{#if playing}
		<p class="sent" role="status">
			<span class={{ said: true, unseen: reading || !sent }}>
				<span class="check"><Icon icon={ICONS.checkCircle} size={18} /></span>
				<span>{play.t('question.sent')}</span>
			</span>
		</p>
		{#if screen.inAudience}
			<p class={{ change: true, unseen: reading || picked === null }}>
				{play.t('question.change')}
			</p>
		{/if}
	{/if}
	<!-- Read alone, it has no words, so that a phone shows nothing of it until the options open, as
	     before, while a computer keeps the table under the header. -->
	<div class={{ answered: true, reading }}>
		<TableRow
			kit={play.kit}
			chips={table.chips}
			words={reading ? undefined : play.t('question.answered', table.count)}
			points={(count) => play.t('points', { count })}
			marks={{ done: play.t('table.answered') }}
		/>
	</div>
</div>

<style>
	.question {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.double {
		margin-bottom: var(--ui-space-3);
	}

	/* The production client's banner keeps 8 px over and under its words, less than a panel's 16. */
	.banner {
		margin: -8px 0;
		font: var(--ui-text-heading);
		text-align: center;
	}

	.text {
		font: var(--ui-text-title);
		text-align: center;
		overflow-wrap: anywhere;
	}

	/* A long question on a phone, no bigger than a heading, so that its options show under it. */
	:global(html:not([data-layout='computer'])) .long {
		font: var(--ui-text-heading);
	}

	/* What's there once the options open, and "Get ready…" in its middle while it's kept. */
	.place {
		position: relative;
	}

	/* Unseen, which no tap, key, focus or screen reader reaches either, where the browser has no
	   inert too. */
	.unseen {
		visibility: hidden;
	}

	.ready {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}

	.watching {
		margin-top: var(--ui-space-4);
		font: var(--ui-text-label);
		text-align: center;
	}

	/* 8 px between options, besides the room each keeps for its ring, and 16 under the last. */
	.options {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: var(--ui-space-4) 0;
		padding: 0;
		list-style: none;
	}

	.watching + .options {
		margin-top: var(--ui-space-2);
	}

	.sent {
		display: flex;
		justify-content: center;
		margin-bottom: var(--ui-space-2);
		font: var(--ui-text-label);
	}

	.said {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.check {
		display: inline-flex;
		color: var(--ui-success);
	}

	/* Low on the sky, where its foot under a bubble takes the quieter words under 4.5:1: in the
	   theme's words. */
	.change {
		margin-bottom: var(--ui-space-2);
		font: var(--ui-text-small);
		text-align: center;
	}

	.answered {
		margin-top: var(--ui-space-2);
	}

	.sent + .answered,
	.change + .answered,
	.answered.reading {
		margin-top: 0;
	}

	/* On a computer, the options two by two, with their rings' room between them side by side too,
	   and larger: twice an option's least height, their words in the heading's type. */
	:global(html[data-layout='computer']) .question {
		--large: calc(2 * var(--ui-size-option));
	}

	:global(html[data-layout='computer']) .options {
		--ui-size-option: var(--large);
		--ui-text-option: var(--ui-text-heading);
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-2) var(--ui-space-4);
	}

	/* On a computer, the table's row draws first, under the header, the question under it. */
	:global(html[data-layout='computer']) .answered {
		order: -1;
		margin: 0 0 var(--ui-space-4);
	}

	/* On a phone turned sideways, whose height is short, the options two by two too, and the question
	   no bigger than a heading, so that they all show under it. */
	:global(html[data-sideways]) .text {
		font: var(--ui-text-heading);
	}

	:global(html[data-sideways]) .options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin: var(--ui-space-2) 0;
	}
</style>
