import type { Tool } from '@modelcontextprotocol/sdk/types.js'
import {
  ADDITIVE,
  AGENT,
  IDEMPOTENT_ADDITIVE,
  MUTATING,
  READ_ONLY,
  RESOLVABLE_SESSION_ID,
  SESSION_ID,
} from './schema-fields.mjs'

import { OUTBOX_TOOLS } from './schemas-outbox-tools.mjs'
import { SCHEMA_REGISTRY_TOOLS } from './schemas-registry-tools.mjs'
import { SNAPSHOT_TOOLS } from './schemas-snapshot-tools.mjs'

export const ENTRY_TOOLS: Tool[] = [
  ...SNAPSHOT_TOOLS,
  {
    name: 'session_create',
    description:
      'Creates a root or subagent session before entries are appended; the service never infers or ' +
      'generates ids. A subagent gets its own session with parentSessionId set to its direct parent; ' +
      'a root uses null. Name the actual agent and version. The parent must already exist (an ' +
      'archived parent is fine). Pass sessionId explicitly for subagents.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: RESOLVABLE_SESSION_ID,
        parentSessionId: {
          type: ['string', 'null'],
          description: 'Null for a root session; the direct parent session id for a subagent.',
        },
        agent: AGENT,
        version: { type: 'string', description: 'Agent version, for example 1.0.13.' },
      },
      required: ['parentSessionId', 'version'],
    },
    annotations: ADDITIVE,
  },
  {
    name: 'session_ensure',
    description:
      'Idempotently creates a session: if it already exists, verifies parentSessionId/agent/version ' +
      'match instead of erroring, returning status "created" or "exists" either way. Same rules ' +
      'as session_create.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: RESOLVABLE_SESSION_ID,
        parentSessionId: {
          type: ['string', 'null'],
          description: 'Null for a root session; the direct parent session id for a subagent.',
        },
        agent: AGENT,
        version: { type: 'string', description: 'Agent version, for example 1.0.13.' },
      },
      required: ['parentSessionId', 'version'],
    },
    annotations: IDEMPOTENT_ADDITIVE,
  },
  {
    name: 'session_search',
    description:
      'Searches undistilled or archived sessions using exact metadata, data, and inactivity filters. ' +
      'Filters apply only to session fields (never entry contents) and results list oldest first. Returns ' +
      'one page at a time via limit/cursor; page until nextCursor is null for the complete ' +
      'result set. A page may be empty while nextCursor is set, so an empty page is not the end.',
    inputSchema: {
      type: 'object',
      properties: {
        archived: {
          type: 'integer',
          enum: [0, 1],
          description: '0 or omitted searches undistilled sessions; 1 searches archived sessions.',
        },
        sessionId: { type: 'string', description: 'Exact session id to match.' },
        parentSessionId: {
          type: ['string', 'null'],
          description: 'Exact parent id to match; null matches root sessions.',
        },
        agent: { type: 'string', description: 'Exact agent name to match.' },
        version: { type: 'string', description: 'Exact agent version to match.' },
        data: {
          type: 'object',
          description: 'Top-level data fields whose JSON values must match exactly.',
        },
        dataArrayContains: { type: 'object', description: 'Exact string membership in arrays.' },
        inactiveForHours: {
          type: 'number',
          exclusiveMinimum: 0,
          description:
            'Matches sessions whose last entry (or createdAt, without entries) is strictly older than this many hours.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 200,
          description:
            'Max sessions per page (server default 50, hard max 200 — see MAX_SESSIONS_LIMIT in packages/server/src/store/store.mts).',
        },
        cursor: {
          type: 'string',
          description:
            "Opaque cursor from a previous call's nextCursor. Omit to fetch the first page.",
        },
      },
    },
    annotations: READ_ONLY,
  },
  {
    name: 'session_patch',
    description:
      'Shallow-merges data into one unarchived session; archived metadata cannot be patched. A ' +
      'top-level key is replaced whole, so to add to data.repositories read the current array, merge, ' +
      'and send the full sorted, deduplicated, lowercase owner/name array. Wait for the patch to ' +
      'succeed before appending an entry tagged with a new repository; if it fails, do not append. ' +
      'One writer per session: concurrent patches can drop a repository.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: SESSION_ID,
        data: { type: 'object', description: 'Non-empty session data to shallow-merge.' },
      },
      required: ['sessionId', 'data'],
    },
    annotations: MUTATING,
  },
  {
    name: 'session_archive',
    description:
      'Marks a session as distilled, once. Metadata becomes immutable, but entries remain appendable ' +
      'and children may still name it as parent.',
    inputSchema: {
      type: 'object',
      properties: { sessionId: SESSION_ID },
      required: ['sessionId'],
    },
    annotations: MUTATING,
  },
  {
    name: 'entry_append',
    description:
      'Appends an entry to an existing session (create it first), including an archived one. Entries ' +
      'are append-only: to correct one, append a new entry. data is a JSON object; name a registered ' +
      'schemaId (and schemaVersion) for server-side validation. For repository work, tag ' +
      'data.repositories with a sorted, deduplicated array of lowercase owner/name strings listing only ' +
      "the entry's own repositories; the session's data.repositories is their cumulative union " +
      '(when the entry adds a repository the session lacks, session_patch the union first; an ' +
      'archived session cannot be patched, so append to it only repositories it already lists). ' +
      'Use sourceEventId for idempotent retries. One writer per session.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: RESOLVABLE_SESSION_ID,
        data: { type: 'object', description: 'Entry JSON payload.' },
        schemaId: { type: 'string', description: 'Optional registered JSON Schema id.' },
        schemaVersion: {
          type: 'integer',
          minimum: 1,
          description: 'Optional pinned schema version number (requires schemaId).',
        },
        sourceEventId: {
          type: 'string',
          description:
            'Optional per-session event id for idempotent writes: retrying the same entry is a no-op that returns the stored entry with duplicate: true; a different entry reusing the id fails with 409.',
        },
      },
      required: ['data'],
    },
    annotations: ADDITIVE,
  },
  {
    name: 'entry_get',
    description: 'Reads entries from one existing session.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: RESOLVABLE_SESSION_ID,
        format: { type: 'string', enum: ['json', 'jsonl'] },
      },
    },
    annotations: READ_ONLY,
  },
  ...OUTBOX_TOOLS,
  ...SCHEMA_REGISTRY_TOOLS,
]
