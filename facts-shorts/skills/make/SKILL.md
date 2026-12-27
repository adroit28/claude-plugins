---
name: make
description: End-to-end facts-channel Short with approval stops - topic ideas, fact research on a cheap subagent, Hinglish script, voice take (no audition), storyboard and video, metadata - offering a fresh session at each handoff and reporting the Claude cost after every step. Use when the user says "make a facts short", "do the whole thing", "next facts short from scratch", pastes any facts-shorts handoff prompt (NEXT.md), or invokes /facts-shorts:make.
---

# Make a facts Short, start to finish

Runs the skills in order and stops at each checkpoint. Read each skill's SKILL.md when you reach it
and follow it exactly; this file only sets the order and the stops.

| Step | Skill | Stop and wait for |
|---|---|---|
| 1 | `ideas` | the user picks a card (skip if they named a topic) |
| 2 | `research` | the user has seen the verdict table and the spine |
| 3 | `script` | the user approves the beats → `story.v1.json` |
| 4 | `narrate` | the user approves the take and the pronunciation (voice is always en-in-commercial-1) → handoff (fresh session) |
| 5 | `video` | the user approves the storyboard and 3 key frames together (and any image downloads) |
| 6 | `metadata` | none, and automatic: title, description, tags, pinned comment, checklist and a vertical thumbnail are produced without being asked, then hand over the mp4 with them |
| — | `revise` | on numbered feedback at any point after step 5; refreshes metadata + thumbnail as new versions |

Skill files: `${CLAUDE_PLUGIN_ROOT}/skills/{ideas,research,script,narrate,video,metadata,revise}/SKILL.md`.

`<story>` is the FULL path to `story.v<N>.json` (a file, never the folder). Pass that file to every script.

After every step: `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/cost.py --step "<step>" --slug <slug>` from the
project root, and its lines in that step's report.

## Starting from a handoff prompt

A pasted `NEXT.md` prompt names the next skill and the slug/story: read the story folder
(`verify.md`, latest `story.v*.json`, `notes.md`), don't redo earlier steps, and start at that skill
with the notes from the prompt.

## Two sessions per Short (0.15.0)

1. **Story session:** research, script, voice. Ends with `NEXT.md` for the video.
2. **Video session:** storyboard + key frames, build, render, metadata.

The upload (`/yt-insights:upload`) runs in its own small session, so it does not carry the build along. More splits than this waste money: every new session starts with about 40k tokens. `NEXT.md` holds only what the next step needs: slug, paths, decisions, open questions.

## Fresh sessions

At the narrate → video handoff, say "a new session in `<project root>` with this prompt is cheaper" and show the prompt.
Stay in the story session between research, script and voice, unless the research was unusually long.
Pipe long tool output through `head -30`; don't Read whole files you only need a part of.

## Hard rules

All hard rules of the skills apply, in particular: verified facts only, Roman-script Hinglish,
no sources in the story file, downloads only after an explicit yes, free TTS (one take per request),
versions only go up, ONE title and ONE short description with no "Sources:" lines, a thumbnail beside every mp4, and the like & subscribe card (3 s) only if the user says yes when the video step asks (asked every time; off = clean loop).

- The video step has a 30 minute budget, final render at most 10 (video SKILL.md, "Time budget"); a slower look needs the user's yes to a stated time.
- If a command fails twice with the same error, stop: re-read the script's usage (`--help`), change the arguments, never repeat the identical call.
