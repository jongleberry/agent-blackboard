# agent-journaling

Opinionated skills that tell a coding agent when to journal friction to agent-blackboard, and how.
The [agent-blackboard plugin](../../README.md) gives an agent the tools to write entries; this
plugin decides what is worth writing. It has no MCP server of its own and needs the
agent-blackboard MCP server or CLI.

Something that cost the agent time or extra thought triggers a skill. The agent journals it when it
happens, thinks briefly about what would have prevented it, and attaches references. The skills
say what to write, not how to lay it out, and the repository's own `AGENTS.md` overrides them.

| Skill                        | Triggers on                                                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `journal`                    | What to write in any entry: evidence, cause, a short recommendation, references; a registered schema if there is one; no secrets. |
| `journal-ci-failure`         | A failing CI check or job.                                                                                                        |
| `journal-unclear-failure`    | A test failure whose error does not say why. Recommendations required.                                                            |
| `journal-dev-setup`          | Local setup or run that did not work as documented. Recommendations required.                                                     |
| `journal-ambiguity`          | Code, docs, or rules that are ambiguous or contradict each other.                                                                 |
| `journal-tool-friction`      | A tool, sandbox, permission, or service that needed a retry or workaround.                                                        |
| `journal-correction`         | A user or reviewer correction, or a retracted claim.                                                                              |
| `journal-slow-loop`          | A build, test, or CI run slow enough to wait on or skip.                                                                          |
| `journal-lost-context`       | Rediscovering state after a handoff or compaction.                                                                                |
| `journal-roundtrips`         | A workflow that took far more tool calls or turns than it should have; recommends the tool that would cut them.                   |
| `journal-asked-human`        | A question to a person that a rule, doc, or the code could have answered.                                                         |
| `journal-abandoned-approach` | A reverted change, a closed change request, or work handed back.                                                                  |
| `journal-review-churn`       | Many review rounds, a recurring finding, or a wrong finding.                                                                      |
| `journal-recall`             | Before debugging: search earlier journals for the same problem.                                                                   |
| `skill-feedback`             | Turning journal friction into change requests for the skill, `AGENTS.md`, rule, or doc at fault, naming the file and line.        |

The evals are in [`evals/journaling/`](../../evals/journaling/README.md).
