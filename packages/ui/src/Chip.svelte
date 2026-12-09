<script lang="ts">
	// A short label on a pill, which nothing presses: a round's count, a level, how many watch. Its
	// forms: plain, on the raised tone; live, filled in the danger tone with ink words, while someone
	// streams; team, filled in the tip's pink with ink words, for one of Partydita's team; primary,
	// filled in the primary's yellow with ink words, as the night's final, which counts double; online, a
	// dot before its words; and the audience's counter, the eye and how many are in the audience. Its words come from whoever draws it: the short ones it shows, and, where they
	// say more, the full ones screen readers hear in their place. Within a line of words, as after a
	// name, it's no taller than the line, so that a row never grows by it.
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';

	let {
		text,
		label,
		icon,
		live = false,
		team = false,
		primary = false,
		online = false,
		inline = false,
	}: {
		/** What it shows, as "Lv 7" or "3". */
		text: string;
		/** What screen readers hear instead, where the words it shows say less, as "Level 7". */
		label?: string | undefined;
		/** A chrome icon before its words, as the audience counter's eye. */
		icon?: IconName | undefined;
		/** Someone streams: filled in the danger tone. */
		live?: boolean;
		/** One of Partydita's team: filled in the tip's pink. */
		team?: boolean;
		/** What stands out of the rest, as the night's final: filled in the primary's yellow. */
		primary?: boolean;
		/** Someone is here: a dot before its words. */
		online?: boolean;
		/** Within a line of words, and no taller than it. */
		inline?: boolean;
	} = $props();
</script>

<span class={{ chip: true, live, team, primary, inline }}
	>{#if online}<span class="dot"></span>{/if}{#if icon}<Icon name={icon} small />{/if}<span
		aria-hidden={label === undefined ? undefined : 'true'}>{text}</span
	>{#if label !== undefined}<span class="label">{label}</span>{/if}</span
>

<style>
	.chip {
		position: relative;
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		white-space: nowrap;
	}

	.live {
		background: var(--ui-danger);
		color: var(--ui-ink);
	}

	.team {
		background: var(--ui-tip);
		color: var(--ui-ink);
	}

	.primary {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	/* Its words' height and a hair around them, so the line it sits in keeps its height. */
	.inline {
		gap: var(--ui-space-1);
		height: auto;
		padding: 1px var(--ui-space-2);
		line-height: 1.2;
	}

	.dot {
		flex: none;
		width: var(--ui-size-dot);
		height: var(--ui-size-dot);
		border-radius: 50%;
		background: var(--ui-success);
	}

	/* For screen readers only. */
	.label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
