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

	/* A round button, as the rules' "?": the surface's, its icon quiet, and at the one look of what
	   can't be used once spent. */
	.flag {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-muted);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.flag[aria-disabled='true'] {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	@media (hover: hover) {
		.flag[aria-disabled='false']:hover {
			color: var(--ui-text);
		}
	}

	.flag[aria-disabled='false']:active {
		transform: scale(0.97);
	}

	/* As a list that drops from a control, at the line's end, under the flag, on a sheet. */
	.reasons {
		box-sizing: border-box;
		width: max-content;
		max-width: min(100%, 280px);
		margin: var(--ui-space-1) 0 0 auto;
		padding: var(--ui-space-2) 0;
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
	}

	.title {
		margin: 0;
		padding: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-label);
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
		min-height: var(--ui-size-touch);
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-3);
		border: 0;
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Under a mouse, a shade of the theme's words, as a row's; a press a little more. */
	@media (hover: hover) {
		.reason:hover {
			background: rgb(var(--ui-text-rgb) / 8%);
		}
	}

	.reason:active {
		background: rgb(var(--ui-text-rgb) / 12%);
	}

	.flag:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* Inside the reason, as wide as the list: outside, it would stand past the list's edges. */
	.reason:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	:global(html:not([data-gamepad])) .flag:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .reason:focus:not(:focus-visible) {
		outline: none;
	}
</style>
