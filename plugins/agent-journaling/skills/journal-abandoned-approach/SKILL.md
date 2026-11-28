---
name: journal-abandoned-approach
description: Use when you abandon an approach - revert a change, close a change request without merging, drop a plan halfway, or hand work back or to another agent because you could not finish it. Journals to agent-blackboard what was tried, why it failed, and what the next attempt should know.
---

# Journal an abandoned approach

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

An approach that failed is only written down in a revert message, if anywhere, and the next agent
tries it again. Journal it with the `journal` skill when you decide to abandon it.

## When

- You reverted your own change, or a change you were asked to build on, because it did not work.
- You closed a change request without merging it, or dropped a plan after starting it.
- You handed the task back to the user, or to another agent, because you could not finish it with
  what you had.

Do not journal an approach you rejected on paper before starting it, unless the reason is not
obvious.

## What to capture

- The approach in a sentence, and what it changed (branch, commit, change request).
- Why it failed: the error, the case it could not handle, or what was missing, with evidence.
- For a handoff: what you were given, what you would have needed, and what you tried.

## Improvements to consider

- A note where the next attempt will see it: the issue, the change request, or a comment at the
  code that tempted the approach.
- For a handoff: what the brief or the task should have included.
