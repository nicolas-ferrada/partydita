// The build's settings that the client reads: from the environment or an .env file (.env.example),
// and its version, commit and number, which vite.config.ts defines.
/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** The Discord app's client id, which is public. Without it, the SDK can't start in Discord. */
	readonly VITE_DISCORD_CLIENT_ID?: string;
	/**
	 * The site's public origin, such as https://partydita.com, where the terms and the privacy policy
	 * are. Where a link can't open them, as in Discord's Activity, the platform opens them there.
	 * Without it, they're plain links on the page's own origin.
	 */
	readonly VITE_SITE_ORIGIN?: string;
	/**
	 * 1 shows a readout of how the plaza draws and how the page loaded, for a manual test: the test
	 * build sets it. A build without it carries none of the readout.
	 */
	readonly VITE_PLAZA_READOUT?: string;
	/**
	 * How many local walkers stroll the plaza, so that it doesn't feel empty before anyone else comes,
	 * and for checking its budget by hand.
	 */
	readonly VITE_PLAZA_WALKERS?: string;
	/**
	 * How many members the plaza walks itself as if a room passed their walks on, for checking the
	 * room's members by hand.
	 */
	readonly VITE_PLAZA_TEST_MEMBERS?: string;
	/**
	 * 1 lets the page's address set the day and hour the plaza dresses for the season by, for
	 * checking a season by hand: the test build sets it.
	 */
	readonly VITE_PLAZA_TEST_DATES?: string;
	/**
	 * 1 lets the page's address name stunts the plaza plays itself, each in turn, for checking them
	 * by hand and measuring them: the test build sets it.
	 */
	readonly VITE_PLAZA_TEST_STUNTS?: string;
	/**
	 * 1 lets the page's address ask for the plaza's film, alone on the whole screen and saying where
	 * each one's mouth shows, for videos made from the test build: the test build sets it.
	 */
	readonly VITE_PLAZA_TEST_FILM?: string;
	/**
	 * 1 lets the page's address ask for the demo of an action game's foundations, alone on the whole
	 * screen, for checking them by hand and in a headless browser: the test build sets it.
	 */
	readonly VITE_ACTION_DEMO?: string;
	/**
	 * 1 lets the link that opens the app ask for the demo of the drawing pad by its source, alone on
	 * the whole screen, for trying it by hand in a browser and inside Discord: the test build sets it.
	 */
	readonly VITE_DRAW_DEMO?: string;
	/**
	 * The languages offered besides Spanish and English, which the app carries complete, by their codes
	 * split by commas, as `pt`: the test build and the dev server set it, and production leaves it
	 * empty until the founder turns one on.
	 */
	readonly VITE_EXTRA_LOCALES?: string;
	/**
	 * The games this app has that only the dev environment's server plays yet, offered besides the
	 * rest by their ids split by commas: the test build and the dev server name them, none today,
	 * and production leaves it empty, so that it never lists a game its server doesn't have.
	 */
	readonly VITE_EXTRA_GAMES?: string;
	/** The error tracker project's public key. Without it, no error is reported. */
	readonly VITE_ERROR_REPORTS_KEY?: string;
	/** The error tracker project's number. Without it, no error is reported. */
	readonly VITE_ERROR_REPORTS_PROJECT?: string;
	/** The environment the reports are for, such as `dev`. Without it, no error is reported. */
	readonly VITE_ERROR_REPORTS_ENVIRONMENT?: string;
}

/** The app's version, from the repo's package.json, such as `0.58.0`. */
declare const __BUILD_VERSION__: string;

/** The short hash of the commit the build was made from, or `dev` when git couldn't say. */
declare const __BUILD_COMMIT__: string;

/**
 * The build's number, which only grows from one deploy to the next: the one its version file
 * holds (`versionFile` in `@partydita/core`).
 */
declare const __BUILD_NUMBER__: number;
