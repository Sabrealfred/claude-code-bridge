#!/bin/bash
cat | node /root/claude-toolkit/weaviate-rag/scripts/index-session.js --stdin >> /tmp/claude-hooks.log 2>&1 &
