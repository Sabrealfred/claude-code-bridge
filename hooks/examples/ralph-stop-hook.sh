#!/bin/bash
# Ralph Stop Hook - Autonomous Development Loop for Claude Code
# Based on Geoffrey Huntley's technique
#
# This hook intercepts when Claude tries to stop and checks if the task
# is truly complete by looking for a completion signal.

set -euo pipefail

# Configuration
RALPH_STATE_FILE="${RALPH_STATE_FILE:-/tmp/ralph_state.json}"
RALPH_LOG_FILE="${RALPH_LOG_FILE:-/tmp/ralph.log}"
COMPLETION_PROMISE="${RALPH_COMPLETION_PROMISE:-RALPH_COMPLETE}"
MAX_ITERATIONS="${RALPH_MAX_ITERATIONS:-50}"

# Function to log messages
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$RALPH_LOG_FILE"
}

# Function to get current iteration count
get_iteration() {
    if [[ -f "$RALPH_STATE_FILE" ]]; then
        jq -r '.iteration // 0' "$RALPH_STATE_FILE" 2>/dev/null || echo 0
    else
        echo 0
    fi
}

# Function to increment iteration
increment_iteration() {
    local current=$(get_iteration)
    local new=$((current + 1))
    echo "{\"iteration\": $new, \"started\": \"$(date -Iseconds)\"}" > "$RALPH_STATE_FILE"
    echo $new
}

# Function to check if Ralph mode is active
is_ralph_active() {
    [[ -f "$RALPH_STATE_FILE" ]] && [[ "$(jq -r '.active // false' "$RALPH_STATE_FILE" 2>/dev/null)" == "true" ]]
}

# Read the stop reason from stdin (Claude Code passes JSON via stdin)
INPUT=$(cat)

# Extract the stop reason and transcript
STOP_REASON=$(echo "$INPUT" | jq -r '.stop_hook_reason // .stopReason // "unknown"' 2>/dev/null || echo "unknown")
TRANSCRIPT=$(echo "$INPUT" | jq -r '.transcript // .last_message // ""' 2>/dev/null || echo "")

log "Stop hook triggered. Reason: $STOP_REASON"

# Check if Ralph mode is active
if ! is_ralph_active; then
    log "Ralph mode not active. Allowing stop."
    echo '{"decision": "approve"}'
    exit 0
fi

# Get current iteration
ITERATION=$(get_iteration)
log "Current iteration: $ITERATION"

# Check for max iterations safety limit
if [[ $ITERATION -ge $MAX_ITERATIONS ]]; then
    log "Max iterations ($MAX_ITERATIONS) reached. Stopping Ralph loop."
    echo "{\"decision\": \"approve\", \"reason\": \"Ralph: Max iterations reached ($ITERATION/$MAX_ITERATIONS)\"}"
    exit 0
fi

# Check for completion promise in the transcript/output
if echo "$TRANSCRIPT" | grep -qi "$COMPLETION_PROMISE"; then
    log "Completion promise found: $COMPLETION_PROMISE"
    echo "{\"decision\": \"approve\", \"reason\": \"Ralph: Task completed successfully after $ITERATION iterations\"}"
    # Clean up state file
    rm -f "$RALPH_STATE_FILE"
    exit 0
fi

# Check for explicit EXIT_SIGNAL in structured output
if echo "$TRANSCRIPT" | grep -qi "EXIT_SIGNAL.*true\|EXIT_SIGNAL.*:.*true"; then
    log "EXIT_SIGNAL detected"
    echo "{\"decision\": \"approve\", \"reason\": \"Ralph: Explicit exit signal received\"}"
    rm -f "$RALPH_STATE_FILE"
    exit 0
fi

# No completion signal found - continue the loop
NEW_ITERATION=$(increment_iteration)
log "No completion signal. Continuing loop. New iteration: $NEW_ITERATION"

# Return JSON that tells Claude to continue working
echo "{\"decision\": \"block\", \"continue\": true, \"reason\": \"Ralph Loop iteration $NEW_ITERATION/$MAX_ITERATIONS: No completion signal detected. Continue working on the task. Say '$COMPLETION_PROMISE' when truly done.\"}"

exit 0
