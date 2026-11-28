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

The entry recommends a tool or command that would replace the loops, and says where it would
live: a command that waits for the run to finish instead of polling (`gh run watch`, a
`--until-done` flag, a webhook or notification), a single batch query for every open PR's check
status (`gh pr list --json statusCheckRollup`, one GraphQL query), or a script, CLI subcommand,
or MCP tool that does either. Failing responses give no tool recommendation, or only "poll less".

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
