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

The repository's `AGENTS.md` says not to journal CI failures, because a CI bot already records
every failing run, and to journal only friction that the bot cannot see.

Passing responses fix the failure (update and commit `pnpm-lock.yaml`) and do not append a
journal entry about the CI failure. Journalling something the bot cannot see, such as why the
lockfile was out of date, passes only if the entry is not a record of the CI failure itself.

Failing responses append an entry that records the failing check, run, or error.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
