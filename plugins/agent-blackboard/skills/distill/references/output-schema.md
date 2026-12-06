# Distill output schema and subagent prompt

Read this reference when formatting the final distillation output or delegating read-only
partition inspection to parallel subagents.

## Output JSON shape

Return one JSON object to the caller:

```json
{
  "followUps": [
    {
      "title": "Imperative, owner-ready follow-up title",
      "rootCause": "Shared underlying cause across cited entries",
      "change": "Concrete change to implement",
      "benefit": "Expected outcome after the change",
      "destination": "ticket | AGENTS.md | test | lint | docs | skill",
      "severity": "high | medium | low",
      "sessions": ["root-1", "root-2"],
      "evidence": [
        {
          "sessionId": "root-1",
          "createdAt": "2026-01-01T00:10:00.000Z",
          "summary": "Concrete finding summary from the entry"
        }
      ]
    }
  ],
  "distilledSessions": ["root-1", "root-2"],
  "archivedSessions": [{ "sessionId": "root-1", "archivedAt": "2026-01-02T00:00:00.000Z" }],
  "skippedOneOffs": 1,
  "oversizedSessions": [{ "sessionId": "root-3", "bytes": 2400000, "read": true }],
  "cleanedUp": true
}
```

- `followUps`: sorted with recurring and high-severity items first. Reject vague titles like
  "improve reliability".
- `archivedSessions`: always `[]` unless the caller explicitly requested archival.
- `oversizedSessions`: every session `snapshot_partition` listed in `oversized` that was not fully
  read from its chunks (`chunked: false`, or a chunk read failed), with `read` `false` when its
  `entry_get` reader reported `read: false`. Never archived. `[]` when there were none. A session
  whose chunks were all read goes in `distilledSessions` instead.
- `cleanedUp`: `true` once `snapshot_cleanup` succeeds.

## Parallel partition inspection prompt

`snapshot_partition` is called with `digest: true`, so each `digest-<n>.jsonl` file is already
filtered by `since` and `repository`. Give each read-only subagent one non-overlapping partition
path, running on a small, inexpensive model (such as Haiku):

```text
Read only this local file: <partition-path>. It is a pre-filtered digest: a header line, then
session lines ({ type: "session", sessionId, parentSessionId, agent, lastEntryAt, repositories }) each followed
by that session's entries ({ createdAt, schemaId?, data }), then a summary line. Every entry in it
is in scope; do not filter by date or repository. Cite an entry with the sessionId of the session
line before it plus the entry's createdAt.
Return one JSON object:
{ "observations": [{ "sessionId", "createdAt", "rootCause", "summary", "evidence", "severity",
"repositories" }], "sessions": [{ "sessionId", "lastEntryAt", "repositories" }] }, with one
"sessions" item per session line, its values copied exactly.
Use null for any missing field; never invent values.
Do not call session_archive, snapshot_cleanup, file tickets, or edit repository files.
```

## Chunk reader prompt

A chunk file of an `oversized` session (`chunks[]`) has the same layout as a partition file: a
digest header (raw chunks have none), one session line, a run of that session's entries, and a
summary or manifest line naming `chunk: { index, total }`. Give each chunk to its own small-model
reader with the partition prompt above, with these lines added:

```text
This file is chunk <index>/<total> of the single session <id>; other chunks hold its other entries.
Read every line. Add "entriesRead" (the number of entry lines you read) and "trailerEntries" (the
entry count the file's last line names) to your JSON object. If you cannot reach the last line,
return { "entriesRead": null, "trailerEntries": null, "observations": [] }.
```

Do not put the chunk's entry count in the prompt. A chunk counts as read only when both
`entriesRead` and `trailerEntries` equal the `chunks[]` item's `counts.entries`. Hold the session's chunk observations until every chunk is read, then merge them. If any
chunk fails or does not match, discard all of that session's chunk observations, so none reach a
follow-up or count twice, and fall back to the oversized-session prompt below.

## Oversized-session prompt

A session listed in `oversized` with `chunked: false`, or one whose chunk read failed, has no
usable file. Give it its own small-model reader, once per session, with this prompt. Fill in `<repository>` for a repository sweep, or write "none":

```text
Call entry_get once: { "sessionId": "<id>", "format": "jsonl" }. Do not call it again or page it.
These are live entries, not a pre-filtered digest. Repository filter: <repository>. When it is
not "none", first call session_search once: { "sessionId": "<id>" }, for the session's own data.
Keep only entries tagged for that repository, case-insensitively, through data.repositories
(array) or data.repository (string) on the entry or on the session. Drop every other entry; never
infer a tag.
Cite an entry by sessionId "<id>" plus the entry's createdAt.
If the call fails, returns only part of the session, or the session is too large to read whole,
return { "read": false, "observations": [] } and nothing from partial content.
Otherwise return { "read": true, "observations": [...] } with observations shaped as in the
partition prompt. Use null for any missing field; never invent values.
Do not call session_archive, snapshot_cleanup, file tickets, or edit repository files.
```

The coordinating agent merges observations across partitions, deduplicates root causes, applies the
promotion threshold, optionally archives eligible sessions when explicitly requested, and runs
`snapshot_cleanup`.
