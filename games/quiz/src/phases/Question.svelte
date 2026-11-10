<script lang="ts">
	// A question, as the production client's: "Double points!" over one that counts double, beating
	// as it shows; its text in a panel, big; while it's read alone, "Get ready…" under it, and its
	// options aren't drawn; once they open, the options in the player's own order, each coming in
	// from the side after the one before, with the letter and the color of its place on screen. The
	// player answers once, with a tap, a click, the d-pad and A, or 1 to 4 and A to D on a keyboard:
	// the pick shows at once, ringed and the rest dimmed, then as the room holds it, and "Answer sent"
	// once the room has it. The options stay reachable once spent, so that the d-pad keeps its place.
	// Who answered shows under them, never what. Someone in the audience answers as its seat, each
	// answer a vote: theirs shows at once, as the screen keeps it, the rest stay open, and another
	// press changes it until answering closes, which the line under "Answer sent" says. One who
	// watches reads that they play from the next question, over dimmed options they can't press. On a
	// stream page, which has no private view, no option shows as their pick: once the room says they
	// answered, every option is dimmed, and "Answer sent" shows over "Hidden on stream", as the
	// production client covers it. No question takes the focus.
	import {
		AnswerTile,
		DoneRow,
		Enter,
		HiddenOnStream,
		Icon,
		ICONS,
		Panel,
		Pop,
		type ChoiceTap,
	} from '@partydita/game-kit';
	import { quizAnswer, type QuizPhaseViews } from '@partydita/protocol';
	import type { AskNote } from '../asks';
	import { answerKeys } from '../keys';
	import { optionOrder } from '../order';
	import { canAnswer, looksOf, shownAnswer } from '../pick';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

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
		 * pick, for one who plays it, or on a stream page until the room says they answered. Where
		 * answering's last seconds tick.
		 */
		onwaiting?: (waits: boolean) => void;
	} = $props();

	const options = $derived(view.question.options);
	const order = $derived(optionOrder(screen.you, view.index, options.length));
	const playing = $derived(!screen.watching);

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
	// On a stream page, which has no private view, that they answered, as the room says to everyone.
	const sentOnStream = $derived(screen.onStream && playing && view.answered.includes(screen.you));
	const looks = $derived(
		looksOf(order, {
			picked,
			pressable: playing && screen.live && !sentOnStream,
			changeable: screen.inAudience,
		}),
	);
	const sent = $derived((picked !== null && !sending) || sentOnStream);

	const waits = $derived(playing && picked === null && !sentOnStream);
	$effect(() => onwaiting?.(waits));

	/** Answers with the option at `place` on screen, a vote in the audience, and says whether it did. */
	const answer = (place: number): boolean => {
		const choice = order[place];
		if (choice === undefined || sentOnStream) return false;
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

<div class="question" {@attach answerKeys(() => order.length, answer)}>
	{#if view.question.double}
		<div class="double">
			<Pop trigger={view.index} to={1.12} duration={600}>
				<Panel highlight yellow>
					<p class="banner">{play.t('question.double')}</p>
				</Panel>
			</Pop>
		</div>
	{/if}
	<Panel>
		<p class="text">{view.question.text}</p>
	</Panel>
	{#if reading}
		<p class="ready">{play.t('question.ready')}</p>
	{:else}
		{#if !playing}
			<div class="watching">
				<Panel><p>{play.t('watching')}</p></Panel>
			</div>
		{/if}
		<ul class="options">
			{#each order as option, place (place)}
				<li>
					<Enter sideways offset={0.08} delay={70 * place}>
						<AnswerTile
							kit={play.kit}
							{place}
							text={options[option] ?? ''}
							look={looks[place] ?? 'dimmed'}
							{...playing ? { onpick: () => void answer(place) } : {}}
						/>
					</Enter>
				</li>
			{/each}
		</ul>
		{#if sent}
			<p class="sent" role="status">
				<Icon icon={ICONS.checkCircle} size={18} />
				<span>{play.t('question.sent')}</span>
			</p>
		{/if}
		{#if screen.inAudience && picked !== null}
			<p class="change">{play.t('question.change')}</p>
		{/if}
		{#if sentOnStream}
			<p class="covered"><HiddenOnStream kit={play.kit} compact /></p>
		{/if}
		<div class="answered">
			<DoneRow
				players={view.players}
				done={view.answered}
				seatOf={play.seatOf}
				words={(count) => play.t('question.answered', count)}
			/>
		</div>
	{/if}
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
		margin-bottom: 10px;
	}

	/* The production client's banner keeps 8 px over and under its words, less than a panel's 14. */
	.banner {
		margin: -6px 0;
		font-size: 20px;
		font-weight: 900;
		text-align: center;
	}

	.text {
		font-size: 24px;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
	}

	.ready {
		margin-top: 14px;
		color: rgb(255 255 255 / 70%);
		text-align: center;
	}

	.watching {
		margin-top: 14px;
		font-weight: 700;
		text-align: center;
	}

	/* 8 px under each option, and 8 more under the last. */
	.options {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 14px 0 16px;
		padding: 0;
		list-style: none;
	}

	.watching + .options {
		margin-top: 8px;
	}

	.sent {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		margin-bottom: 8px;
		font-weight: 700;
	}

	.covered {
		margin-bottom: 8px;
		text-align: center;
	}

	.change {
		margin-bottom: 8px;
		color: rgb(255 255 255 / 70%);
		text-align: center;
	}

	.answered {
		margin-top: 8px;
	}

	.sent + .answered,
	.covered + .answered,
	.change + .answered {
		margin-top: 0;
	}
</style>
