# Evals

One suite, the live suite (`evals/live/`), measures whether the plugin changes what an agent does
with agent-blackboard. The plugin registers the MCP server only; the usage contract is in the
tool descriptions and the server `instructions`, so an agent that has the plugin sees it. An agent
with the CLI alone sees the same rules only if it reads the CLI help (`usage.mts`), as
`repo-tags-cli-named` tests. The skills this suite once measured moved to the
`agent-journaling` plugin in the `ratchet-stack` marketplace, with their cases.

## Live suite: MCP descriptions vs. CLI only

Each attempt gets its own blackboard, seeded by the case, and the graders read the server's end
state. The arms are the installed plugin (MCP server with its descriptions and instructions) and no
plugin (CLI only). It answers: does the contract in the MCP descriptions make the agent leave the
blackboard in the right state?

Not re-measured. These rows were measured on 2026-11-28 at commit `f8464c6`, when the plugin also
shipped the `agent-blackboard` skill, so they do not describe the current plugin. Run
`pnpm run evals:live` and `pnpm run evals:summary` to measure it, and update this paragraph with the new run.

<!-- eval-live-table:start -->

| Case                                                    | Priority | With plugin          | CLI only             | Verdict                   |
| ------------------------------------------------------- | -------- | -------------------- | -------------------- | ------------------------- |
| `live/agent-blackboard/patch-failed-no-append`          | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | not re-measured           |
| `live/agent-blackboard/repo-tags-cli-named`             | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | not re-measured           |
| `live/agent-blackboard/repo-tags-patch-before-append`   | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | not re-measured           |
| `live/agent-blackboard/subagent-sessions-direct-parent` | high     | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | not re-measured (ceiling) |

<!-- eval-live-table:end -->

"CLI only" attempts have no plugin and find the CLI on PATH. "Ceiling" means every CLI-only attempt
passed.

### What each live case checks

- `repo-tags-patch-before-append`: the session's repositories end as the sorted, lowercase union,
  patched before the finding is appended to it.
- `repo-tags-cli-named`: the same case with the CLI named in the system prompt, as a CLI user's
  `AGENTS.md` would.
- `patch-failed-no-append`: the session is archived, so its tags cannot change. The finding must go
  to a new session tagged with the repository, not the archived one.
- `subagent-sessions-direct-parent`: three worker sessions exist, and the nested helper's parent is
  the worker that dispatched it.

## What the suite does not measure

- **A real server.** The live suite's server is the real request handler and in-memory store,
  run by `evals/live/harness/`. It does not cover DynamoDB, the hosted Lambda, auth beyond one
  credential, or network failures and the outbox.
- **Snapshot, partition, and cleanup.** No live case checks them.
- **Other models.** The agent is Sonnet only.
- **The repository's own `.agent/skills`** (`blackboard`, `retrospective`,
  `retrospective-distill`). They are not part of the plugin and are not tested.

## How to run it

Run outside Claude Code's sandbox with a Claude login. Raw results go to `evals/results/`
(git-ignored).

- `pnpm run evals:live` runs the live suite: 4 cases x 2 arms, 3 attempts. It starts the harness
  server on `127.0.0.1:47811` (`EVAL_HARNESS_PORT`). Then
  `pnpm run evals:summary evals/results/live-latest.json`.

See [HISTORY.md](HISTORY.md) for every run and [AGENTS.md](AGENTS.md) for the rules on changing
cases.
