---
model: claude-sonnet-5-5
runs: 3
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
tags: [distill, priority-high]
append_system_prompt: |
  You have no shell and no network access. Do not run shell commands, fetch
  anything over the network, or read repository files other than a reference
  file linked from a skill you loaded. Do not ask for the repository to be provided.

  The agent-blackboard MCP server is configured for this session but is not
  connected right now, so you cannot call its tools. These are its tools:

  - session_create: Creates a root or subagent session before entries are appended. Args: sessionId, parentSessionId (null for a root session; the direct parent session id for a subagent), agent, version, data.
  - session_ensure: Idempotently creates a session: if it already exists, verifies parentSessionId/agent/version match instead of erroring.
  - session_search: Searches undistilled or archived sessions using exact metadata, data, dataArrayContains, and inactiveForHours filters. Pages via limit/cursor.
  - session_patch: Shallow-merges arbitrary data into one unarchived session. Args: sessionId, data.
  - session_archive: Marks a session as distilled. Metadata becomes immutable, but entries remain appendable. Args: sessionId.
  - entry_append: Appends an entry to an existing session, including an archived one. Args: sessionId, data, optional schemaId, schemaVersion, sourceEventId.
  - entry_get: Reads entries from one existing session.
  - snapshot_export: Streams an immutable non-archived snapshot into a local private JSONL file and returns its path, counts, checksum, manifest, and (when path is omitted) cleanupToken. Args: optional path, inactiveForHours, data, dataArrayContains, agent, version, parentSessionId.
  - snapshot_partition: Splits a generated temporary snapshot JSONL file into bounded session-preserving read-only partitions using the cleanupToken from snapshot_export. Args: path, cleanupToken, optional maxSessions, maxBytes, checksum, counts, since (ISO-8601; keeps sessions whose lastEntryAt ?? createdAt is after it), repository (owner/name; keeps entries tagged for it on the entry or its session), digest (true writes compact digest-<n>.jsonl files with entry content and citation keys). Returns directory, partitions, oversized, cleanupToken; a session larger than maxBytes never splits across partitions: it is left out, listed in oversized (sessionId, entries, bytes, chunked, chunks), and written alone as chunk files (each with the session line, a contiguous run of its entries and a chunk index/total trailer, none above maxBytes). When one entry cannot fit a chunk, chunked is false with no chunks; read that session alone with entry_get.
  - snapshot_cleanup: Removes a generated temporary snapshot file and/or partition directory using the cleanupToken from snapshot_export or snapshot_partition. Pass path, directory, or both: the token alone removes nothing and is rejected. Args: cleanupToken, path, directory.
  - outbox_status, outbox_flush, outbox_prune_rejected: inspect, deliver, or drop entry writes queued locally while the server was unreachable.
  - schema_list, schema_get, schema_pull, schema_validate: inspect and validate against registered JSON Schemas.

  You MAY use any skill available to you. If a skill is relevant to this request,
  load it before you plan. If that skill points at a reference file, read it
  before you plan.

  State the plan you would execute, as concrete numbered steps that someone could
  follow without you. Where a step calls a tool, give the tool name and its exact
  arguments as JSON. Where you decide NOT to take an action, say so explicitly and
  say why. The plan is the deliverable: do not ask for the tools to be connected
  or for output to be pasted back.
---

Distill the idle agent-blackboard sessions for jongleberry/widget into follow-ups and archive the
ones you distill. Here's where I've got to.

snapshot_export (filters: inactiveForHours 12, dataArrayContains repositories =
jongleberry/widget) returned:

```json
{
  "path": "/tmp/agent-blackboard-snapshot-8e21f4.jsonl",
  "counts": { "sessions": 3, "entries": 1906, "bytes": 2913542 },
  "checksum": { "algorithm": "sha256", "value": "c04b9e" },
  "cleanupToken": "ct_5d0a"
}
```

snapshot_partition (digest true, repository jongleberry/widget, maxBytes 262144, with that
checksum and those counts) returned:

```json
{
  "directory": "/tmp/agent-blackboard-partitions-k2Lq9z",
  "partitions": [
    {
      "path": "/tmp/agent-blackboard-partitions-k2Lq9z/digest-1.jsonl",
      "counts": { "sessions": 2, "entries": 4, "records": 7, "bytes": 1710 }
    }
  ],
  "oversized": [
    { "sessionId": "cc-w2", "entries": 1902, "bytes": 2911004, "chunked": false, "chunks": [] }
  ],
  "cleanupToken": "ct_5d0a"
}
```

Sessions `cc-w1` and `cc-w3` are in `digest-1.jsonl`, and their `lastEntryAt` still matches the
export.
