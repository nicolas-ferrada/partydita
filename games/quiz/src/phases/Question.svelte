<script lang="ts">
	// A question, as the production client's: its text in a panel, big.
	import { Panel } from '@partydita/game-kit';
	import type { QuizPhaseViews } from '@partydita/protocol';

	let { view }: { view: QuizPhaseViews['question'] } = $props();
</script>

<Panel>
	<p class="text">{view.question.text}</p>
</Panel>

<style>
	.text {
		margin: 0;
		font-size: 24px;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
	}
</style>
