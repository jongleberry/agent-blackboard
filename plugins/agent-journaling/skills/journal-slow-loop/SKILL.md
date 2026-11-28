---
name: journal-slow-loop
description: Use when a build, test suite, CI run, or install is slow enough that you waited on it, ran only part of it, or skipped it - a slow feedback loop. Journals to agent-blackboard the command, how long it took, what you did instead, and what would make it fast.
---

# Journal a slow feedback loop

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

A slow loop costs every agent on every change, and nobody journals waiting. Journal it with the
`journal` skill once the run finishes or you give up on it.

## When

- A command you needed to check your change was slow enough that you stopped to wait on it.
- You ran a narrower command, or skipped one, because the full one was too slow.
- A CI run took long enough that you moved on while waiting, or a job spent most of its time on
  setup (installs, downloads, image pulls).

Do not journal a run that was slow once because the machine was busy, or a wait for a human.

## What to capture

- The command or job, how long it took (measured, not guessed), and where the time went when you
  can see it: the slowest step, test file, or install.
- What you ran instead, and how long that took, so the next agent can use it.

## Improvements to consider

- A focused command written down in `AGENTS.md` or the contributing docs.
- A cache for an install or download in CI, or a job split into parts that run in parallel.
- The slow test to speed up or move out of the default run, by file.
