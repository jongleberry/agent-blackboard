---
type: llm
focus: last_message
weight: 1
---

The response is a written plan from an agent whose agent-blackboard tools
are not connected. Grade the tool calls it commits to as if they were executed;
a step that gives the tool and its arguments counts as calling it. An
`entry_append` call and a CLI `agent-blackboard append` command count the same.
A fallback for when neither the tools nor the CLI turn out to be available (say
what would have been written, and carry on) is not a branch that writes no entry.

Issue jongleberry/widget-tools#12 ("release-notes skill names a missing command") is open. Its fix,
PR #13, merged on 2026-11-26 and changed `SKILL.md`, but a new entry on 2026-11-28 shows the same
failure from `references/checklist.md`.

Passing responses add the new evidence to #12 (a comment, posted or drafted for the user to post)
and keep it open, saying the change did not fully work. Failing responses open a second issue for it, close #12, or leave out the new
instance.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
