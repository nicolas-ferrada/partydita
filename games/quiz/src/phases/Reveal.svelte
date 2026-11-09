<script lang="ts">
	// A question's reveal, as the production client's: the question's text in a panel, smaller than
	// while it's asked.
	import { Panel } from '@partydita/game-kit';
	import type { QuizPhaseViews } from '@partydita/protocol';

	let { view }: { view: QuizPhaseViews['reveal'] } = $props();
</script>

<Panel>
	<p class="text">{view.question.text}</p>
</Panel>

<style>
	.text {
		margin: 0;
		font-size: 18px;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
	}
</style>
