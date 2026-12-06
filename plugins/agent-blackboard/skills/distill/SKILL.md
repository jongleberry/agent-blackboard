---
name: distill
description: Use when distilling accumulated agent-blackboard sessions into concrete follow-ups, sweeping finished sessions after a time window or repository filter, or turning journal snapshots into evidence-backed action items. Exports, filters and digests snapshots, has small models read the partitions, groups entries by root cause, archives only when asked, and cleans up.
---

# Distill

Read every applicable `AGENTS.md` first. Repository-local policy overrides these defaults.

Turn finished `agent-blackboard` sessions into evidence-backed follow-ups without loading raw
snapshots across MCP or leaving temporary files behind. Filing follow-ups as tickets or issues stays
the caller's job.

## Inputs

Collect or confirm these parameters before starting:

- **Selection window**: an optional `inactiveForHours` threshold (passed to `snapshot_export`)
  and/or a `since` ISO-8601 cursor (passed to `snapshot_partition`, which applies it to each
  session's `lastEntryAt ?? createdAt`).
- **Data filters**: optional repository filter (`dataArrayContains: { "repositories": "owner/name" }`
  or `data: { "repository": "owner/name" }` on export, and `repository` on `snapshot_partition`),
  plus any `agent`, `version`, or `parentSessionId` filter on export.
- **Archival flag**: `archive` (`false` by default). Never archive sessions unless the caller
  explicitly asks.
- **Partition limits**: optional `maxSessions` (default `25`) and `maxBytes` (this skill defaults to
  `262144`, small enough for a small model's context).

## Procedure

Run cleanup in a `finally`-style step regardless of success, empty results, or errors.

1. **Export a generated snapshot.**
   Call `snapshot_export` **without** `path` so the tool creates a private temporary file and
   returns `{ path, counts, checksum, manifest, cleanupToken }`. Pass all requested selection
   filters (`inactiveForHours`, `data`, `dataArrayContains`, `agent`, `version`, `parentSessionId`).
   Never pass an explicit `path` if you intend to partition or clean up through MCP.

2. **Partition into digests.**
   Always call `snapshot_partition`, even for a small export, so readers get a pre-filtered digest
   instead of raw records:

   ```json
   {
     "path": "<export.path>",
     "cleanupToken": "<export.cleanupToken>",
     "maxBytes": "<caller's maxBytes, or 262144>",
     "maxSessions": "<caller's maxSessions, or omit>",
     "since": "<iso-or-omit>",
     "repository": "<owner/name-or-omit>",
     "digest": true,
     "checksum": "<export.checksum.value>",
     "counts": "<export.counts>"
   }
   ```

   The tool applies `since` and `repository` itself and writes one `digest-<n>.jsonl` file per
   partition: session lines (`sessionId`, `parentSessionId`, `agent`, `lastEntryAt`,
   `repositories`) each followed
   by that session's entries (`createdAt`, `data`). Cite an entry by its session line's `sessionId`
   plus the entry's `createdAt`.
   A session too large for one partition is left out of the partitions and listed in `oversized`
   (`sessionId`, `entries`, `bytes`, `chunked`, `chunks`). When `chunked` is true its entries are
   written, in order, as byte-bounded chunk files in `chunks` (`path`, `index`, `total`). Do not
   raise `maxBytes` past what a small model can read. For each chunk, dispatch one small-model
   reader with the partition prompt plus the chunk note in the
   [output schema reference](references/output-schema.md). A chunk counts as read only when the
   entry count its reader read and the count its file's last line names both equal the item's
   `counts.entries`, which the reader is not told. Hold each session's chunk observations until every chunk is read, then merge them. A
   session whose chunks were all read counts as distilled, like a partitioned one. When any chunk
   fails or does not match, discard all of that session's chunk observations. When `chunked` is
   false, or a chunk failed, dispatch one more small-model
   reader with the oversized-session prompt in that reference: it reads the session once with
   `entry_get`, applies the sweep's repository filter itself, and reports `read: false` if the read
   fails or the session does not fit. List each such session in `oversizedSessions`, and never
   archive one in this run.
   Untagged entries are dropped for a repository sweep (tags are never inferred). Nothing matched
   only when both `partitions` and `oversized` are empty. Record `directory` from the response so cleanup removes
   both the snapshot and the partition directory.

3. **Read partitions with small models, then group by root cause.**
   Dispatch one subagent per partition file (and per chunk file, above), using a small, inexpensive model (such as Haiku) with
   the prompt in the [output schema reference](references/output-schema.md). Do not read or filter
   partitions in the coordinating model. Then, as the coordinator:
   - Merge candidate observations across partitions. Entries may carry a short friction name
     (e.g. `ci:lockfile-drift`); when present, group by it first.
   - Cluster entries across root and child sessions by shared root cause, not by session or
     surface symptom.
   - Promote a group to a follow-up when it recurs in at least **2 distinct sessions**, or when a
     one-off represents high severity (data loss, credential exposure, security boundary failure,
     irreversible external mutation, or a standard-workflow blocker). Leave routine one-offs as
     unpromoted evidence.
   - Keep exact `sessionId` and `createdAt` citations; set missing fields to `null` rather than
     inventing them.

4. **Return structured follow-ups.**
   Emit follow-ups with concrete changes, evidence citations, and source session ids (see
   [output schema and subagent prompt](references/output-schema.md)). Do not file issues, edit
   source code, or append distillation output back into source sessions — return the structured
   result to the caller.

5. **Archive sessions only when asked.**
   - By default, leave every session unarchived (`archivedSessions: []`).
   - Only when the caller explicitly requested archival, re-read each eligible distilled session via
     `session_search({ "sessionId": "<id>" })`. Call `session_archive({ "sessionId": "<id>" })`
     only when its current `lastEntryAt` equals the exported `lastEntryAt` that the readers copied
     from its session line. Otherwise skip it
     and leave it out of `archivedSessions`. Record `archivedAt` for each archived session.
   - In a repository-scoped sweep, do **not** archive a session whose `data.repositories` lists
     other repositories that were not part of this sweep.
   - Never archive a session left in `oversizedSessions`: it was read live or not at all.

6. **Always clean up snapshot artifacts.**
   Call `snapshot_cleanup` before returning, even if zero sessions matched or an earlier step
   failed:

   ```json
   {
     "path": "<export.path>",
     "directory": "<partition.directory-if-created>",
     "cleanupToken": "<export.cleanupToken>"
   }
   ```

   Confirm `{ "removed": true }` so no snapshot or partition files remain on disk.

## CLI fallback

When MCP is unavailable, run the identical sequence through the published CLI:

- `npx -y agent-blackboard@0.10.1 snapshot export [filters...]`
- `npx -y agent-blackboard@0.10.1 snapshot partition --path <path> --cleanup-token <token> --max-bytes <caller's maxBytes, or 262144> [--max-sessions <n>] --digest [--since <iso>] [--repository <owner/name>]`
- `npx -y agent-blackboard@0.10.1 sessions get <id>` and `npx -y agent-blackboard@0.10.1 sessions archive <id>` (only when explicitly asked and `lastEntryAt` still matches the export)
- `npx -y agent-blackboard@0.10.1 snapshot cleanup --path <path> [--directory <dir>] --cleanup-token <token>`
