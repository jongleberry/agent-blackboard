---
name: journal-asked-human
description: Use when you had to stop and ask a person something that a rule, a doc, or the code could have answered - which approach, which command, whether something is allowed, what a term means. Journals to agent-blackboard the question, the answer, and where it should be written down so the next agent need not ask.
---

# Journal a question you had to ask

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Every question an agent asks a person is a gap in what the project writes down, and the clearest
sign of where it cannot work on its own. Journal it with the `journal` skill once you have the
answer.

## When

- You asked the user, a reviewer, or another agent's operator something about the project: a
  convention, a command, a permission, a priority, the meaning of a term.
- You held back an action because you could not tell whether it was allowed.

Do not journal a question about the user's own preferences for this task, or a decision only they
can make, such as whether to ship.

## What to capture

- The question, in a few words, and what made you ask: what you looked for and did not find.
- The answer, in the user's words if it is short.

## Improvements to consider

Where the answer should live so the question never comes up again: an `AGENTS.md` rule, a doc
section, a skill, a comment in the code, or a check that enforces it. Name the file.
