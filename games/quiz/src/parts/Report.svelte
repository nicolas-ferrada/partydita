<script lang="ts">
	// A revealed question's line with its report, as the production client's flag: what the line
	// says, and at its end, for those with a seat, the flag, which opens the three reasons in place
	// under it rather than over the screen. A second press, Back or the next question closes them,
	// sending nothing; a pick sends the report and closes them. Once the room takes it, the flag is
	// filled and opens nothing. The focus goes to the first reason as they open, and back to the flag
	// as they close, so that the d-pad keeps its place; the flag stays reachable once spent.
	import { Icon } from '@partydita/game-kit';
	import { QUIZ_REPORT_REASONS, type QuizReportReason } from '@partydita/protocol';
	import { tick, type Snippet } from 'svelte';
	import { FLAG_ICONS } from '../icons';
	import type { Play } from '../play';
	import type { Reporting } from '../report';

	let {
		play,
		reporting,
		index,
		seated,
		children,
	}: {
		play: Play;
		reporting: Reporting;
		/** The question it reports. */
		index: number;
		/** The player has a seat, and may report: one who watches has no flag. */
		seated: boolean;
		/** What the line says, before the flag. */
		children: Snippet;
	} = $props();

	const REASONS = {
		wrong: 'report.wrong',
		unclear: 'report.unclear',
		other: 'report.other',
	} as const;

	const id = $props.id();
	const open = $derived(seated && reporting.open === index);
	const taken = $derived(reporting.taken.includes(index));
	// Open, it still closes on a press.
	const spent = $derived(!open && (taken || reporting.busy));

	let area: HTMLElement | undefined;

	const hold = (node: HTMLElement): (() => void) => {
		area = node;
		return () => (area = undefined);
	};

	/** Moves the focus, once the screen shows the change, to the first that `selector` finds. */
	const focus = async (selector: string): Promise<void> => {
		await tick();
		area?.querySelector<HTMLElement>(selector)?.focus();
	};

	const press = (): void => {
		if (spent) return;
		reporting.press(index);
		void focus('.reason');
	};

	const pick = (reason: QuizReportReason): void => {
		reporting.pick(reason);
		void focus('.flag');
	};

	const back = (): void => {
		reporting.close();
		void focus('.flag');
	};

	// Back closes the reasons while they show, rather than take the player from the table.
	$effect(() => {
		return open ? play.claimBack(back) : undefined;
	});
</script>

<div class="report" {@attach hold}>
	<div class="line">
		<div class="says">{@render children()}</div>
		{#if seated}
			<button
				type="button"
				class="flag"
				aria-label={play.t('report.title')}
				title={play.t('report.title')}
				aria-expanded={open}
				aria-controls="{id}-reasons"
				aria-disabled={spent}
				onclick={press}
			>
				<Icon icon={taken ? FLAG_ICONS.filled : FLAG_ICONS.outlined} />
			</button>
		{/if}
	</div>
	{#if open}
		<div id="{id}-reasons" class="reasons">
			<p id="{id}-title" class="title">{play.t('report.title')}</p>
			<ul aria-labelledby="{id}-title">
				{#each QUIZ_REPORT_REASONS as reason (reason)}
					<li>
						<button type="button" class="reason" onclick={() => pick(reason)}>
							{play.t(REASONS[reason])}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<style>
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.says {
		flex: 1;
		min-width: 0;
	}

	/* As the rules' "?": a finger's size, its icon quiet. */
	.flag {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 40px;
		height: 40px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--kit-on-surface-variant);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.flag[aria-disabled='true'] {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	@media (hover: hover) {
		.flag[aria-disabled='false']:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	.flag[aria-disabled='false']:active {
		background: rgb(255 255 255 / 10%);
	}

	/* As a list that drops from a control, at the line's end, under the flag. */
	.reasons {
		box-sizing: border-box;
		width: max-content;
		max-width: min(100%, 280px);
		margin: 4px 0 0 auto;
		padding: 8px 0;
		border-radius: 4px;
		background: var(--kit-menu);
		box-shadow: 0 2px 6px rgb(0 0 0 / 30%);
	}

	.title {
		margin: 0;
		padding: 12px;
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		font-weight: 800;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.reason {
		display: flex;
		align-items: center;
		box-sizing: border-box;
		width: 100%;
		min-height: 48px;
		margin: 0;
		padding: 8px 12px;
		border: 0;
		background: transparent;
		color: var(--kit-on-surface);
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.reason:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	.reason:active {
		background: rgb(255 255 255 / 10%);
	}

	.flag:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 1px;
	}

	.reason:focus {
		outline: 3px solid #0b62d6;
		outline-offset: -3px;
	}

	:global(html:not([data-gamepad])) .flag:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .reason:focus:not(:focus-visible) {
		outline: none;
	}
</style>
