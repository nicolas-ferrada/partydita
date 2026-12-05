// The test build's film of the plaza, for videos made from it: the page's address asks for it, as
// `?plazaFilm=1`, and the page shows the plaza alone, on the whole screen at a table too, with what
// would go over it there but unseen, and says where each one's mouth shows on every frame. Only the
// layout changes: everything plays as it would. Only a build made to allow it reads it
// (`VITE_PLAZA_TEST_FILM`).

/** The page's query parameter that asks for the film. */
export const PLAZA_FILM_PARAM = 'plazaFilm';

/** Whether a page's query, such as `?plazaFilm=1`, asks for the film. */
export function plazaFilmIn(search: string): boolean {
	return new URLSearchParams(search).get(PLAZA_FILM_PARAM) === '1';
}
