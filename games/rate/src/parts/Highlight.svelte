<script lang="ts">
	// One of the round's highlights, as the production client's: a panel popping in, its icon in
	// yellow beside what it is, muted, the but in quotes with its author, and a line on what it was.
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

<Pop {trigger} to={1.1}>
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
		gap: 10px;
	}

	.icon {
		color: var(--kit-yellow);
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
		color: rgb(255 255 255 / 70%);
		font-size: 13px;
	}

	.title {
		font-weight: 700;
	}

	.line {
		font-size: 16px;
		font-weight: 800;
	}
</style>
