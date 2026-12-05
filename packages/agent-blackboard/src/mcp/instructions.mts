/** Server-level usage contract sent to MCP clients in the initialize response. */
export const SERVER_INSTRUCTIONS = [
  'agent-blackboard is an append-only, session-scoped entry stream. These tools carry the contract; what is worth recording is up to the project.',
  'Sessions: ids are explicit. Create the session (session_create or session_ensure) before appending. An omitted sessionId resolves from the harness environment; never rely on that for subagents. A subagent creates its own session with parentSessionId set to its direct parent; a root uses null. Pass the actual agent name and version. One writer per session.',
  'Data: entry and session data are JSON objects. Pass schemaId (and optional schemaVersion) to entry_append to validate against a registered JSON Schema; unschematized entries are allowed unless the deployment requires a schema.',
  'Repositories: tag repository work with data.repositories, a sorted, deduplicated array of lowercase owner/name strings. The session data.repositories is the cumulative union; an entry lists only its own. Before appending an entry with a repository the session does not list yet, read the session (session_search with sessionId), merge, session_patch the full array (a patch replaces it whole), wait for success, and do not append if the patch fails. An entry whose repositories the session already lists needs no patch, so an archived session (which cannot be patched) still takes those. Untagged data is unclassified; do not infer repositories from text.',
  'Entries: append-only; append a new entry to correct one. sourceEventId makes a retry of the same entry a no-op; a different entry with a reused id is rejected.',
  'Archival: session_archive is one-time; metadata becomes immutable but entries stay appendable.',
  'Search: session_search filters only on session fields, lists oldest first, and pages by cursor; an empty page can still have a nextCursor.',
  'Snapshots: snapshot_export returns a cleanupToken when path is omitted. snapshot_partition never splits a session across partitions: it lists oversized sessions and writes each alone as chunk files (read one with entry_get when chunked is false). snapshot_cleanup needs the token and a path and/or directory.',
  'Outbox: entry writes made while the server is unreachable queue locally; use outbox_status, outbox_flush, and outbox_prune_rejected.',
].join('\n\n')
