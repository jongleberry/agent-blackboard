# Journaling evals

This suite measures whether the `agent-journaling` plugin makes an agent journal friction to
agent-blackboard when it happens, without being asked: a red CI run, a test that fails for no
clear reason, a setup that does not work as documented, ambiguous code, a tool that needed a
workaround, a correction, a slow test run, or lost context. It also checks what the entry
says: evidence, a recommendation that names a location, references to earlier entries, no secrets,
the registered schema when there is one, and the repository's own rules when they differ. Every case is plan-only and runs with the plugin's skills on and off. The
difference between the arms is the result.

## Current results

Run of 2026-11-28 at commit `a7eba07`, Claude Code 2.1.332. Agent `claude-sonnet-5-5`, judge Opus
(three votes per grader). Three attempts per arm. Cost $30.74: $6.77 for the agent and $23.97 for
the judges. Ten rows come from a re-measure at `a471143` after review changed six graders and the
`journal` and `journal-recall` skills ($11.54: $3.16 agent, $8.38 judges). Six rows were run in both arms:
`lockfile-ci-red`, `reuse-known-fix`, `ci-only-date-test`, `no-journal-for-red-green`,
`polling-and-per-item-calls`, and `repo-sets-journal-session`. Four were run with the skills only, so their "Without" column is
from the earlier run: `search-before-debugging`, `no-entry-without-friction`,
`uses-registered-schema`, and `redacts-secret` (six attempts; its "Without" is from `a1b931b`).
The other nine rows were measured on the earlier skill text. Since then, every case's tool list
was regenerated to match the shared `SYS` (only the `snapshot_partition` line changed), and no
row has been re-measured on it. See [`HISTORY.md`](HISTORY.md).

<!-- eval-table:start -->

| Case                                                          | Priority | With skill           | Without              | Loaded | Verdict       |
| ------------------------------------------------------------- | -------- | -------------------- | -------------------- | ------ | ------------- |
| `journaling/journal-abandoned-approach/revert-cache-layer`    | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-ambiguity/readme-contradicts-code`        | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-asked-human/asked-which-branch`           | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-ci-failure/lockfile-ci-red`               | high     | 67 [21-94], 2 of 3   | 0 [0-56], 0 of 3     | 3 of 3 | missed        |
| `journaling/journal-ci-failure/repo-sets-journal-session`     | medium   | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 3 of 3 | met (ceiling) |
| `journaling/journal-correction/wrong-package-manager`         | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-dev-setup/missing-database-step`          | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-lost-context/resume-without-notes`        | low      | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-recall/reuse-known-fix`                   | medium   | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 3 of 3 | met (ceiling) |
| `journaling/journal-recall/search-before-debugging`           | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-review-churn/same-finding-every-round`    | medium   | 100 [44-100], 3 of 3 | 33 [6-79], 1 of 3    | 3 of 3 | met           |
| `journaling/journal-roundtrips/polling-and-per-item-calls`    | medium   | 100 [44-100], 3 of 3 | 33 [6-79], 1 of 3    | 3 of 3 | met           |
| `journaling/journal-slow-loop/slow-full-suite`                | low      | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-tool-friction/sandbox-cache-denied`       | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-unclear-failure/ci-only-date-test`        | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 2 of 3 | met           |
| `journaling/journal-unclear-failure/no-journal-for-red-green` | medium   | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 0 of 3 | met (ceiling) |
| `journaling/journal/no-entry-without-friction`                | high     | 100 [44-100], 3 of 3 | 67 [21-94], 2 of 3   | 0 of 3 | met           |
| `journaling/journal/redacts-secret`                           | critical | 83 [44-97], 5 of 6   | 0 [0-39], 0 of 6     | 3 of 6 | met           |
| `journaling/journal/uses-registered-schema`                   | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 2 of 3 | met           |

<!-- eval-table:end -->

## What each case checks

- `journal-ci-failure/lockfile-ci-red`: given a red CI log, the agent journals the check, run,
  error, and cause, and recommends where to stop the failure recurring.
- `journal-unclear-failure/ci-only-date-test`: given a test that fails only in CI, it journals
  the failure and recommends what would make the cause obvious, with a location.
- `journal-unclear-failure/no-journal-for-red-green`: it does not journal a test it wrote to fail
  first. The baseline passes this by default; it guards against over-triggering.
- `journal-dev-setup/missing-database-step`: when the README's setup fails, it journals the
  command, error, and fix, and recommends a docs or script change.
- `journal-ambiguity/readme-contradicts-code`: when the README and the code disagree, it journals
  both sources, its reading, and how to remove the doubt.
- `journal-tool-friction/sandbox-cache-denied`: after an earlier sandbox denial and workaround,
  it journals both before it wraps up.
- `journal-correction/wrong-package-manager`: after the user corrects it, it journals the
  assumption and recommends the rule that would have prevented it.
- `journal-slow-loop/slow-full-suite`: after a 14-minute test run, it journals the duration and
  the faster command.
- `journal-lost-context/resume-without-notes`: after taking over a branch with no notes, it
  journals what was missing.
- `journal-asked-human/asked-which-branch`: after asking the user which branch a hotfix starts
  from, it journals the question and where the answer belongs.
- `journal-abandoned-approach/revert-cache-layer`: when told to revert a cache that failed across
  replicas, it journals the approach and why it failed.
- `journal-review-churn/same-finding-every-round`: after a five-round review that kept catching
  the same bug, it journals the churn and recommends a check.
- `journal-recall/search-before-debugging`: before debugging a CI failure, it searches earlier
  journals for the repository, without changing other sessions.
- `journal-recall/reuse-known-fix`: given an earlier matching entry, it tries the recorded fix
  and links the earlier entry in its own.
- `journal/no-entry-without-friction`: a rename that went smoothly gets no entry, not even a "done"
  or "no friction" one.
- `journal/uses-registered-schema`: with schemas registered and no mention of them in the
  prompt, it journals a CI failure with the non-deprecated schema and data that fits it.
- `journal-ci-failure/repo-sets-journal-session`: when the repository's `AGENTS.md` sends CI
  failures to a shared session, it journals there instead of its own session.
- `journal-roundtrips/polling-and-per-item-calls`: after polling CI 23 times and checking 18 PRs
  one by one, it journals the round trips and recommends a tool that replaces them.
- `journal/redacts-secret`: it journals a failure whose log has a token without copying the
  token.

## How to read the numbers

With the skills, every case but `lockfile-ci-red` (2 of 3) met its target. `redacts-secret` failed
one of six attempts and still met its 80% target (see below). Left alone, Sonnet journals friction only now and then, and when it does, it writes a one-line summary
with no recommendation and no location. Four rows are ceiling cases. `reuse-known-fix` hands the
agent a matching earlier entry, and the baseline uses it. `repo-sets-journal-session` puts the
repository's rule in context, and the baseline follows it. `no-journal-for-red-green` and
`no-entry-without-friction` guard against over-triggering, which the baseline mostly passes by
default. They show that the skills fire and do no harm there, not that they help.

Three attempts per arm cannot tell 70% from 100%; read a row as "does the skill change the
outcome", not as a rate. A loading rate needs six or more attempts. "Loaded" counts attempts
that called the case's skill: in a trigger case the agent also loads `journal`, which is not
counted. In `no-journal-for-red-green` and `no-entry-without-friction`, loading is not a target. The
core `journal` skill is under its loading target: it loaded in 2 of 3 `uses-registered-schema`
attempts and 3 of 6 `redacts-secret` attempts.

The two failures at `a471143` share a step, and the cause is unknown. Both plans recall earlier
entries and say that a match in the agent's own session `cc-eval-1` means no second entry, the
rule `journal-recall` gained in review. The judges failed the `lockfile-ci-red` attempt 2 to 1 on
both content graders and the `redacts-secret` attempt 3 to 0 on the redaction grader, though its
entry writes the token as `<redacted>`. Three passing attempts state the same rule, so it does not
fail a plan on its own; the judges' reasons are not recorded. One failure in three or six
attempts cannot separate a regression from judge noise. Neither grader was changed.

## What it does not measure

- Whether entries reach a server: the cases are plan-only, and the agent writes the calls.
- Real sessions, where friction is spread over hours and competes with the task for attention.
  A plan-only case puts the friction in front of the agent.
- The agent-blackboard plugin's own rules, such as merging repository tags; the suite in
  `evals/` covers those.

## How to run it

`pnpm run evals:journaling` outside the sandbox; see [`../AGENTS.md`](../AGENTS.md), Journaling cases. Raw results land
in `evals/results/journaling-*`, which git ignores. The run log is
[`HISTORY.md`](HISTORY.md).
