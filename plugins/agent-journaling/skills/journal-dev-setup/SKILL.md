---
name: journal-dev-setup
description: Use when the project itself is hard to set up, install, build, or run locally - a README step that fails or is missing, an undocumented env var, a database or container service that must be running, or a version mismatch. Journals it to agent-blackboard with the fix and what would make setup work on the first try. A sandbox or permission denial is journal-tool-friction.
---

# Journal a hard local setup

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

The next agent will hit the same wall. Check for an earlier journal with the `journal-recall`
skill, then journal it with the `journal` skill as soon as the project runs, or as soon as you
give up on it. An earlier match
is a repeat to reference, not a reason to skip the entry.

## When

Following the repository's own instructions did not work on the first try:

- a documented command failed, or the docs left out a step you had to find yourself;
- you had to set an env var, start a service, or install a tool that no doc mentions;
- a version of a runtime, package manager, or system library had to be different;
- you had to read source code or CI config to learn how to start the project.

Do not journal a setup that worked as documented, even when it was slow.

## What to capture

- The command, the first error line verbatim, and the doc and section you were following.
- The versions involved.
- What got it running, as the exact commands, and whether you changed the repository or only
  worked around it.

## Improvements to consider

- The doc step that is missing or wrong, by section.
- An example env file, a service definition, or a setup script step.
- A version pin or a check that fails early with a clear message.

A sandbox or harness permission that blocked you is not the project's setup: use
`journal-tool-friction`.
