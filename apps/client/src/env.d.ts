// The build's settings that the client reads: from the environment or an .env file (.env.example),
// and its commit, which vite.config.ts defines.
/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** The Discord app's client id, which is public. Without it, the SDK can't start in Discord. */
	readonly VITE_DISCORD_CLIENT_ID?: string;
	/** 1 shows a readout of how the plaza draws, for a manual test: the test build sets it. */
	readonly VITE_PLAZA_READOUT?: string;
	/** How many local walkers stroll the plaza, for checking its budget by hand: the test build's 30. */
	readonly VITE_PLAZA_TEST_WALKERS?: string;
}

/** The short hash of the commit the build was made from, or `dev` when git couldn't say. */
declare const __BUILD_COMMIT__: string;
