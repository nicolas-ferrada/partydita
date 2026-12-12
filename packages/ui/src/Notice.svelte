<script lang="ts">
	// The one notice: something the player should know, at the top of the screen under the chip and
	// the gear, as that a new version is ready or that the room reconnects: an icon in its disc, its
	// words, a quieter line under them where it has one, and at most one action, at its end, which
	// screen readers hear with the words. On a phone, as wide as the screen leaves it; on a computer,
	// in the middle and as wide as its words, up to 600 px. It never takes the focus: Tab and the
	// d-pad reach its action as any other. Screen readers hear it from the status it shows in, which
	// is there before it, so that they read it as it comes. Whatever else a block takes, as a role or
	// an attachment, goes on to it.
	import type { HTMLAttributes } from 'svelte/elements';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';

	let {
		icon,
		title,
		line,
		counting = false,
		action,
		...rest
	}: Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'title' | 'children'> & {
		/** What it's about, at its start. */
		icon: IconName;
		/** What it says. */
		title: string;
		/** More, in quieter words under it. */
		line?: string | undefined;
		/**
		 * Its line counts down by itself, as the seconds left: a timer, which screen readers read when
		 * they reach it, never each time it changes, so that the notice is heard once.
		 */
		counting?: boolean;
		/** Its one action, as "Reload" or "Got it". */
		action?: { readonly label: string; readonly onPress: () => void } | undefined;
	} = $props();

	const id = $props.id();
</script>

<div {...rest} class="notice">
	<span class="mark"><Icon name={icon} /></span>
	<div class="words" id="{id}-words">
		<p class="title">{title}</p>
		{#if line}
			<p class="line" role={counting ? 'timer' : undefined}>{line}</p>
		{/if}
	</div>
	{#if action}
		<span class="action">
			<Button variant="secondary" small describedby="{id}-words" onclick={action.onPress}>
				{action.label}
			</Button>
		</span>
	{/if}
</div>

<style>
	/* On the sheet's tone, lifted over what it shows over, its action on the same line where it fits
	   and at the end of its own where it doesn't. */
	.notice {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		width: 100%;
		margin: var(--ui-space-2) auto 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-2);
	}

	:global([data-layout='computer']) .notice {
		width: fit-content;
		max-width: min(100%, var(--ui-size-notice-width));
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-notice-mark);
		height: var(--ui-size-notice-mark);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	.words {
		flex: 1 1 8em;
		min-width: 0;
	}

	p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.title {
		font: var(--ui-text-subheading);
	}

	.line {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.action {
		flex: none;
		margin-inline-start: auto;
	}
</style>
