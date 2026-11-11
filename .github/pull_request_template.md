Closes #
**Threshold:** <!-- the milestone, or "none" -->

## What changes and why
<!-- A few bullets. Say why when it isn't obvious from the ticket. -->

## Acceptance criteria
<!-- Copied from the issue. Tick each one, or say why it isn't met. -->
- [ ]
- [ ]

## How it was tested
<!-- Commands run and their last lines; devices or platforms where it ran. -->

## Not tested
<!-- Platforms or devices where it did not run (Discord desktop/Android/iOS, store builds...). "Works" only means tested where it runs. -->

## New dependencies
<!-- One line each: what it solves, load weight, maintenance, license. Or "None". -->

## Release
<!-- Only in a release: a PR from dev to main, or a fix for production to main (AGENTS.md § Workflow). Delete this section in any other PR. -->
Before the merge:
- [ ] `package.json` holds the release's version, a minor step for something new and a patch step for fixes alone, and `CHANGELOG.md` its section, headed by the version alone.
- [ ] CI is green, and `npm run check:a11y` and `npm run check:perf` ran on the merged head, their last lines under "How it was tested".
- [ ] From `dev`: the test build runs the head, as `npm run check:csp -- --url https://dev.partydita.com --commit <hash>` passing shows.
- [ ] The founder's OK.

After the merge, with a merge commit:
- [ ] `main`'s merge commit is tagged `v<version>`, and the tag pushed.
- [ ] `npm run deploy:prod` ran from an up-to-date `main`, at the founder's go, and `npm run check:csp -- --url https://partydita.com --commit <hash>` passes once partydita.com serves this client.
- [ ] A fix for production: `main` is merged back into `dev` by a PR.
