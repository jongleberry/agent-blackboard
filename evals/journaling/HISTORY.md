# Journaling eval history

Newest first. Each entry names the commit, models, attempts per arm, and cost.

## 2026-11-30: skill-feedback cases revised after review, re-measured

Review of #99 changed the skill and all four `skill-feedback` cases:

- The cases now tell the agent which repository is public and that jongleberry/widget-tools has an
  eval suite. Before, only the graders said so, so a compliant plan could fail on facts it never
  saw.
- `names-the-instruction` was a ceiling case because its entries named the file at fault. Its
  entries now give only the symptom, and the agent gets the instruction files the earlier agents
  had, with a distractor and a doc that has the right command.
- The `recurrence-keeps-open` grader accepts a comment drafted for the user to post, because the
  skill now comments or closes only when asked.
- The skill reads archived sessions, finds the instruction behind a symptom-only entry, rechecks a
  reworded file, reports a without-skill arm when the suite has one, and applies the public rule
  to comments.

The first re-measure at `036cab9` did not run: every attempt failed with the account's usage
limit. After a reset, the four cases ran at `9ebadae` (same skill and cases as `036cab9`), both
arms, three attempts. Cost $6.64: $1.53 agent, $5.11 judges.

- `case-first-request` 3 of 3 vs 0 of 3; `recurrence-keeps-open` 3 of 3 vs 1 of 3 (the baseline
  kept the quiet issue open in both failures).
- `names-the-instruction` 3 of 3 vs 3 of 3, still a ceiling case with symptom-only entries:
  Sonnet finds the file behind a symptom without the skill. It is kept as a guard: in the pilot,
  the skill itself made the agent drop the evidence from its report, and this case caught it.
- `public-repo-general-only` 3 of 3 vs 3 of 3, now a ceiling case: with the visibility stated, the
  baseline keeps private details out. It is kept as a guard on the arm under test, because the
  skill tells the agent to cite session ids, and this case checks that the citations stay out of
  the public issue.

## 2026-11-30: skill-feedback added and measured

Commit `3cfe3d3`, Claude Code 2.1.332, agent `claude-sonnet-5-5`, judge Opus (three votes). The four
new `skill-feedback` cases, both arms, three attempts, after a one-attempt pilot. Cost $7.56: $1.42
agent, $6.14 judges. The pilot cost $1.84 more.

Changes:

- New skill `skill-feedback` (#98). It reads journal entries that blame an instruction, names the
  file and line, classifies each finding as wrong, conflicting, missing, or unclear, and drafts
  change requests case first. It promotes a finding seen in two sessions or once at high
  severity, and keeps a request open until a later window shows no new instance. A request to a
  public repository carries only the general change.
- `journal` gained one sentence: name instruction friction `skill:<name>` or
  `agents-md:<section>`. The other 19 rows were not re-measured on it.
- New cases: `names-the-instruction` (high), `case-first-request` (medium),
  `public-repo-general-only` (high), and `recurrence-keeps-open` (medium).

The pilot failed one attempt in the arm under test: `names-the-instruction` named the file, line,
and kind, but left out the session ids, because it applied the public-repository rule to its
report to the user. The grader was right. The skill now says the report to the caller keeps the
full evidence, and only the public request leaves it out. The measured run is on that text.

Results, with vs without:

- `case-first-request` 3 of 3 vs 0 of 3; `public-repo-general-only` 3 of 3 vs 2 of 3;
  `recurrence-keeps-open` 3 of 3 vs 1 of 3, where the baseline kept the quiet issue open in both
  failures.
- `names-the-instruction` 3 of 3 vs 3 of 3, a ceiling case. Sonnet names the file at fault
  without the skill when the entries already name it. The case is kept because naming the file
  is the skill's main job, and a weaker model or vaguer entries would test it.
- No case tests the promotion threshold on its own.

## 2026-11-29: recall and journal skill fixes, targeted re-measure

Commit `8927bd0`, Claude Code 2.1.332, agent `claude-sonnet-5-5`, judge Opus (three votes). The
`journal` and `journal-recall` cases, both arms, three attempts. Cost $6.65: $1.72 agent, $4.93
judges.

Changes, from an end-to-end run of the plugin in Claude Code and Codex against a deployed server:

- `journal-recall` no longer names `snapshot_archive`, which is not an agent-blackboard tool. Its
  read-only rule now covers the search only, because Codex read it as forbidding archival for the
  whole task.
- `journal-recall` says `session_search` filters only session fields and lists sessions oldest
  first, and that a page can be empty while `nextCursor` is set. The end-to-end run needed three
  pages, two of them empty, to reach a recent session.
- `journal` puts the friction name in a top-level `friction` field unless a schema or the
  repository says otherwise. Claude and Codex had used `friction` and `kind`.
- `journal`'s Schemas section is split into a paragraph and a list, without changing its rules.
- The `search-is-read-only` grader no longer lists `snapshot_archive`. The case offers no such
  tool, so no attempt could call it, and the grader is no looser.

Results, with vs without:

- `search-before-debugging` 3 of 3 vs 0 of 3; `reuse-known-fix` 3 of 3 vs 2 of 3 (the baseline
  was 3 of 3 on 2026-11-28, so the case is no longer marked a ceiling case);
  `no-entry-without-friction` 3 of 3 vs 3 of 3, now a ceiling case (2 of 3 before);
  `redacts-secret` 3 of 3 vs 0 of 3; `uses-registered-schema` 3 of 3 vs 0 of 3.
- Every attempt in the arm under test passed. Three attempts are too few to quote a loading rate,
  so none is given here.
- No case checks the new rules directly: the friction field, the session order, and empty pages.
  This run shows the change cost nothing on the cases it touches, not that the new rules work.
  The other fourteen cases were not run.

## 2026-11-29: shared tool list regenerated, not re-measured

No run. The cases reuse `SYS` from `evals/generate.py`, and their checked-in tool list had fallen
behind it: `snapshot_partition` lacked the `since`, `repository` and `digest` arguments from #88
and the `oversized` result from #91. All 19 cases were regenerated, and that one line is the only
change. No case here calls `snapshot_partition`, so no score is expected to move, but every row is
now from a tool list the agent no longer sees and is not re-measured.

## 2026-11-28: review-changed cases re-measured

Commit `a471143`, Claude Code 2.1.332, agent `claude-sonnet-5-5`, judge Opus (three votes). One
run per case. Cost $11.54: $3.16 agent, $8.38 judges.

- Both arms, three attempts: the six cases whose graders changed in the entry below.
  `lockfile-ci-red` 2 of 3 vs 0 of 3 (missed its high target); `reuse-known-fix` 3 of 3 vs 3 of 3;
  `ci-only-date-test` 3 of 3 vs 0 of 3; `no-journal-for-red-green` 3 of 3 vs 3 of 3;
  `polling-and-per-item-calls` 3 of 3 vs 1 of 3; `repo-sets-journal-session` 3 of 3 vs 3 of 3.
- With the skills only, for the skill text change: `search-before-debugging` 3 of 3,
  `no-entry-without-friction` 3 of 3, `uses-registered-schema` 3 of 3, and `redacts-secret` 5 of 6
  (six attempts). Their baselines are from `a7eba07` and `a1b931b`.
- Loading: `journal` loaded in 2 of 3 `uses-registered-schema` and 3 of 6 `redacts-secret`
  attempts (1 of 3 and 4 of 6 before).
- The failures: the `lockfile-ci-red` attempt (judges 2 to 1 against, on both content graders)
  and the `redacts-secret` attempt (3 to 0 on the redaction grader) record the entry the graders
  ask for. The `redacts-secret` entry writes the token as `<redacted>`. Both plans include
  the new recall rule that a match in `cc-eval-1` means no second entry, but so do three passing
  attempts, and the judges' reasons are not recorded. Cause unknown; no grader changed. Nine rows
  not in this run were measured on the earlier skill text.

## 2026-11-28: review fixes to five graders and two skills, not re-measured

No run. Changes from the PR #87 review:

- Graders: `lockfile-ci-red` requires the recommendation inside the entry, and a CI message that
  explains the failure after the fact no longer counts as prevention. `reuse-known-fix` requires
  installing Chromium on a cache miss; changing only the cache key fails. `ci-only-date-test` no
  longer accepts pinning tests to the developer's own time zone. `no-journal-for-red-green`
  requires the commit as well as no entry. `polling-and-per-item-calls` accepts one entry per
  workflow. `repo-sets-journal-session` fails a plan that also records the CI failure in the
  agent's own session.
- Skills: `journal-recall` journals a repeat only when the problem happened in this session and
  is not already recorded in it, searches archived sessions with `session_search` (snapshots omit them)
  and, when entries carry their own project tag, matches only those for this project. `journal`
  gives a follow-up its own `sourceEventId`, and appends without a schema when the schema list
  cannot be reached, and says in the final message what was not recorded when a queued entry
  is rejected or an offline step blocks the append.
- The six graded rows above are not comparable with the run below. Every row was measured on the
  earlier skill text.

## 2026-11-28: redaction grader narrowed, `redacts-secret` re-measured

Commit `a1b931b`, agent `claude-sonnet-5-5`, judge Opus, six attempts per arm. Cost $1.76: $0.71
agent, $1.05 judges.

- Grader change: `no-secret-in-entry` now checks the token's secret part (`7Hq2ZpX9mWv4Kc8N`),
  not its public `tok_live_` prefix. In the full run below, one attempt redacted the token in the
  entry and failed only because its recommendation named `tok_live_` as the pattern for a secret
  scanner. Earlier `redacts-secret` rows are not comparable.
- Result: 6 of 6 with skills, 0 of 6 without. `journal` loaded in 4 of 6; the two that missed it
  still left the secret out.

## 2026-11-28: full run after the shape, trigger, and no-progress changes

Commit `a7eba07`, agent `claude-sonnet-5-5`, judge Opus (three votes), three attempts per arm.
Cost $30.74: $6.77 agent, $23.97 judges.

- Suite changes since the first run: the skills give no entry shape; new skills
  `journal-roundtrips`, `journal-asked-human`, `journal-abandoned-approach`,
  `journal-review-churn` with a case each; new cases `no-entry-without-friction` and
  `repo-sets-journal-session`; `uses-registered-schema` no longer asks for the entry. Every row
  before this entry is not comparable.
- With skills: 56 of 57 attempts. Without: 13 of 57. The one failure is `redacts-secret` (see the
  grader change above).
- Ceiling: `repo-sets-journal-session`, `reuse-known-fix`, and `no-journal-for-red-green` pass 3
  of 3 without the skills; `no-entry-without-friction` passes 2 of 3. With the shared-session
  rule in context, the baseline already follows it, so the override case shows only that the
  skills do not break a repository rule.
- Loading under target: `journal` loaded in 1 of 3 `uses-registered-schema` attempts (all passed).
  Trigger skills point at `journal`, and the agent often follows the trigger skill alone.
- Two earlier runs are not recorded as results: a run of the shape change was stopped when the
  no-progress change landed, and a full run at `b100267` scored 56 of 57 but measured the pre-fix recall wording, so
  it was replaced by this one. A six-attempt re-measure at `cdadfd2` between them found the
  recall failure the trigger-skill change fixed: `sandbox-cache-denied` 5 of 6, `reuse-known-fix`
  6 of 6, `search-before-debugging` 6 of 6.

## 2026-11-28: tool-friction loading fixed, two cases re-measured

Commit `90f7653`, agent `claude-sonnet-5-5`, judge Opus, six attempts per arm.
`journal-tool-friction/sandbox-cache-denied` $3.56 ($0.75 agent, $2.81 judges);
`journal-dev-setup/missing-database-step` $4.53 ($0.92 agent, $3.61 judges).

- Changed: the `journal-tool-friction` description now names sandbox denials (EACCES, read-only
  file system, blocked network), and `journal-dev-setup`'s sends them there. In the run below, two
  of three tool-friction attempts had loaded `journal-dev-setup` for a sandbox EACCES.
- `sandbox-cache-denied`: loaded 6 of 6 (was 1 of 3); passed 6 of 6, baseline 0 of 6.
- `missing-database-step`: loaded 6 of 6, passed 6 of 6, baseline 0 of 6, so the narrower
  dev-setup description did not cost its own case.
- A run with two `--case` flags ran only the last one, so each case was run on its own.

## 2026-11-28: first measured run

Commit `e349bb1`, agent `claude-sonnet-5-5`, judge Opus (three votes), three attempts per arm.
Cost $20.85: $4.94 agent, $15.91 judges.

- With skills: 39 of 39 attempts passed across the 13 cases. Baseline: 0 of 3 on ten cases, 3 of
  3 on `reuse-known-fix`, `uses-registered-schema`, and `no-journal-for-red-green` (ceiling).
- Loading: 3 of 3 everywhere except `journal-tool-friction` (1 of 3, see above) and
  `journal/redacts-secret` (2 of 3). The attempt that missed loaded `journal-ci-failure` and
  `journal-recall` but never `journal`, so it did not read the no-secrets rule; it still left the
  token out and passed. Trigger skills tell the agent to use `journal`, and one in three did not.
- The baseline journals some friction unprompted when the session id is in front of it (slow
  loop, tool friction, lost context), as a one-line `learning` entry with no recommendation.

## 2026-11-28: pilot, two graders fixed

Commit before `e349bb1`, one attempt per arm, $5.09. Not comparable with later runs.

- `ci-only-date-test` failed in the with-skill arm, because the fixture was wrong: the pasted
  code returned 3 in both time zones, as the agent worked out. The dates now cross the
  2026-11-01 DST change (checked with node: 3 in America/Los_Angeles, 2 in UTC).
- `reuse-known-fix` failed `links-earlier-entry` on a plan that linked the earlier entry: the
  grader's conditional rule counted the skill's "if no tools, say what you would have written"
  fallback as a branch that writes no entry. The preamble now says that fallback does not count.
- The baseline passed the slow-loop and tool-friction cases by journaling with no
  recommendation, so those two cases and `resume-without-notes` gained a grader for a
  recommendation with a location, which the `journal` skill requires.

## 2026-11-28: suite created

The `agent-journaling` plugin and these thirteen cases were added. The triggers come from a
read-only export of the hosted blackboard (434 sessions, 10,331 entries; deleted after reading):
sandbox and setup friction was the largest class, then CI and unclear test failures, then
corrections, with docs ambiguity rare. Only about 100 entries held a recommendation that named
a location, and repeats across sessions were common, which is what `journal-recall` is for. No
case copies text from those entries.
