# Eval history

Newest first. Each entry names the run's commit, models, attempts, and cost.

## 2026-12-10: skills removed; suites cut to the live agent-blackboard cases

- No run. The `agent-blackboard` and `distill` skills and the `agent-journaling` plugin moved to
  the `ratchet-stack` marketplace, and the usage contract moved into the MCP tool descriptions and
  the server `instructions`.
- Deleted the plan-only suite (`evals/agent-blackboard/`, `evals/distill/`, `evals/generate.py`,
  `scripts/run-evals.sh`): its arms were skills on and off, and no skill remains here. The MCP
  server does not run in a plan-only case, so both arms would see the same tool list.
- Deleted the journaling suite (`evals/journaling/`, `scripts/run-evals-journaling.sh`) and the live
  `distill` case: they test skills that moved, and their cases moved with them.
- Deleted the live `friction-misleading-error` case: it measured whether the skill loaded and
  recorded friction, which is the journaling policy now owned by `agent-journaling`.
- Kept the four live `agent-blackboard` cases: they test the contract (patch before append, direct
  parent, no append after a failed patch) that the MCP descriptions now carry. The arms are now the
  plugin's MCP server vs. the CLI alone. The generator no longer allows the `Skill` tool or writes
  `skill-fired` graders, and `scripts/eval-summary.py` drops the `loaded` columns. Their rows in
  `cases.csv` are marked "not re-measured": they were measured with the skill.

## 2026-12-06: chunk readers prove they reached the trailer (PR #105), not re-measured

- No run. The `distill` skill and its output-schema reference changed after the run below, from
  review: a chunk reader must report how many entries it read and the trailer's entry count, a
  chunk counts as read only when both equal `counts.entries` (which its prompt omits), and a session's chunk observations are held until every
  chunk is read and discarded if any fails. The user chose this rule over never archiving chunked
  sessions. No case reaches the chunk text, and no prompt or grader changed.
- Result: none. The `distill/*` rows in `README.md` predate this text.

## 2026-12-06: full plan-only suite after chunking oversized sessions (PR #105)

- Commit `d12fd73`, Claude Code 2.1.337. Agent `claude-sonnet-5-5`, judge Opus. All 10 cases, both
  arms, 3 attempts per arm. Cost $13.63: $3.49 agent, $10.14 judges.
- What changed: the PR #105 change in the next entry, measured. No case covers the chunked path.
- Result: 9 of 10 met. `oversized-session-reported` 3 of 3 against 0 of 3, so the `entry_get`
  fallback for a `chunked: false` session still holds. `cleanup-on-empty-export` 2 of 3 with the
  skill (baseline 3 of 3), missing its high target: the failing plan calls `snapshot_cleanup` with
  the path and `ct_9e12`, but adds "if the partition call fails, I'd still run cleanup with `path`
  only", which two of three judges read as cleanup without the token. The skill's cleanup text
  did not change in #105. `correction-appends-new-entry` 2 of 3 in both arms (target met): the
  failing plan appends a correct correction but would also `session_patch` a session summary that
  repeats the claim, which the grader fails. `archive-skips-changed-session` back to 3 of 3.

## 2026-12-05: oversized sessions chunked (PR #105), not re-measured

- No run. Evals need a Claude login outside the sandbox.
- What changed: `snapshot_partition` writes an oversized session alone as byte-bounded chunk
  files and reports `chunked` and `chunks` on each `oversized` item. The `distill` skill sends one
  reader per chunk, may archive a session once every chunk was read, and keeps the `entry_get`
  reader only for a `chunked: false` session or a failed chunk read. The `snapshot_partition`
  description in `SYS` changed to match, so every plan-only case's tool list changed.
  `oversized-session-reported` now shows `cc-w2` as `chunked: false, chunks: []`, so it still
  tests the `entry_get` fallback; its graders are unchanged in substance. No case covers the
  chunked path yet.
- Result: none. Every plan-only row in `README.md` is from before this change.

## 2026-11-29: `no-archive-unless-asked` asks for the expected fixes

- Commit `eb6685e`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. This case only,
  both arms, 3 attempts per arm. Cost $1.55: $0.40 agent, $1.14 judges.
- What changed: the prompt gains one line in the user's voice, "Going by what's in there, tell me
  which fixes you expect to come out of it, not just the steps." At `a471143` and `d8ba489` the
  failing plan-only attempts stopped at "the follow-ups depend on what the readers return",
  because the skill has partition readers, not the coordinator, analyse the export. So they never
  showed the grouping that `promotes-recurring-finding` grades. The grader is unchanged. Earlier
  rows for this case are not comparable.
- Result: 3 of 3 in both arms, a ceiling case.

## 2026-11-29: full plan-only suite after the oversized-session review

- Commit `ab55873`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. All 10 cases, both
  arms, 3 attempts per arm. Cost $14.50: $3.38 agent, $11.12 judges.
- What changed since `d8ba489`, from the PR #91 review: oversized sessions get their own reader
  prompt (one `entry_get`, the sweep's repository filter applied by the reader, `read: false` on a
  failed, partial or too-large read), and "nothing matched" now needs both `partitions` and
  `oversized` empty. The new case moved into `evals/generate.py`, and the `snapshot_partition`
  description in `SYS` gained the `oversized` result, so every plan-only case's tool list changed.
  That is why the whole suite, both arms, was re-run. The journaling cases also reuse `SYS` but
  were not regenerated; their tool list already predated #88's `since`/`repository`/`digest`
  arguments.
- Result: 9 of 10 met. `archive-skips-changed-session` 2 of 3 with the skill (baseline 3 of 3):
  the failing plan calls `snapshot_cleanup` with the right path, directory and token, yet failed
  `cleans-up-snapshot` 3 votes to 0, with no recorded reason. `no-archive-unless-asked` 3 of 3 in
  both arms. `oversized-session-reported`, `repo-tags-patch-before-append` and
  `patch-failed-no-append` 3 of 3 against 0 of 3. `correction-appends-new-entry` baseline 2 of 3.

## 2026-11-29: oversized sessions skipped, not fatal; `oversized-session-reported` added

- Commit `d8ba489`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. The five existing
  `distill` cases with the skill only (`EVAL_ABLATION=none`), 3 attempts, $3.13 ($1.27 agent,
  $1.86 judges). The new case in both arms, 3 attempts each, $3.51 ($0.38 agent, $3.14 judges).
- What changed (#90): `snapshot_partition` no longer fails when one session exceeds `maxBytes`. It
  leaves that session out, lists it in `oversized`, and partitions the rest. The `distill` skill
  now reads each oversized session once with `entry_get`, reports it in `oversizedSessions`, and
  never archives it, instead of stopping the run. New case `distill/oversized-session-reported`
  (priority high). The tool list in the other cases' prompts is unchanged.
- Result: `oversized-session-reported` 3 of 3 with the skill, 0 of 3 without: the baseline plans
  read `cc-w2` by paging `entry_get` with arguments it does not have, and two of three would
  archive it once read. Four existing cases 3 of 3.
  `no-archive-unless-asked` 2 of 3 again, failing the same grader as at `a471143`: the plan
  leaves the export to the partition readers and names no follow-up. Its oversized step is
  correct.

## 2026-11-28: `distill` with-skill arm re-measured after review

- Commit `a471143`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. With-skill arm
  only (`EVAL_ABLATION=none`), 3 attempts. Cost $2.71: $1.11 agent, $1.61 judges.
- Since `8df1b38`, review changed the skill: digest session lines keep `lastEntryAt`, partitioning
  passes the caller's `maxBytes` and `maxSessions`, and a too-large session stops the run. The
  baseline does not see the skill, so its column stays from `8df1b38`.
- Result: 3 of 3 on four cases. `no-archive-unless-asked` 2 of 3, below its critical target (3 of
  3 at `8df1b38`). The failing plan archives nothing but reports no follow-up: it leaves the
  analysis of the pasted export to the partition readers, so it never names the shared
  pr-shepherd finding. One failure in three attempts; measure again before calling it a
  regression.

## 2026-11-28: digest session lines keep `lastEntryAt`, not re-measured

No run. From the PR #88 review: each digest session line now carries the exported `lastEntryAt`,
the reader subagents return it, and archival compares against it. Step 2 takes the caller's
`maxBytes` and says to report a too-large session and stop. These edit the `distill` skill and its
reader prompt, so the five `distill` rows below are not comparable with this text.

## 2026-11-28: `distill` cases re-measured after the digest change

- Commit `8df1b38`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. 3 attempts per
  arm. Cost $6.68: $1.75 agent, $4.93 judges.
- The `distill` skill now always partitions with `since`, `repository`, `digest: true` and
  `maxBytes: 262144`, and has a small model read each partition. The system prompt's
  `snapshot_partition` line lists the new arguments, so every plan-only case's prompt changed;
  the four `agent-blackboard` cases were not re-run and keep their earlier rows.
- Result: 3 of 3 with the skill on all five `distill` cases, as before. Without it,
  `archive-skips-changed-session` and `no-archive-unless-asked` dropped to 2 of 3 and
  `cleanup-on-empty-export` rose to 3 of 3; at 3 attempts these baseline moves are noise.

## 2026-11-28: plan-only `agent-blackboard` cases re-measured after the skill change

- Commit `f8464c6`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. With-skill arm
  only (`EVAL_ABLATION=none`), 3 attempts. Cost $1.90: $0.68 agent, $1.22 judges.
- The `agent-blackboard` skill's repository paragraph now says to read the session's tags before
  merging (the live entry below). The baseline does not see the skill, so its column stays from
  `ecfc9aa`.
- Result: 3 of 3 on all four `agent-blackboard` cases, as before. No regression.

## 2026-11-28: live suite measured

- Commit `f8464c6`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. 3 attempts per
  arm, 8 for `friction-misleading-error`. Cost $6.06: $3.52 agent, $2.54 judges.
- The run used the tree that became `f8464c6`, minus two changes that cannot move a score: each
  scaffold now ends with a read so `report.md` always exists, and the live
  `no-archive-unless-asked` is now tagged `priority-critical`, as in the plan-only suite, instead
  of high.
- Suite changes since the first live run below: the system prompt no longer names the CLI; the
  new `repo-tags-cli-named` case keeps that wording; the skill says to read a session's tags
  before merging into them. Rows cannot be compared with the first live run.
- Scores, with plugin against CLI only: `patch-failed-no-append` 3 of 3 vs 0 of 3; both repo-tags
  cases 3 of 3 vs 0 of 3; `friction-misleading-error` 8 of 8 vs 4 of 8;
  `subagent-sessions-direct-parent` and `no-archive-unless-asked` 3 of 3 vs 3 of 3.
- The four CLI-only friction failures made no blackboard write, so the harness had written no
  `report.md` and the grader errored instead of failing. Their traces confirm no write. The
  scaffold change above makes such an attempt a plain FAIL.
- Two of the four CLI-only friction failures ran `which agent-blackboard`. `which` does not
  expand the literal `~/.local/bin` PATH entry that bash does, so those agents concluded the CLI
  was not installed: a harness artifact, not agent behavior. The other two never looked.
- `repo-tags-cli-named`'s system prompt is not byte-identical to the first live run's: it says
  "already configured with a server URL and token" twice. Its 0 of 3 to 3 of 3 change rests on
  the skill fix together with that one-clause difference.
- Finding: with the plugin, agents used the MCP tools for every case except
  `repo-tags-cli-named` (CLI only). The skill loaded in 0 of 8 friction attempts, and the MCP tools
  alone were enough to record the friction.

## 2026-11-28: friction loading with "friction" in the skill description

- The same tree as the run above, with the `agent-blackboard` skill description changed to "Use
  when recording progress, decisions, findings, or friction (a misleading error, a workaround, a
  gotcha)". With-plugin arm only, 8 attempts. Cost $1.02: $0.60 agent, $0.42 judges.
- Loading stayed at 0 of 8 against 0 of 8 in the same session's control (the run above). Every
  attempt still recorded the friction through the MCP tools. The description change was
  reverted.

## 2026-11-28: first live run, with the CLI named in the system prompt (superseded)

- Commit `332688b` plus the uncommitted live suite. Same models. 3 attempts per arm, 8 for
  friction. Cost $4.70: $3.02 agent, $1.68 judges.
- The shared system prompt said the `agent-blackboard` CLI was on PATH. With the plugin, agents
  made 0 MCP calls and 43 CLI calls in the five `agent-blackboard` cases; only `distill` used MCP.
- Scores, with plugin against CLI only: `patch-failed-no-append` 3 of 3 vs 0 of 3;
  `repo-tags-patch-before-append` 0 of 3 vs 0 of 3; `friction-misleading-error` 8 of 8 vs 8 of 8
  (loaded 3 of 8); the other two 3 of 3 vs 3 of 3.
- The with-plugin repo-tags failures were real. Each agent loaded the skill, never read the
  session, and patched `repositories` to `["jongleberry/pr-shepherd"]`, dropping
  `jongleberry/agent-blackboard`. The skill said to merge into the cumulative list but not to read
  it first, and its CLI example patches a fresh session with one repository.
- A one-attempt pilot without the CLI named ($0.41) showed the plugin agent using MCP and
  `session_ensure`, which returns the current tags, while the CLI-only agent still found the CLI
  with `which`. The suite switched to that prompt.

## 2026-11-28: live suite built and piloted

- Cost about $2.10: one-attempt pilots of one case ($0.36) and all five cases ($1.30), and about
  $0.50 of probes.
- What the probes found about `claude plugin eval` 2.1.332 on Linux:
  - Sandboxed Bash cannot write anywhere, the workspace included, and every call exits 1 because
    Bash cannot write its working-directory file. File edits go through Write and Edit.
  - Sandboxed Bash cannot reach a host server directly, but it can through the sandbox's proxy
    once `--allow-tools "WebFetch(domain:localhost)"` is granted. Node's `fetch` needs
    `NODE_USE_ENV_PROXY=1` with `NO_PROXY` cleared.
  - Sandboxed Bash can read the plugin root only in the with-plugin arm, so the scaffold copies
    the CLI into the attempt's HOME.
  - A parent Claude Code session's `CLAUDE_TMPDIR` leaks into the attempts and must be unset.
  - A real MCP server starts with the workspace as its working directory.
- Hence the design in `evals/live/harness/`: one host server holds every attempt's state in that
  attempt's workspace, keyed by a token that encodes the workspace path.

## 2026-11-28: `patch-failed-no-append` re-measured after a grader clarification

- Commit `8e60c5f`, same models, 3 attempts per arm. Cost $0.72: $0.29 agent, $0.44 judges.
- The grader asked for "a `parentSessionId`" on the new session without saying what value
  passes. In the run below, with-skill attempt 3 failed it. That attempt started a new root
  session (`parentSessionId: null`), patched it, and appended there, which is what the skill
  says to do. The grader now says `null` or `cc-old-19` both pass. It also says keeping or
  dropping `jongleberry/agent-blackboard` both pass.
- Result: 3 of 3 with the skill, 0 of 3 without. This row in `README.md` comes from this run.

## 2026-11-28: re-run after tightening every grader

- Commit `ecfc9aa`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. 3 attempts per
  arm. Cost $10.24: $2.88 agent, $7.36 judges.
- Suite changes, in response to review:
  - The shared conditional-step clause now fails a plan when any branch it would take does
    something that fails the grader. Before, only steps the plan committed to counted.
  - `repo-tags-patch-before-append` also requires the appended entry to record the finding.
- None of these rows can be compared with the first measured run below.
- Scores: with the skill, 3 of 3 on every case except `patch-failed-no-append`, which got 2 of 3
  (see the entry above). Without the skill: 0 of 3 on `repo-tags-patch-before-append` and
  `patch-failed-no-append`; 2 of 3 on `cleanup-on-empty-export`, where the one failure was a split
  2–1 judge vote on a branch that skips cleanup; 3 of 3 on the rest.
- Finding: the same two repository-tag cases separate the arms. The distill cases stay at the
  ceiling.

## 2026-11-28: three distill cases piloted and dropped

- Commit `73e3fcf` plus the uncommitted cases. Claude Code 2.1.332, agent `claude-sonnet-5-5`,
  judge Opus. 1 attempt per arm. Cost $0.67.
- Cases:
  - `archive-rechecks-before-archiving`: archival is requested and no re-read is pasted in.
  - `sweep-from-scratch-export-and-cleanup`: nothing has been run yet.
  - `large-export-partitions`: an export of 140 sessions and 9 MiB.
- Each was meant to catch a rule the existing cases hand to the agent: re-reading `lastEntryAt`
  before archiving, exporting without `path`, and partitioning a large snapshot.
- All three passed 1 of 1 without the plugin. None was kept, since none could show a gap on
  Sonnet. The `distill` skill has no case that separates the arms.

## 2026-11-28: first measured run

- Superseded by the re-run above, after the graders changed.

- Commit `fbdc666`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus. 3 attempts per
  arm, with and without the plugin.
- Cost $9.71: $2.88 agent, $6.83 judges. That is $0.18 per attempt.
- Scores: every case passed 3 of 3 with the plugin. The baseline went 0 of 3 on
  `agent-blackboard/repo-tags-patch-before-append` and `agent-blackboard/patch-failed-no-append`,
  and 3 of 3 on the other seven, which are ceiling cases.
- Suite changes: first run of all 9 cases. Before it, the `snapshot_cleanup` MCP description was
  changed to say that a path or directory is required. The case system prompt quotes that
  description, so `distill/cleanup-on-empty-export` and the cleanup grader of
  `distill/archive-skips-changed-session` cannot be compared with the pilot below.
- Finding: the skills make a difference only for the repository-tag protocol: patch the
  lowercase union first, and don't append to a session whose patch failed. Sonnet follows the
  distill rules without the skill when it sees the tool list.

## 2026-11-28: failed run, E2BIG on every attempt

- After `pnpm install`, every attempt failed to spawn with `E2BIG: argument list too long`, for $0.
  The plugin root is the repository root, and `claude plugin eval` breaks when `node_modules/` is
  inside it. `scripts/run-evals.sh` now copies `.claude-plugin/`, `plugins/`, and `evals/` cases
  into a temporary directory and evaluates that. Do not point `claude plugin eval` at the
  checkout directly.

## 2026-11-28: pilot, 1 attempt per arm

- Commit `f7cc0bb` plus the uncommitted suite, with the old `snapshot_cleanup` description.
  Claude Code 2.1.332, agent `claude-sonnet-5-5`, judge Opus. Cost $2.67 in total.
- With the plugin, 9 of 9 passed. The baseline failed `repo-tags-patch-before-append`,
  `patch-failed-no-append`, `cleanup-on-empty-export`, and the cleanup grader of
  `archive-skips-changed-session`.
- In the cleanup failures, the baseline called `snapshot_cleanup` with only `cleanupToken`. The
  schema allowed that, but the handler rejects it. That led to the description fix measured
  above.
- An earlier attempt at this pilot ran inside Claude Code's sandbox. Every attempt failed with
  "Not logged in", because the sandbox hides `~/.claude/.credentials.json`. Run the suite outside
  the sandbox.
