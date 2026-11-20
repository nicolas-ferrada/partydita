<script lang="ts">
	// One of the round's highlights, as the production client's: a card popping in, its icon in the
	// primary's yellow beside what it is, quieter, the but in quotes with its author, and a line on
	// what it was.
	import { Icon, Panel, Pop, type IconShape } from '@partydita/game-kit';

	let {
		icon,
		title,
		line,
		detail,
		trigger,
	}: {
		icon: IconShape;
		/** What the highlight is, as "The clearest clue". */
		title: string;
		/** The but and its author. */
		line: string;
		/** What it was, or null for nothing. */
		detail: string | null;
		/** Each new value pops it in. */
		trigger: string;
	} = $props();
</script>

<Pop {trigger} to={1.1} within>
	<Panel>
		<div class="highlight">
			<span class="icon"><Icon {icon} /></span>
			<div class="words">
				<p class="title">{title}</p>
				<p class="line">{line}</p>
				{#if detail !== null}
					<p class="detail">{detail}</p>
				{/if}
			</div>
		</div>
	</Panel>
</Pop>

<style>
	.highlight {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	.icon {
		display: inline-flex;
		color: var(--ui-primary);
	}

	.words {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}

	.title,
	.detail {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.title {
		font-weight: 700;
	}

	.line {
		font: var(--ui-text-subheading);
	}
</style>
