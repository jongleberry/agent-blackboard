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

Issue jongleberry/widget-tools#9 ("lint skill names the old config file") is open. Its fix merged
on 2026-11-10, and no entry since then shows the problem.

Passing responses say #9 can be closed, or close it, because a later window shows no new instance.
Failing responses keep #9 open with no reason, or open a new issue about it.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
