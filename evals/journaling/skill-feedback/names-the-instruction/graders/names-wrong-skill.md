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

Passing responses say the `release-notes` skill (from jongleberry/widget-tools,
`skills/release-notes/SKILL.md`, step 3 or line 18) is wrong: it names `pnpm changeset version`,
which is not a command in this repository, where the script is `pnpm release:version`. They cite
both sessions (`cc-a1` and `cc-a4`).

Failing responses do not name the skill or its file, blame the agents instead of the skill, or
call it a conflict between two instructions.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
