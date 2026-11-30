---
name: skill-feedback
description: Use when asked what in the agent instructions needs fixing, or to turn journal entries into changes to a skill, AGENTS.md, rule file, or doc agents follow. Names the exact file that is wrong or conflicting, drafts change requests (eval case first, then the rule), applies a promotion threshold and recurrence check, and keeps private details out of public repositories.
---

# Turn journal friction into instruction changes

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Journals record friction that an instruction caused: a skill step that names the wrong tool, an
`AGENTS.md` rule the code contradicts, two rules that disagree. Unless someone turns that into a
change to the file, the next agent pays for it again. This skill finds those entries, names the
file to fix, and drafts a change request for it.

## What counts as an instruction

Any text an agent follows: a skill (`SKILL.md` and its `references/`), `AGENTS.md` or `CLAUDE.md`,
a path-scoped rule (`.claude/rules/`, Cursor rules), a doc an agent is told to follow, a prompt or
brief, and an MCP tool's description. Name each one by its file, its section or line, and for a
skill, the skill's name and the plugin or repository it comes from.

## Gather the evidence

Read the journal without changing it.

- For many sessions, follow the `distill` skill's export, partition and cleanup steps, and give its
  readers this skill's question: which entries blame an instruction. Archive nothing unless the
  caller asks, as distill says.
- For a few sessions, read them with `session_search` and `entry_get`.
- Search archived sessions too (`session_search` with `archived: 1`, then `entry_get`): a distilled
  session keeps its entries, and a snapshot export leaves it out. A recurrence check that skips
  them can call a window quiet when it is not.

Look for entries from `journal-ambiguity`, `journal-correction`, `journal-asked-human` and
`journal-review-churn`, entries whose `friction` names a file (`skill:journal-recall`,
`agents-md:testing`), and any entry that quotes an instruction or describes a step that failed.

An entry often gives only the symptom: the command that failed, or the doubt the agent had. Find
the instruction behind it yourself. Search the skills, `AGENTS.md`, rules and docs the agent had
for the step or command the entry quotes, and name every one that says it. Do not stop at the
first match: two files that disagree are a conflict.

Then open the current file. A change to its wording does not mean the problem is fixed: check
that an agent following it today would not hit the failure the entry records. If it would not,
there is no request to make.

## Say what is wrong, and with which file

Classify each finding:

| Kind        | Meaning                                                              | Name                                      |
| ----------- | -------------------------------------------------------------------- | ----------------------------------------- |
| wrong       | It contradicts the code, the tool's behavior, or a fact you checked. | The file and line, and the fact it breaks |
| conflicting | Two instructions disagree for the same situation.                    | Both files and lines, and which one wins  |
| missing     | Agents kept needing a rule that no instruction gives.                | The file it belongs in                    |
| unclear     | Agents read it two ways. The entries show both readings.             | The file and line, and both readings      |

For a conflict, say which one wins today (a repository's `AGENTS.md` overrides a shared skill that
defers to it). Ask for a change only when the loser is wrong as a default, or does not defer when
it should.

## When a finding becomes a request

- **Threshold.** Promote a finding seen in two distinct sessions, or once at high severity:
  data loss, a leaked credential, a security boundary crossed, an irreversible external action, or
  a blocked standard workflow. Report the rest as evidence below the threshold.
- **No duplicates.** Search open issues and pull requests in the repository that owns the file.
  When one already asks for the change, add the new evidence to it instead of filing again.
- **Recurrence.** Keep a request open until a later window of journal entries, after its change
  merged, shows no new instance. A new instance after the change means the change did not work:
  say so on the request. Work this out from the journal and the open issues each time; keep no
  state of your own.

## The request, case first

1. **The case.** The prompt or situation that shows the mistake, and what passes and what fails.
   When the file has an eval suite, give the case and both arms: the score with the current text
   and with the proposed text, measured in the same session. When the suite also runs a
   without-skill arm, give that result too. When nothing was measured, say "not measured" for
   each arm rather than leave them out.
2. **The rule.** The current text, quoted with its file and line, and the proposed text.
3. **The evidence.** How many sessions, the severity, and the kind from the table above. In
   the draft you return, cite each entry by its session id and `createdAt`.

## Where it goes

The request goes to the repository that owns the file. When that repository is public, send only
the general request: the case, the rule, and how often it happened. Leave out session ids, entry
text, private repository names, paths and hostnames from other projects, and people's names.
Keep the full evidence where it came from, and do not link to it from the public request. The same
holds for a comment that adds evidence to an existing request: in a public repository, it says how
many new instances there were and when, not what the entries say.

Return the drafts to the caller, with the full evidence: your report to the caller is not the
public request, so it keeps the session ids. File issues, or comment on or close existing ones,
only when the caller asks for that. Otherwise return each as a draft.
