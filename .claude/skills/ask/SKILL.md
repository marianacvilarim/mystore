---
name: ask
description: Ask a named design reviewer for an opinion, e.g. "/ask emil". Use when the user types /ask.
argument-hint: emil [page, file or question]
---

# /ask

The user asked for: $ARGUMENTS

The first word is the reviewer. Anything after it is what to review; with nothing after it, review the work
currently in progress in this session.

## emil

1. Load the `audit-suite:emil-design-engineering` skill with the Skill tool. If it is not available, say so
   and stop.
2. Read the real code before judging it. Cite only what you checked.
3. Answer in the user's language: a one-line verdict, then a table with Before, After and Why, then what you
   would keep.
4. Change nothing until the user says to apply the suggestions.

## Any other reviewer

Say that only `emil` is set up, and ask what the new reviewer should look at.
