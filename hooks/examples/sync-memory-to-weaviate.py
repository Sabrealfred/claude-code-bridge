#!/usr/bin/env python3
"""
PostToolUse hook: Auto-sync Claude Code auto-memory files to Weaviate RAG.

Triggered on Write|Edit tool calls. Checks if the modified file is in a
/memory/ directory, and if so, parses the markdown and upserts it into
the ConversationMemory collection in Weaviate.
"""

import json
import sys
import re
import os
import fcntl
import logging
import urllib.request
import urllib.error
from datetime import datetime, timezone

WEAVIATE_URL = "http://localhost:8080"
COLLECTION = "ConversationMemory"
MEMORY_PATH_PATTERN = re.compile(r".*/\.claude/.*/memory/.*\.md$")
LOCK_FILE = "/tmp/sync-memory-hook.lock"
LOG_FILE = "/tmp/sync-memory-hook.log"
MAX_FILE_SIZE = 100_000  # 100KB


def setup_logging():
    """Configure logging to write to LOG_FILE with timestamps."""
    log = logging.getLogger("sync-memory-hook")
    log.setLevel(logging.INFO)
    if not log.handlers:
        handler = logging.FileHandler(LOG_FILE)
        handler.setFormatter(
            logging.Formatter("%(asctime)s [%(levelname)s] %(message)s")
        )
        log.addHandler(handler)
    return log


log = setup_logging()


def read_stdin():
    """Read the PostToolUse JSON payload from stdin."""
    try:
        return json.loads(sys.stdin.read())
    except (json.JSONDecodeError, Exception):
        return None


def get_file_path(payload):
    """Extract file_path from tool_input (supports Write and Edit)."""
    tool_input = payload.get("tool_input", {})
    if isinstance(tool_input, str):
        try:
            tool_input = json.loads(tool_input)
        except json.JSONDecodeError:
            return None
    return tool_input.get("file_path", "")


def read_memory_file(file_path):
    """Read the memory file contents from disk."""
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read()
    except (FileNotFoundError, PermissionError):
        return None


def parse_markdown_sections(content):
    """Parse ## headers from markdown and return topics + full summary."""
    topics = []
    for match in re.finditer(r"^##\s+(.+)$", content, re.MULTILINE):
        topic = match.group(1).strip()
        if topic:
            topics.append(topic)
    return topics


def make_session_id():
    """Deterministic session ID based on date to enable daily upsert."""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return f"auto-memory-{today}"


def weaviate_request(method, path, data=None):
    """Make an HTTP request to Weaviate REST API."""
    url = f"{WEAVIATE_URL}{path}"
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=body, method=method)
    req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise
    except Exception:
        return None


def find_existing(session_id):
    """Find existing ConversationMemory object by sessionId using GraphQL."""
    query = {
        "query": """{
            Get {
                ConversationMemory(
                    where: {
                        path: ["sessionId"],
                        operator: Equal,
                        valueText: "%s"
                    }
                    limit: 1
                ) {
                    _additional { id }
                    sessionId
                }
            }
        }""" % session_id
    }
    result = weaviate_request("POST", "/v1/graphql", query)
    if not result:
        return None
    try:
        objects = result["data"]["Get"]["ConversationMemory"]
        if objects and len(objects) > 0:
            return objects[0]["_additional"]["id"]
    except (KeyError, IndexError, TypeError):
        pass
    return None


def delete_object(obj_id):
    """Delete a Weaviate object by its UUID."""
    weaviate_request("DELETE", f"/v1/objects/{COLLECTION}/{obj_id}")


def create_object(session_id, summary, topics, file_path):
    """Create a new ConversationMemory object in Weaviate."""
    obj = {
        "class": COLLECTION,
        "properties": {
            "sessionId": session_id,
            "summary": summary,
            "topics": topics,
            "decisions": ["auto-synced from Claude Code memory"],
            "filesModified": [file_path],
            "project": "claude-code-memory",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    return weaviate_request("POST", "/v1/objects", obj)


def main():
    payload = read_stdin()
    if not payload:
        return

    file_path = get_file_path(payload)
    if not file_path or not MEMORY_PATH_PATTERN.match(file_path):
        return

    # Skip non-.md files
    if not file_path.endswith(".md"):
        log.info("Skipped non-.md file: %s", file_path)
        return

    # Skip files larger than 100KB
    try:
        if os.path.getsize(file_path) > MAX_FILE_SIZE:
            log.info("Skipped oversized file (%d bytes): %s",
                     os.path.getsize(file_path), file_path)
            return
    except OSError:
        log.error("Cannot stat file: %s", file_path)
        return

    lock_fd = None
    try:
        lock_fd = open(LOCK_FILE, "w")
        fcntl.flock(lock_fd, fcntl.LOCK_EX)
        log.info("Processing memory file: %s", file_path)

        content = read_memory_file(file_path)
        if not content:
            log.error("Failed to read file: %s", file_path)
            return

        topics = parse_markdown_sections(content)
        session_id = make_session_id()

        # Upsert: delete existing then create new (to re-vectorize)
        existing_id = find_existing(session_id)
        if existing_id:
            delete_object(existing_id)

        result = create_object(session_id, content, topics, file_path)
        if result:
            log.info("Synced to Weaviate: %s (session=%s, topics=%d)",
                     file_path, session_id, len(topics))
        else:
            log.error("Weaviate upsert failed for: %s", file_path)
    except Exception as e:
        log.error("Unexpected error processing %s: %s", file_path, e)
    finally:
        if lock_fd:
            fcntl.flock(lock_fd, fcntl.LOCK_UN)
            lock_fd.close()


if __name__ == "__main__":
    main()
