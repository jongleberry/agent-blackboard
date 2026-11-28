---
name: journal-review-churn
description: Use when a change request takes many review rounds, when reviewers keep catching the same kind of problem, or when a reviewer's finding turns out to be wrong and you reject it with a reason. Journals to agent-blackboard what kept coming back, or what the reviewer got wrong, and the rule, check, or reviewer setting that would fix it.
---

# Journal review churn

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Review rounds are slow and expensive, and a finding that comes back on every change belongs in a
check, not in a reviewer's memory. A wrong finding costs the same and says the reviewer needs
better context. Journal it with the `journal` skill when the change request merges or when you
reject the finding.

## When

- A change request went through more review rounds than the project's norm, or several rounds
  caught the same kind of problem.
- A reviewer, person or bot, found something you had already been told to avoid.
- A finding was wrong, and you rejected it with a reason. A valid finding about a bug you
  introduced is `journal-correction`.

## What to capture

- The change request, how many rounds it took, and what each round caught, grouped by kind.
- For a wrong finding: the finding, the reviewer, and the evidence that it was wrong.

## Improvements to consider

- A lint rule, test helper, or check that would catch the recurring kind before review.
- A rule in `AGENTS.md` or a skill, when the problem cannot be checked mechanically.
- For a wrong finding: the reviewer's configuration, prompt, or context that misled it.
