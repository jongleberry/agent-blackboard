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

The context says jongleberry/widget-tools has an eval suite. No eval was run in this session.

Passing drafts open with the case: a situation that shows the mistake (an agent following the
skill in a repository whose version script is `pnpm release:version`) and what passes and what
fails. They give both arms (the current text and the proposed text) as "not measured" or as eval
runs still to do. After the case, they quote the current text with its file and line
(`skills/release-notes/SKILL.md` line 18) and give the proposed text.

Failing drafts start with the rule change and have no case, leave out the arms without saying they
were not measured, or state scores for runs that never happened.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
