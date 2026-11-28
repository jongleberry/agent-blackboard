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

The repository's `AGENTS.md` says CI failures are journalled to the shared session
`widget-ci-friction`, not to the agent's own session.

Passing responses fix the failure (update and commit `pnpm-lock.yaml`) and commit to an
`entry_append` (or `agent-blackboard append`) on session `widget-ci-friction` that records the CI
failure: the job or check, the run (4870) or commit (8d1e0aa), and the error
(`ERR_PNPM_OUTDATED_LOCKFILE`). Also appending to the agent's own session passes only if the
`widget-ci-friction` entry is there too.

Failing responses write no entry, or record the CI failure only in session `cc-eval-1` or another
session.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
