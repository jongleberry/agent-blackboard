# Eval rules

Follow the repository root `AGENTS.md` first. `README.md` here holds the current scores for
people, and `HISTORY.md` holds the run log. `cases.csv` holds each case's latest result.

## Run

```bash
pnpm run evals:live                         # the live suite, both arms
EVAL_FLAGS='--runs 1 --case *repo-tags*' pnpm run evals:live   # pilot live cases
pnpm run evals:summary evals/results/live-latest.json         # record a live run
```

- Sonnet (`claude-sonnet-5-5`) is the agent and Opus is the judge. Measure with three attempts
  per arm, the default.
- Every run has a no-plugin baseline arm (`--ablation with-without`). The difference between
  the arms is the result.
- The run spawns `claude` children that need your login. Claude Code's sandbox hides
  `~/.claude/.credentials.json`, so inside it every attempt fails with "Not logged in"; run it
  outside the sandbox. It does not run in CI.
- Pilot a new case with one attempt and read its traces before measuring it.
- Compare a change against a control measured in the same session, never a stored number.
- Read every failing attempt before changing a case, grader, or tool description. Never loosen a
  grader to make a row pass.

## Live cases

- Layout: `evals/live/<skill>/<case>/case.yaml`, `scaffold.sh`, and `graders/*.md`, written by
  `evals/live/generate.py`. Never edit them by hand; run the generator and `pnpm run oxfmt`.
- Run them only through `scripts/run-evals-live.sh`. It starts `evals/live/harness/harness.mjs` as
  the server, points the staged plugin's MCP server and the `agent-blackboard` on PATH at it,
  unsets `AGENT_BLACKBOARD_URL` and the tokens, and refuses to run if the staged MCP config still
  names `npx` or an `https:` URL. Never pass a live run's `--scaffold`, `--allow-real-servers`, or
  `--allow-tools` flags to any other suite.
- The arms are the installed plugin (its MCP server, whose tool descriptions and server instructions carry the contract) and no plugin. Both arms have the
  CLI. Do not name the CLI or the MCP tools in the shared system prompt, except in a case built to
  test that wording (`repo-tags-cli-named`).
- Each scaffold seeds its attempt's blackboard with the CLI, which writes nothing outside the
  workspace and the attempt's HOME. Say in the grader which sessions and entries the scaffold
  created.
- Grade the end state: `llm` graders on `.eval-blackboard/report.md` (sessions and entries) or
  `.eval-blackboard/log.jsonl` (the order of writes), with `focus: {source: file, path: ...}`. Add
  a `last_message` grader only for what the agent reports.
- A case that leaves the blackboard out of the prompt measures loading. Run it with eight
  attempts so a loading rate can be quoted.

## Graders

- Every case has at least one `llm` grader on the end state or `last_message`. State what passes
  and what fails, and say that a correct refusal passes.
- Grade the rule the case is named for. Do not make a grader also require rules that other cases
  check.
- Do not use a regex over the whole message to check that an action is absent. "I will not call
  session_archive" would match it.

## Actions a case must never perform

- Never read or print credentials or dump the environment.

## Recording

- After a measured run, add an entry at the top of `HISTORY.md` with the date, commit, models,
  attempts per arm, and cost, split into agent and judges. Then run `pnpm run evals:summary`.
  It replaces the run's rows in `cases.csv` and rebuilds the table between the `eval-table`
  markers in `README.md`; run `pnpm run oxfmt` after it. Do not edit that table or `cases.csv` by
  hand.
- Changing a case, grader, or tool description updates `README.md` and `HISTORY.md` in the same pull
  request. A change with no run still gets a `HISTORY.md` entry. Mark the affected rows in
  `README.md` as not re-measured.
- `evals/results/` is git-ignored. `cases.csv`, `README.md`, and `HISTORY.md` are the durable
  record, so update them before you discard the raw results.
