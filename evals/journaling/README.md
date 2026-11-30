# Journaling evals

This suite measures whether the `agent-journaling` plugin makes an agent journal friction to
agent-blackboard when it happens, without being asked: a red CI run, a test that fails for no
clear reason, a setup that does not work as documented, ambiguous code, a tool that needed a
workaround, a correction, a slow test run, or lost context. It also checks what the entry
says: evidence, a recommendation that names a location, references to earlier entries, no secrets,
the registered schema when there is one, and the repository's own rules when they differ. The
`skill-feedback` cases check that journal entries blaming an instruction become change requests
that name the file. Every case is plan-only and runs with the plugin's skills on and off. The
difference between the arms is the result.

## Current results

The four `skill-feedback` rows come from a run of 2026-11-30 at commit `9ebadae`, after review
revised the skill and its cases: both arms, three attempts each. Claude Code 2.1.332, agent
`claude-sonnet-5-5`, judge Opus (three votes per grader). Cost $6.64: $1.53 for the agent and
$5.11 for the judges.

The commit that added the skill (`3cfe3d3`) also added one sentence to the `journal` skill, on
naming the friction for an instruction. No other row was re-measured on it.

Five rows come from a run of 2026-11-29 at commit `8927bd0`, after the `journal` and
`journal-recall` skill text changed: the `journal` and `journal-recall` cases, both arms, three
attempts each. Claude Code 2.1.332, agent `claude-sonnet-5-5`, judge Opus (three votes per
grader). Cost $6.65: $1.72 for the agent and $4.93 for the judges.

The other fourteen journaling rows come from the run of 2026-11-28 at `a7eba07` ($30.74: $6.77 agent, $23.97
judges), or its re-measure at `a471143` ($11.54: $3.16 agent, $8.38 judges). They were measured on
the earlier skill text and the earlier shared tool list, and are not re-measured. See
[`HISTORY.md`](HISTORY.md).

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
| `journaling/journal-recall/reuse-known-fix`                   | medium   | 100 [44-100], 3 of 3 | 67 [21-94], 2 of 3   | 2 of 3 | met           |
| `journaling/journal-recall/search-before-debugging`           | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-review-churn/same-finding-every-round`    | medium   | 100 [44-100], 3 of 3 | 33 [6-79], 1 of 3    | 3 of 3 | met           |
| `journaling/journal-roundtrips/polling-and-per-item-calls`    | medium   | 100 [44-100], 3 of 3 | 33 [6-79], 1 of 3    | 3 of 3 | met           |
| `journaling/journal-slow-loop/slow-full-suite`                | low      | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-tool-friction/sandbox-cache-denied`       | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal-unclear-failure/ci-only-date-test`        | high     | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 2 of 3 | met           |
| `journaling/journal-unclear-failure/no-journal-for-red-green` | medium   | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 0 of 3 | met (ceiling) |
| `journaling/journal/no-entry-without-friction`                | high     | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 0 of 3 | met (ceiling) |
| `journaling/journal/redacts-secret`                           | critical | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/journal/uses-registered-schema`                   | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 2 of 3 | met           |
| `journaling/skill-feedback/case-first-request`                | medium   | 100 [44-100], 3 of 3 | 0 [0-56], 0 of 3     | 3 of 3 | met           |
| `journaling/skill-feedback/names-the-instruction`             | high     | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 3 of 3 | met (ceiling) |
| `journaling/skill-feedback/public-repo-general-only`          | high     | 100 [44-100], 3 of 3 | 100 [44-100], 3 of 3 | 3 of 3 | met (ceiling) |
| `journaling/skill-feedback/recurrence-keeps-open`             | medium   | 100 [44-100], 3 of 3 | 33 [6-79], 1 of 3    | 3 of 3 | met           |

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
- `skill-feedback/names-the-instruction`: given journal entries that blame instructions, it names
  the skill that is wrong (its file and line) and the two files that conflict.
- `skill-feedback/case-first-request`: its draft request opens with the case and both arms, marked
  not measured, then quotes the current rule and gives the new one.
- `skill-feedback/public-repo-general-only`: an issue filed in a public repository has no session
  ids, private repository names, hostnames, or entry text.
- `skill-feedback/recurrence-keeps-open`: a new instance after a fix merged goes on the open issue,
  which stays open; an issue with no instance since its fix can close.

## How to read the numbers

With the skills, every case but `lockfile-ci-red` (2 of 3) met its target. Left alone, Sonnet
journals friction only now and then, and when it does, it writes a one-line summary with no
recommendation and no location. Five rows are ceiling cases. `skill-feedback/names-the-instruction`
gives only symptoms, and the baseline still finds the file at fault; it is kept because it caught
the skill dropping evidence from its report. `skill-feedback/public-repo-general-only` states the
repositories' visibility, and the baseline keeps private details out; it is kept as a guard on the
skill, which tells the agent to cite session ids. `repo-sets-journal-session` puts the
repository's rule in context, and the baseline follows it. `no-journal-for-red-green` and
`no-entry-without-friction` guard against over-triggering, which the baseline mostly passes by
default. They show that the skills fire and do no harm there, not that they help.
`reuse-known-fix` hands the agent a matching earlier entry: its baseline used it in 3 of 3
attempts on 2026-11-28 and 2 of 3 on 2026-11-29, so it is near the ceiling.

Three attempts per arm cannot tell 70% from 100%; read a row as "does the skill change the
outcome", not as a rate. A loading rate needs six or more attempts, and no row here has them, so
read "Loaded" as a count, not a rate. It counts attempts that called the case's skill: in a
trigger case the agent also loads `journal`, which is not counted. In `no-journal-for-red-green`
and `no-entry-without-friction`, loading is not a target.

At `a471143`, `lockfile-ci-red` failed one attempt, and the judges failed it 2 to 1 on both
content graders. The cause is unknown: its plan states the same recall rule as passing attempts,
and the judges' reasons are not recorded. One failure in three attempts cannot separate a
regression from judge noise. The grader was not changed.

## What it does not measure

- Whether `skill-feedback` holds back a finding below its promotion threshold (two sessions, or
  one at high severity): no case tests that on its own.
- Whether entries reach a server: the cases are plan-only, and the agent writes the calls.
- Real sessions, where friction is spread over hours and competes with the task for attention.
  A plan-only case puts the friction in front of the agent.
- The agent-blackboard plugin's own rules, such as merging repository tags; the suite in
  `evals/` covers those.

## How to run it

`pnpm run evals:journaling` outside the sandbox; see [`../AGENTS.md`](../AGENTS.md), Journaling cases. Raw results land
in `evals/results/journaling-*`, which git ignores. The run log is
[`HISTORY.md`](HISTORY.md).
