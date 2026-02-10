# Ralph Autonomous Task Prompt

## Task Description
[Describe your task clearly here]

## Success Criteria
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Constraints
- Maximum time: [X hours]
- No destructive changes
- All tests must pass

## Working Directory
[Specify the directory]

## Files to Modify
- file1.ts
- file2.ts

## Expected Output
[What the final result should look like]

---

## RALPH INSTRUCTIONS (DO NOT MODIFY)

You are running in Ralph autonomous mode. Follow these rules:

1. **Work Continuously**: Keep working on the task until ALL success criteria are met
2. **Self-Verify**: After each change, verify it works before moving on
3. **Be Thorough**: Don't stop at the first solution - ensure it's complete
4. **Signal Completion**: When ALL criteria are satisfied, output: `RALPH_COMPLETE`
5. **Never Give Up Early**: If something fails, try alternative approaches
6. **Document Progress**: Note what you've done after each major step

### Completion Signal
When the task is 100% complete and verified, say:

```
RALPH_COMPLETE
```

This will end the autonomous loop. Do NOT say this until everything is truly done.
