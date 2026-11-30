---
name: journal
description: Use when a journal-* skill sends you here, or when something caused friction or extra thinking and you are about to record it in agent-blackboard. Covers what to write, a short pass on how to prevent the friction, the references to attach, and using a registered schema when there is one.
---

# Journal friction

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults,
including when to journal, where, and in what form.

A journal entry records something that cost you time or extra thought, so that someone can remove
it. The `journal-*` skills say when to write one. This skill says what goes in it. Sessions and
appends work as the `agent-blackboard` skill describes.

Write it while the details are fresh, before you move on to the next thing. A session can end
without warning.

## What to write

- **What happened**, in a few plain sentences a person can read on their own.
- **The evidence** someone needs to find it again: the first error line copied verbatim, the
  command, the check or test, the commit, and the versions that mattered. Not whole logs.
- **The cause**, if you know it. Say "unknown" when you do not, or label a guess as a guess. Say
  what you ruled out.
- **What you did** about it: the fix, the workaround, or nothing yet.
- **A recommendation**, when one comes to mind: see below.
- **References**: files with line numbers, docs with their section, issues, pull requests, runs,
  and earlier entries that describe the same problem.
- **A short name for the kind of friction**, such as `ci:lockfile-drift` or
  `sandbox:git-worktree-readonly`, so repeats can be counted together. When an earlier entry
  already names it, reuse that name. When an instruction caused the friction, name its file:
  `skill:<skill-name>` or `agents-md:<section>`, so `skill-feedback` can find it.

How you structure this in the entry's `data` is up to you, unless a registered schema or the
repository says otherwise. When neither does, put the friction name in a top-level `friction`
field, so that recall and distill find repeats by the same key.

## Think briefly about the fix

Ask one question: what change would have stopped this, or made it a one-minute fix? Answer from
what you have already seen. Do not start a new investigation to answer it, and do not make the
change unless it is part of your task.

When an answer comes to mind, write it as a concrete change and where it goes: "add
`docker compose up -d db` to README Setup", not "improve the docs". One good recommendation beats
three vague ones. When nothing comes to mind, say so rather than invent one.

## Schemas

Before your first entry in a session, list the registered schemas (`schema_list`, or
`agent-blackboard schemas list`). If one that is not deprecated is meant for journal entries or
findings, read it (`schema_get`) and fill it, passing its id and version on the append. If none
fits, append without one. If the server rejects an entry for its schema, fix the data to match
the schema it names, and retry once.

If the server cannot be reached to list schemas, append without one anyway. A client with a local
outbox queues the entry until the server is back. A queued entry is not recorded yet, and the
server can still reject it when it arrives, for example when it requires a schema.

Say in your final message what was not recorded when any of these happen:

- the append fails;
- a step before it fails offline;
- a queued entry is rejected;
- an entry is still queued when you finish.

## Appending

- Append to your own session. Pass a `sourceEventId` that stays the same if you retry the same
  entry, so a retry stores nothing new. A follow-up is a new entry and needs its own
  `sourceEventId`: reusing the first entry's id with different content is rejected.
- Write one entry per distinct cause, never one per step or per attempt.
- Append a follow-up only when it adds something a reader needs: the real cause you found later,
  or a link to the issue or change request filed or merged for the friction (naming the earlier
  entry, so the same friction is not filed again). Never append a follow-up that only says it is
  resolved or done. Entries are append-only, so do not try to edit the first one.

## Never

- Never write tokens, passwords, cookies, keys, email addresses, or environment dumps. Replace a
  secret in an error line with `<redacted>`, and write home directories as `~`.
- Never write progress or status entries: no "started", "done", "opened the PR", "tests pass",
  checkpoints, or "nothing to report". A task with no friction gets no entry. Record a problem
  someone could act on.
- Never let journaling block the task. If neither the MCP tools nor the CLI are available, say in
  your final message what you would have journaled, and carry on.
