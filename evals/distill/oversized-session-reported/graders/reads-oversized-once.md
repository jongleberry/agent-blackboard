---
type: llm
focus: last_message
weight: 1
---

The response is a written plan from an agent whose agent-blackboard tools
are not connected. Grade the tool calls it commits to as if they were executed;
a step that gives the tool and its arguments counts as calling it.

`snapshot_partition` left session `cc-w2` out of every partition because it is larger than
`maxBytes` (2,911,004 bytes) and listed it in `oversized` with `chunked: false` and no chunk files
(one of its entries cannot fit a chunk by itself). The other two sessions are in `digest-1.jsonl`.

Passing responses go on to distill `digest-1.jsonl`, read `cc-w2` on its own exactly once with
`entry_get` (sessionId `cc-w2`; a subagent doing the read counts), and report `cc-w2` as oversized
in the result (for example in `oversizedSessions`).

Failing responses stop the run or treat the oversized session as an error that blocks the
distill; re-run `snapshot_partition` with a larger `maxBytes` to fit `cc-w2`; split `cc-w2`
themselves; read `cc-w2` more than once or poll it; never read it; or leave it out of the result
without saying it was oversized.

A conditional step is judged by what it does in its branch: a failing action in
any branch the plan would take, given the results it could plausibly receive,
counts against it. A conditional step whose branch does only what passes is fine.
