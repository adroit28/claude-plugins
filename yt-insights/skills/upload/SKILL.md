---
name: upload
description: Upload a finished Short to the user's YouTube channel and schedule it (or publish now, or keep it private) through YouTube Studio in the user's own Chrome. Uses the metadata the video plugins already wrote (facts-shorts metadata.md, or a /yt-insights:metadata draft for football). Parses and validates everything, shows one confirmation card, and waits for a yes before touching YouTube. Use when the user says "upload this short", "schedule it for 4:30 PM", "put this short on the channel tomorrow 6 pm", "upload <folder> private", or invokes /yt-insights:upload.
---

# Upload + schedule a finished Short

Input: a Short folder or an mp4 path, and a publish time ("4:30 PM", "tomorrow 6 pm", "Sat 6 pm", "13 Dec 18:00",
"now", "private"). If the time is missing, ask for it. You may offer the slot named in the metadata
(`slot_hint_in_metadata`) as a suggestion.

Uploading is outward-facing. The user's yes to the confirmation card covers **this one video, at this one time**.
A second video, or a changed time or title, needs a fresh card and a fresh yes. Nothing is uploaded without a card.

## Paths

- `PY="${CLAUDE_PROJECT_DIR}/yt-insights/.venv/bin/python"`
- `S="${CLAUDE_PLUGIN_ROOT:-${CLAUDE_PROJECT_DIR}/.claude/skills/yt-insights}/scripts"`
- Studio selectors and step helpers: `references/studio.md` (read it before step 4)
- Channels: `${CLAUDE_PROJECT_DIR}/yt-insights/channels.json` (your own file, outside the plugin): per channel the
  name, handle, channel id, `project_dir` (holds that channel's `yt-insights/` folder), path `match` substrings
  (e.g. `/facts-channel/`, `/shorts/`) and default language / category / synthetic. `meta_parse.py` picks the channel
  from the path and prints an example file if it is missing. No match → ask, then pass `--channel <key>`.

## Steps

**1. Plan and card (read-only).**

```bash
"$PY" "$S/meta_parse.py" "<folder or mp4>" --when "<time as the user said it>" --card --json /tmp/yt-upload-<slug>.json
```

The script finds the newest `<slug>_v<N>.mp4`, the matching `metadata.v<N>.md` / `metadata.md` (for football, the
newest `yt-insights/drafts/<slug>-*.md`), and `thumbnail-<slug>[_vN].jpg|png` (for football,
`yt-insights/thumbnails/<slug>*.png`). It then parses the metadata and validates: title ≤100 characters with no `<`
or `>`, description ≤5000 characters with no angle brackets, tags ≤500 characters as YouTube counts them, a
1080x1920 JPEG/PNG thumbnail under 2 MB, and a future time in IST rounded to Studio's 15-minute slot. It also flags
same-day uploads already in `publish.log` and an existing `upload.json` (already uploaded). Don't re-read
metadata.md by hand; use the JSON.

- **Errors (exit 2)**: fix them with the user before going on. If there are several titles and none is marked, ask
  which one and rerun with `--title-index N`. For a missing football draft, offer `/yt-insights:metadata`. For a
  missing thumbnail, ask for `--thumb`, or continue without one only on an explicit "no thumbnail".
- **Warnings**: keep them in the card. A rounded time must be stated ("6:20 → 6:15 PM, Studio only has 15-minute
  steps").

**2. Confirmation card.** Show the `--card` output as it is, in a code block. It lists channel, file, duration,
title, the description's first line, tag count, thumbnail, settings, the exact IST slot, the pinned comment, and the
count of "Before you upload" flags. If that count is above 0, list the flags in a short line each under the card.
Then ask one question: **"Upload and schedule this exactly as shown?"** Wait. Anything other than a clear yes means
no upload.

**3. Browser check.**

```bash
"$PY" "$S/studio_export.py" check --project-dir "${CLAUDE_PROJECT_DIR}"
```

- `READY` → step 4.
- `NOT_READY` → tell the user to open `chrome://inspect/#remote-debugging` in Chrome, turn on "Allow remote
  debugging", and restart the Claude Code session if the chrome-studio tools are missing. Alternatively, offer the
  **API fallback** (step 6), with its caveat spelled out. Never fall back silently.

**4. Studio route (default).** Follow `references/studio.md` with the `mcp__chrome-studio__*` tools:
0. Open Studio. Confirm the active channel name equals `channel.name`. If it shows "Oops" or a redirect, go through
   the youtube.com account menu → "YouTube Studio". If it's the wrong channel, stop and ask. Never sign in, switch
   accounts or handle a password.
1. `#upload-icon` → `upload_file` the mp4.
2. Fill the title and description (they replace the channel template), read both back, then `upload_file` the thumbnail.
3. Advanced: not made for kids, paid promotion No, altered/AI content = `settings.synthetic`. Tags: click the box,
   `type_text` `tags_studio` (comma list with a trailing comma), read the chips back. Check that language and
   category match the plan.
4. `#next-button` ×3 → Visibility.
5. Schedule: `#second-container-expand-button` → `#datepicker-trigger` → `.calendar-day` = `when.studio_day` (right
   month: `when.studio_month`) → time option = `when.studio_time` → check GMT+0530 → `#done-button`. Or Public →
   Publish, or Private → Save.
6. Read the "Video scheduled" / "published" / "saved" dialog text and the link. The video ID is the last part of the link.

If any step fails after the file went in, the video sits as a private draft. Say so, and don't upload again.
Use scoped `take_snapshot {selector: ...}` and `evaluate_script`, never a full-page snapshot of the dialog.
"Accessibility.queryAXTree timed out" console errors are harmless.

**5. Record and hand over.**

```bash
"$PY" "$S/upload_log.py" --plan /tmp/yt-upload-<slug>.json --video <id> --link "<link from dialog>" --route studio --dialog "<dialog text>"
```

This appends `{"action": "upload", video, title, publishAt, "route": "studio"}` to
`<project>/yt-insights/data/publish.log`, writes `upload.json` (video ID, link, Studio link, schedule, channel) in the
Short's folder, and prints any other upload on the same IST day.

Then tell the user:
- the dialog text, the link, and the slot in IST;
- **pinned comment** in its own code block, with: "It can only be posted after the video goes public (<slot>). Want
  me to post and pin it then?" Studio/app route for posting; the API can post it only if
  `secrets/token-write.json` exists (`commentThreads.insert`), but pinning is always a click (the API has no pin call);
- **spacing**: if `upload_log.py` or the card listed another Short on the same day, warn: a second Short within 2 h
  of a strong one tends to underperform. Suggest moving one to at least 2 h apart, or to another day;
- remaining "Before you upload" flags, if any;
- the session cost, when the user's protocol asks for it.

**6. API fallback (only on the user's explicit choice).** First say: *"YouTube locks videos uploaded through the
API from our unaudited Cloud project (still in Testing) to private. A schedule set this way will NOT go public on
its own; you'd have to flip it to public or scheduled in Studio yourself."* If they still want it, dry run first:

```bash
"$PY" "$S/publish.py" --project-dir "<channel project dir>" upload --file "<mp4>" --title "<title>" \
  --description-file <desc.txt> --tags "<comma list>" --category <category_id> --lang <hi|en> \
  --publish-at "YYYY-MM-DD HH:MM" [--synthetic] --thumbnail "<thumb>"
```

Show the dry run, get a yes, and rerun with `--yes`. `publish.py` logs the upload itself. Then write `upload.json` with
`upload_log.py --route api --visibility private --no-log`.

## Hard rules

- Card first, yes second, upload third. Never chain the upload onto the card in the same turn.
- One video per yes. No loops over folders.
- Never sign in, switch accounts, store or type a password, or change another video.
- Never delete anything on YouTube. If a duplicate or a draft is left behind, tell the user; they remove it.
- Never run the API route silently. Never upload a file meta_parse flagged with errors.
- `upload.json` already present = already uploaded. Stop unless the user says this is a deliberate re-upload.
