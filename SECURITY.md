# Security

## Reporting a vulnerability

If you found a vulnerability in Partydita (partydita.com, the apps or the Discord Activity), email **[hello@partydita.com](mailto:hello@partydita.com)** before disclosing it, with the steps to reproduce it. We answer as soon as we can and let you know when it's fixed.

- Please don't open a public issue for a vulnerability.
- Don't test with accounts that aren't yours.
- Don't run denial-of-service attacks.
- Don't access or keep other players' data.

The same contact is in [`/.well-known/security.txt`](https://partydita.com/.well-known/security.txt) (RFC 9116).

## Security review guidelines

This repo is the client. By design, the client is untrusted: everything that protects the game and its players is enforced by the server, and this repo knows the server only through its API (`AGENTS.md`, rule 2). A security review of a PR here checks that the client doesn't open a hole of its own.

### Secrets and sessions
- No key, token, password or credential in code, config, fixtures, tests or build output. Public ids, such as the Discord app id, are fine.
- The session token lives only where `packages/core` keeps it. It never appears in a URL, a log, an error report, a metric or a shared link.

### Untrusted input
- **Text written by players** (names, clues, answers, chat) is rendered as text, never as HTML: no `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `document.write` with it.
- **No dynamic code:** no `eval`, no `new Function`, and no strings passed to `setTimeout` or `setInterval`.
- **Server messages are validated** by `packages/protocol` before use. A malformed or unexpected message is dropped without crashing the app and never runs code.
- **Links, room codes and deep links** are input like any other. A URL from a player or a message is never navigated to, or used as a `src` or `href`, without checking it against an allowlist.
- **Cross-window messages** (`postMessage`, the Discord SDK) are accepted only from the expected origin, and validated.

### The page
- **The CSP is never loosened** to make something work: no `unsafe-inline` or `unsafe-eval`, and no new origins. The Discord CSP is the baseline.
- **No third-party scripts at runtime:** no CDN, no analytics snippet and no ad SDK.

### Player data
- A private view is rendered only on its owner's screen; in streamer mode, a game-breaking secret stays face down until its owner turns it up.
- Device storage holds preferences only, never other players' data.
- Logs, error reports and metrics carry no player data: no names, ids, written text or tokens.

### Dependencies
- Each new dependency is justified in its PR (`AGENTS.md`, rule 13). Prefer none.
- The lockfile is committed. A dependency must not fetch code at runtime or need network access during install.
