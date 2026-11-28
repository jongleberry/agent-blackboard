---
name: journal-roundtrips
description: Use when a workflow took far more tool calls or turns than it should have - polling for a status, one call per item, reading a file or log in many pieces, retrying a failing call, or trial and error to learn a tool's flags. Journals to agent-blackboard the workflow, roughly how many calls and how much cost it took, and the tool that would do it in one or two.
---

# Journal excessive round trips

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Every tool call is a turn the model pays for, and cost is feedback: a workflow that takes thirty
calls on every run is a tool waiting to be written. Journal it with the `journal` skill when the workflow is done: one entry per workflow, not one
per call.

## When

- You polled something (a CI run, a deploy, a queue, a review) with repeated calls until it
  changed.
- You made one call per item where one call could have covered all of them: per file, per issue,
  per session, per test.
- You read a file, log, or API response in many pieces, or paged through a list by hand.
- You retried the same failing call several times, or tried flags and subcommands until one
  worked.
- A task the user sees as one step took you more than about ten tool calls.

Do not journal calls that each did different, necessary work, or exploration of unfamiliar code
that you had to read anyway.

## What to capture

- The workflow, in a sentence: what you were trying to get done.
- Roughly how many calls or turns it took, which calls repeated, and what each round trip waited
  on. Include the cost or token count if your harness shows it.
- The commands or tools involved, by name.

## Recommend a tool

Think briefly about what one tool would have replaced the loop, and name it concretely:

- a command that waits until a state changes, or a webhook or notification, instead of polling;
- a batch form of the call (many ids at once, a query instead of a list-then-get loop);
- an output option that returns everything needed in one call (`--json`, a filter, a summary);
- a script in the repository, a CLI subcommand, or an MCP tool that runs the whole workflow;
- a skill or `AGENTS.md` line with the one command to run, when the tool exists but was hard to
  find.

Say where it would live: which repository, CLI, or MCP server. When the tool already exists and
you missed it, say that instead; the fix is to make it easier to find.
