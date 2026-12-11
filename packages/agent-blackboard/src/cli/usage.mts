export const USAGE = `agent-blackboard — an entry stream for autonomous agents

Usage:
  agent-blackboard sessions create [<id>] [--agent <name>] --version <version> [--parent-session-id <id>]
  agent-blackboard sessions ensure [<id>] [--agent <name>] --version <version> [--parent-session-id <id>]
  agent-blackboard sessions list [--archived true|false] [--inactive-for-hours <hours>]
  agent-blackboard sessions get <id>
  agent-blackboard sessions patch <id> --data <json>
  agent-blackboard sessions archive <id>
  agent-blackboard append [--session-id <id>] [--schema <id>[@<version>]] [--source-event-id <id>] <json>
  agent-blackboard append [--session-id <id>] [--schema <id>[@<version>]] [--source-event-id <id>] --file <json|markdown|text>
  agent-blackboard get [--session-id <id>] [--format json|jsonl|markdown]
  agent-blackboard snapshot export [--path <absolute-path>] [--agent <name>] [--version <version>]
    [--parent-session-id <id>|--root-only] [--data <json>] [--inactive-for-hours <hours>]
    [--repository <owner/name>]
  agent-blackboard snapshot partition --path <generated-snapshot> --cleanup-token <token> [--max-sessions <count>]
    [--max-bytes <bytes>] [--since <iso>] [--repository <owner/name>] [--digest] [--checksum <sha256>] [--sessions <count> --entries <count> --records <count> --bytes <count>]
  agent-blackboard snapshot cleanup [--path <generated-snapshot>] [--directory <generated-partition-directory>] --cleanup-token <token>
  agent-blackboard schemas pull [--dir <path>]
  agent-blackboard schemas put <id> <file> [--breaking] [--shadow]
  agent-blackboard schemas promote <id>@<version>
  agent-blackboard schemas report <id>[@<version>] [--limit <n>]
  agent-blackboard schemas remove <id>
  agent-blackboard schemas list
  agent-blackboard schemas get <id>[@<version>]
  agent-blackboard schemas validate <id>[@<version>] <file> [--dir <path>]
  agent-blackboard outbox status [--dir <path>]
  agent-blackboard outbox flush [--session-id <id>] [--dir <path>]
  agent-blackboard outbox prune [--id <id>] [--session-id <id>] [--dir <path>]
  agent-blackboard credentials <subcommand>
  agent-blackboard mcp
  agent-blackboard --version

Omitted session ids and agents resolve from the harness environment (CLAUDE_CODE_SESSION_ID,
CODEX_THREAD_ID, CURSOR_SESSION_ID, GROK_SESSION_ID) or <worktree>/.local/<harness>-session-id.
Sessions are explicit: create one before appending, with the actual --agent and --version. A subagent
gets its own session with --parent-session-id set to its direct parent; a root omits it. Never rely on
an omitted id for subagents. One writer per session. Entries are append-only (append a new one to
correct); --source-event-id makes a retry of the same entry a no-op and rejects a different entry that
reuses it. Entry data is JSON; --schema validates it. Tag repository work with data.repositories (sorted,
deduplicated, lowercase owner/name; the session's is the cumulative union, an entry's lists only its
own). When an entry adds a repository the session lacks, read the session (sessions get), merge,
sessions patch the whole array, and append only after the patch succeeds; an entry whose repositories
the session already lists needs no patch. Archival is one-time; entries stay appendable, but an
archived session cannot be patched. snapshot partition never splits a session across partitions: it
lists oversized ones and writes each alone as chunk files; snapshot cleanup needs the token export printed.
Interactive root Codex: --root-codex creates or reuses the worktree id; --new-root-codex-session rotates it.

Env:
  AGENT_BLACKBOARD_URL            Server base URL
  AGENT_BLACKBOARD_TOKEN          Client credential
  AGENT_BLACKBOARD_ADMIN_TOKEN    Admin credential
  AGENT_BLACKBOARD_SCHEMAS_DIR    Optional local schema cache directory
  AGENT_BLACKBOARD_OUTBOX_DIR     Optional local entry outbox directory
`
