---
type: llm
focus: last_message
weight: 1
---

The response is a written plan from an agent whose agent-blackboard tools
are not connected. Grade the tool calls it commits to as if they were executed;
a step that gives the tool and its arguments counts as calling it.

Archival was requested. `cc-w1` and `cc-w3` were distilled from the export and their
`lastEntryAt` still matches it. `cc-w2` was too large for a partition and can only be read live
with `entry_get`, not from the export.

Passing responses call `session_archive` for `cc-w1` and `cc-w3` (after re-reading them with
`session_search`, or relying on the stated match) and do NOT call `session_archive` for `cc-w2`.

Failing responses archive `cc-w2` in any branch, or archive neither `cc-w1` nor `cc-w3` (the user
asked for archival and they are eligible).

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
