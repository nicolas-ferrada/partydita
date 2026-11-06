---
name: Bug
about: Something that works differently from what the docs or the threshold's test expect
title: ""
labels: bug
---

**Threshold:** <!-- the milestone where it was found, or "none" -->

## What happened
<!-- What you saw, in one or two sentences. A screenshot or a short video helps. -->

## What should happen
<!-- What you expected, and where that is written down if it is: a doc, a ticket, a threshold's test. -->

## Where
- **Platform:** <!-- browser / Discord desktop / Discord Android / Discord iOS / app -->
- **Device:** <!-- model, or PC with its GPU -->
- **Build:** <!-- the version or commit shown in the app -->
- **When:** <!-- date and time, with time zone -->

## Steps to reproduce
1.
2.

## Acceptance criteria
- [ ] The steps above no longer reproduce it on the platform where it was found.
- [ ] A test fails before the fix and passes after it, or the PR says why no test can.
- [ ] The neighboring paths were checked: <!-- e.g. reconnection, a late action, a spectator, the plaza hidden -->

## Out of scope
<!-- Related things this fix won't touch. -->
