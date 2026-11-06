// The build's settings that the client reads: from the environment or an .env file (.env.example),
// and its commit, which vite.config.ts defines.
/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** The Discord app's client id, which is public. Without it, the SDK can't start in Discord. */
	readonly VITE_DISCORD_CLIENT_ID?: string;
}

/** The short hash of the commit the build was made from, or `dev` when git couldn't say. */
declare const __BUILD_COMMIT__: string;
