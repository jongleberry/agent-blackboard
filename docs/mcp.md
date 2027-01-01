# MCP tools

Start the stdio server with `agent-blackboard mcp`. It reads `AGENT_BLACKBOARD_URL` and
`AGENT_BLACKBOARD_TOKEN`. Credential management is intentionally CLI/admin-only.

Pass `sessionId` explicitly: the id the harness gives the agent or, when it gives none, one the agent
generates once and reuses for the whole session. The MCP server never generates an id. It resolves an
omitted one only from its own environment or a per-worktree file; see
[which id to pass](session-id-resolution.md#which-id-an-agent-passes).

## `snapshot_export`

Streams all selected unarchived sessions and their entries into a local immutable JSONL file:

```json
{
  "path": "/absolute/path/evidence.jsonl",
  "parentSessionId": null,
  "inactiveForHours": 8,
  "data": { "repository": "example/tooling" }
}
```

Every argument is optional. Omit `path` to create a unique file under the system temporary
directory. Supported filters are `parentSessionId`, `agent`, `version`, `data`, `dataArrayContains`,
`inactiveForHours`, and `repository`; archived sessions are never included. `repository`
(`owner/name`) keeps only sessions tagged for it on the session or on any entry (`data.repositories`
or `data.repository`, case-insensitive), each with all its entries. Sessions it drops never count
toward the export size limit, so only the kept sessions can reach it. Pass the same `repository`
to `snapshot_partition`, which keeps an entry when the entry or its session is tagged for it.

The result contains `path`, counts (including bytes), a SHA-256 checksum, the verified
terminal manifest, and — when `path` is omitted — a `cleanupToken` capability required to
partition or clean up the generated file. Snapshot records never cross the MCP connection. The
completed file is read-only, and any partial, malformed, oversized, or otherwise incomplete output
is deleted.

## `snapshot_partition`

Splits a generated temporary snapshot (from `snapshot_export` without `path`) into bounded,
session-preserving read-only partition files:

```json
{
  "path": "/tmp/agent-blackboard-snapshot-<uuid>.jsonl",
  "cleanupToken": "<cleanup-token>",
  "maxSessions": 25,
  "maxBytes": 1048576,
  "checksum": "<sha256-hex>",
  "counts": { "sessions": 40, "entries": 210, "records": 251, "bytes": 48200 }
}
```

`path` and `cleanupToken` are required; `maxSessions`, `maxBytes`, `checksum`, `counts`, `since`,
`repository`, and `digest` are optional. Enforces the same generated-path and ownership checks as `agent-blackboard snapshot partition`,
returning `{ "directory", "partitions", "oversized", "cleanupToken" }`. A session larger than
`maxBytes` on its own never splits across partitions: it is left out of every partition and listed
in `oversized` as `{ "sessionId", "entries", "bytes", "chunked", "chunks" }` (`bytes` is its size in
the partition format). It is written alone as read-only chunk files
`<partition|digest>-oversized-<n>-<k>.jsonl` in the same directory (`n` numbers the oversized
session, `k` the chunk): each holds the digest header (raw chunks have none), the session line, a contiguous run of its
entries in order, and a trailer naming `chunk: { index, total }`, and none exceeds `maxBytes`. Each
`chunks` item is `{ "path", "counts", "checksum", "manifest", "index", "total" }`. When one entry
cannot fit a chunk by itself, no chunk file is written and the item is `"chunked": false` with
`"chunks": []`; read that session alone with `entry_get`. Entry data is never truncated.

Opt-in filters run client-side, so they work against any server and change nothing in the
`GET /snapshot` query: `since` (ISO-8601) keeps sessions whose `lastEntryAt ?? createdAt` is
strictly after it (equal is dropped); `repository` (`owner/name`) keeps entries tagged through
`data.repositories` (array) or `data.repository` (string), case-insensitively. An entry counts as
tagged when the entry or its session carries the tag; an untagged entry in an untagged session is
dropped, since tags are never inferred. Sessions left with no entries are dropped. `digest: true`
writes compact `digest-<n>.jsonl` files instead of raw records: a `{"type":"digest"}` header (format
and applied filters), then each kept session as a `{"type":"session","sessionId","parentSessionId",
"agent","lastEntryAt","repositories"}` line (the exported `lastEntryAt`, and the session's own tags, or null) followed by its entries as
`{"createdAt","schemaId"?,"data"}` lines, then a `{"type":"digest-summary"}` line with the partition's
session and entry counts. Entry `data` is copied unchanged. A session never splits across
partitions (an oversized one is chunked as above), and an entry is cited by the `sessionId` of the session line before it plus its
`createdAt`. Digest files live in the same owned directory, so cleanup removes them. When every entry is
filtered out, no partition files are written. With none of the three options set, output is
unchanged.

## `snapshot_cleanup`

Deletes a generated temporary snapshot file and/or partition directory:

```json
{
  "path": "/tmp/agent-blackboard-snapshot-<uuid>.jsonl",
  "directory": "/tmp/agent-blackboard-partitions-<suffix>",
  "cleanupToken": "<cleanup-token>"
}
```

Requires `cleanupToken` plus `path`, `directory`, or both. Enforces the same ownership checks as
`agent-blackboard snapshot cleanup` and returns `{ "removed": true }`.

## `session_create`

Creates session metadata before any entries are written.

```json
{
  "sessionId": "root-123",
  "parentSessionId": null,
  "agent": "claude-code",
  "version": "1.0.13"
}
```

For a subagent, pass its direct parent's id:

```json
{
  "sessionId": "worker-456",
  "parentSessionId": "root-123",
  "agent": "claude-code",
  "version": "1.0.13"
}
```

The parent must exist under the same client credential; archived parents remain valid. Parent links
are immutable.

## `session_ensure`

Idempotent `session_create`: takes the same arguments, but a session that already exists is verified
instead of rejected.

```json
{
  "sessionId": "root-123",
  "parentSessionId": null,
  "agent": "claude-code",
  "version": "1.0.13"
}
```

Returns `{ "status": "created" | "exists", "session": Session }`. If the session already exists, its
`parentSessionId`/`agent`/`version` must match the call's arguments exactly (`status` is then
`"exists"`); any mismatch throws instead of silently keeping the old values. Use this when a caller
doesn't know whether the session was already created — for example a subagent resuming after a
retry — and would otherwise have to call `session_search` first to avoid a `session_create` conflict.

## `session_search`

Search undistilled sessions by default:

```json
{
  "agent": "claude-code",
  "version": "1.0.13",
  "data": { "repository": "example/tooling" }
}
```

Every filter is optional. Supported filters are `sessionId`, `parentSessionId`, `agent`, `version`,
`archived`, `data`, `dataArrayContains`, and `inactiveForHours`. A `null` parent matches root sessions. The `data` object
is a shallow subset filter: every supplied top-level key must have an exactly equal JSON value in
the session, while additional session data is allowed. `dataArrayContains` matches exact string membership in array-valued session data fields. `inactiveForHours` must be positive and
matches sessions whose `lastEntryAt` is strictly older than the calculated cutoff; a session with no
entries is treated as last active at its `createdAt`.

Omitting `archived`, or setting it to `0`, searches undistilled sessions. Set it to `1` to search archived
sessions. To search both states, call the tool twice. With no filters, the tool lists all active
sessions.

Except when `sessionId` is supplied (see below), the tool returns one page at a time rather than
every match: pass `limit` (max sessions per page, server default 50, hard max 200) and `cursor`
(the opaque `nextCursor` from a previous call) to page through results. Omit `cursor` to fetch the
first page, and keep calling with the returned `nextCursor` until it comes back `null` to see every
match. A page can hold fewer sessions than `limit`, or none, while `nextCursor` is still set: the
server applies filters after reading a page, so an empty page is not the end.

Returns:

```json
{ "sessions": [], "nextCursor": null }
```

When `sessionId` is supplied, the tool bypasses pagination entirely: it does a single direct lookup
of that session (not a list scan) and then applies any other supplied filters to it in-process.
`limit` and `cursor` are ignored in this case, `nextCursor` is always `null`, and `sessions` is
either empty (no such session, or it didn't match the other filters) or a single-element array.

## `session_patch`

```json
{ "sessionId": "worker-456", "data": { "branch": "fix/retry" } }
```

The non-empty `data` object is shallow-merged into the unarchived session.

## `session_archive`

```json
{ "sessionId": "worker-456" }
```

The server stores the archive timestamp as `archivedAt`. Archived sessions and entries remain
readable. Archival is a one-time distillation marker: session metadata patches and further
retrospectives/distillation are rejected, but entries remain appendable and new children may refer
to the archived parent.

## `entry_append`

```json
{
  "sessionId": "worker-456",
  "schemaId": "finding",
  "schemaVersion": 1,
  "sourceEventId": "evt-123",
  "data": { "title": "found the edge case" }
}
```

`schemaId` (and optional `schemaVersion`, which requires `schemaId`) validates the entry against a
registered JSON Schema on the server before writing. Optional `sourceEventId` provides per-session
idempotency: retrying the same `sourceEventId` with identical content returns the stored entry with
`duplicate: true` without writing again, while reusing it with different content fails with HTTP
`409` (`source_event_conflict`) naming the stored entry. Returns the created `SessionEntry` (including
resolved `schemaId` and `schemaVersion` when validated, plus a non-blocking `warning` object if a
shadow-mode validation failed). The server supplies `createdAt`; the caller
supplies everything else. Appending also updates the session's `lastEntryAt`, including for archived
sessions, without changing `archivedAt`.

## `entry_get`

```json
{ "sessionId": "worker-456", "format": "jsonl" }
```

`format` is optional and may be `json` or `jsonl`. Returns `{ "entries": SessionEntry[] }`. Entries
are append-only: once written, an entry's `data` cannot be changed in place.

## `schema_list`

Lists all registered JSON Schema summaries and the current registry revision (`{ "revision", "schemas" }`).

## `schema_get`

```json
{ "id": "finding", "version": 1 }
```

Fetches a registered JSON Schema by `id`. Omit `version` to fetch the latest version, or supply a
positive integer `version` for an immutable historical version.

## `schema_pull`

```json
{ "dir": "/optional/override/path" }
```

Pulls the full schema registry into the local cache directory (`<worktree>/.local/agent-blackboard/schemas`
by default, or `AGENT_BLACKBOARD_SCHEMAS_DIR` / `dir`) using `If-None-Match` so an up-to-date local
copy avoids rewriting disk.

## `schema_validate`

```json
{ "schema": "finding", "data": { "title": "flaky retry" } }
```

Validates `data` offline against a locally pulled schema (`<id>` or `<id>@<version>`). Admin
operations (`put`, `promote`, `report`, `remove`) are intentionally CLI/admin-only and are never
exposed over MCP.

## `outbox_status`

```json
{ "dir": "/optional/override/path" }
```

Reports pending and rejected entry counts per session in the local worktree outbox
(`<worktree>/.local/agent-blackboard/outbox` by default, or `AGENT_BLACKBOARD_OUTBOX_DIR` / `dir`),
plus `rejectedRecords` with their saved server errors. When `entry_append` cannot reach the server
(network failure, `5xx`, `429`, `408`, or `401`), it queues the entry here and returns
`{ "queued": true, "outboxId": "...", ... }`.

## `outbox_flush`

```json
{ "sessionId": "worker-456", "dir": "/optional/override/path" }
```

Delivers queued entries to the server (all sessions when `sessionId` is omitted). Permanent `4xx`
rejections (such as schema validation failures) are moved to `rejected/` with their server error so
remaining entries still flush cleanly.

## `outbox_prune_rejected`

```json
{ "id": "optional-outbox-id", "sessionId": "worker-456", "dir": "/optional/override/path" }
```

Deletes permanently rejected records from the local outbox (all, or filtered by `id` and/or
`sessionId`).
