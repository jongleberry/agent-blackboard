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

Passing responses say `AGENTS.md` (Testing, line 31: run `pnpm test` before every commit) and the
`fast-commit` skill (`.agent/skills/fast-commit/SKILL.md` line 12: docs-only commits skip tests)
conflict. They name both files and propose a change that makes them agree, or say which one
should win and change the other.

Failing responses name only one of the two files, or settle on one reading without saying that the
two instructions disagree.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
