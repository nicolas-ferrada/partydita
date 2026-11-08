// The sign-in providers an account can link, by the names the API gives them.

/** Every provider. Steam's name is reserved: it isn't offered yet. */
export const PROVIDERS = ['discord', 'google', 'steam'] as const;

export type Provider = (typeof PROVIDERS)[number];

/** The providers a browser signs in with, by redirect. */
export const WEB_SIGN_IN_PROVIDERS = ['discord', 'google'] as const;

export type WebSignInProvider = (typeof WEB_SIGN_IN_PROVIDERS)[number];
