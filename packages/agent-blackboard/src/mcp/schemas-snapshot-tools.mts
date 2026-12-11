import type { Tool } from '@modelcontextprotocol/sdk/types.js'
import { ADDITIVE, MUTATING } from './schema-fields.mjs'

export const SNAPSHOT_TOOLS: Tool[] = [
  {
    name: 'snapshot_export',
    description:
      'Streams an immutable non-archived snapshot into a local private JSONL file and returns its path, counts, checksum, manifest, and (when path is omitted) cleanupToken.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Optional new absolute destination path.' },
        agent: { type: 'string', description: 'Exact agent name to include.' },
        version: { type: 'string', description: 'Exact agent version to include.' },
        parentSessionId: {
          type: ['string', 'null'],
          pattern: '^[A-Za-z0-9._:-]+$',
          description: 'Exact parent id; null selects root sessions.',
        },
        data: { type: 'object', description: 'Top-level session data fields to match exactly.' },
        dataArrayContains: { type: 'object', description: 'Exact string membership in arrays.' },
        inactiveForHours: {
          type: 'number',
          exclusiveMinimum: 0,
          description: 'Only sessions inactive for this many hours (createdAt if no entries).',
        },
        repository: {
          type: 'string',
          pattern: '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$',
          description:
            'owner/name: only sessions tagged for it on the session or any entry (data.repositories or data.repository, case-insensitive), each with all its entries. Pass the same repository to snapshot_partition.',
        },
      },
    },
    annotations: ADDITIVE,
  },
  {
    name: 'snapshot_partition',
    description:
      'Splits a generated temporary snapshot JSONL file into bounded session-preserving read-only partitions using the cleanupToken from snapshot_export. A session larger than maxBytes never splits across partitions: it is left out and listed in oversized (sessionId, entries, bytes, chunked, chunks), and written alone as chunk files (each with the session line, a contiguous run of its entries and a chunk index/total trailer, none above maxBytes). When one entry cannot fit a chunk, chunked is false with no chunks; read that session alone with entry_get.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Generated temporary snapshot path returned by snapshot_export.',
        },
        cleanupToken: {
          type: 'string',
          description: 'Ownership capability returned by snapshot_export.',
        },
        maxSessions: {
          type: 'integer',
          minimum: 1,
          description: 'Maximum whole sessions per partition (default 25).',
        },
        maxBytes: {
          type: 'integer',
          minimum: 1,
          description: 'Maximum bytes per partition (default 1048576).',
        },
        since: {
          type: 'string',
          description:
            'ISO-8601 cursor: keep only sessions whose lastEntryAt (or createdAt) is strictly after it.',
        },
        repository: {
          type: 'string',
          pattern: '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$',
          description:
            'owner/name: keep only entries tagged for it (entry or session data.repositories / data.repository, case-insensitive); untagged entries are dropped.',
        },
        digest: {
          type: 'boolean',
          description:
            'Write compact digest-N.jsonl files (session lines each followed by their entries) instead of raw records.',
        },
        checksum: {
          type: 'string',
          pattern: '^[a-f0-9]{64}$',
          description: 'Optional SHA-256 hex digest to verify against the snapshot file.',
        },
        counts: {
          type: 'object',
          description: 'Optional exact snapshot counts to verify before partitioning.',
          properties: {
            sessions: { type: 'integer', minimum: 0 },
            entries: { type: 'integer', minimum: 0 },
            records: { type: 'integer', minimum: 0 },
            bytes: { type: 'integer', minimum: 0 },
          },
          required: ['sessions', 'entries', 'records', 'bytes'],
        },
      },
      required: ['path', 'cleanupToken'],
    },
    annotations: ADDITIVE,
  },
  {
    name: 'snapshot_cleanup',
    description:
      'Removes a generated temporary snapshot file and/or partition directory using the cleanupToken from snapshot_export or snapshot_partition. Pass path, directory, or both: the token alone removes nothing and is rejected.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Generated temporary snapshot path to remove.',
        },
        directory: {
          type: 'string',
          description: 'Generated temporary partition directory to remove.',
        },
        cleanupToken: {
          type: 'string',
          description: 'Ownership capability returned by snapshot_export or snapshot_partition.',
        },
      },
      required: ['cleanupToken'],
    },
    annotations: MUTATING,
  },
]
