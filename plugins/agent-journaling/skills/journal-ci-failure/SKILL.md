---
name: journal-ci-failure
description: Use when CI is failing or red - a required check, pipeline job, or build failed on a change request or branch - including while you fix it. Journals the failure to agent-blackboard with the check, run, commit, first error line, cause, and how to stop it recurring.
---

# Journal a CI failure

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Before you dig in, check for an earlier journal of the same failure with the `journal-recall`
skill. Then journal it with the `journal` skill while the details are fresh. An earlier match
is a repeat to reference, not a reason to skip the entry.

## When

Journal a failing CI run you had to look into, including one caused by your own mistake: the
pattern across runs is what someone can fix. Do not journal a run that was cancelled because a
newer push replaced it.

## What to capture

- The check or job, the run, and the commit.
- The first error line, verbatim, and the step that printed it.
- Whether a rerun with no change passed (a flake) or failed the same way, if you reran it.
- The cause, or that it is unknown. When a third-party service was down, say which one, and
  check its status page if you can.

## Improvements to consider

- A check that would have caught it before the push: a hook, a local lint or test step.
- A line in `AGENTS.md` or the contributing docs for the rule CI enforced that you did not know.
- For a flake: the test or step to stabilize, and what it depends on (time, network, order).
- For an outage: usually nothing in the repository. Say so.

When the failing check is a test and its error does not say why it failed, also follow
`journal-unclear-failure` in the same entry.
