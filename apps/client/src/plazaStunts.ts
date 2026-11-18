// The test build's show of the plaza's stunts: the page's address names which, as
// `?plazaStunts=launched,launched:rim,scorched`, or every one as `?plazaStunts=all`, and the plaza
// plays each in turn on its first characters, so that a tester sees them before a game asks for any,
// and the performance check measures the plaza while they play. Only a build made to allow it reads
// it (`VITE_PLAZA_TEST_STUNTS`).
import { LAUNCH_SPOTS, STUNTS, stuntMove, type StuntMove } from '@partydita/plaza/stunts';

/** The page's query parameter that names the stunts. */
export const PLAZA_STUNTS_PARAM = 'plazaStunts';

/** What names every stunt, a launch to each of its spots. */
const ALL = 'all';

/**
 * The stunts a page's query names, in its order, each as `name` or, for a launch, `launched:spot`,
 * into the fountain when it names none, separated by commas: none where it names none the plaza
 * draws.
 */
export function plazaStuntsIn(search: string): readonly StuntMove[] {
	const named = new URLSearchParams(search).get(PLAZA_STUNTS_PARAM)?.trim() ?? '';
	if (named === ALL) {
		return STUNTS.flatMap((stunt): StuntMove[] =>
			stunt === 'launched' ? LAUNCH_SPOTS.map((to) => ({ stunt, to })) : [{ stunt }],
		);
	}
	return named.split(',').flatMap((word) => {
		const [stunt = '', to = 'fountain'] = word.trim().split(':');
		const move = stuntMove({ stunt, to });
		return move ? [move] : [];
	});
}
