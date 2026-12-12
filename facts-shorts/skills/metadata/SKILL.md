---
name: metadata
description: Produce, for a finished facts-channel Short, ONE YouTube title, ONE short engagement-first description, tags, a pinned comment, upload settings, a "Before you upload" checklist, and a vertical 1080x1920 thumbnail built from the video's own assets, all next to the mp4 (metadata.md + thumbnail-<slug>.jpg). Runs automatically at the end of video, make and revise; also available on its own. Works without channel history. Use when the user says "title for the facts short", "description and hashtags", "metadata for this short", "thumbnail for this short", or invokes /facts-shorts:metadata.
---

# Metadata + thumbnail

Finished Short in; `metadata.md` and `thumbnail-<slug>.jpg` out, paste-ready. Upload and publishing stay manual
(`yt-insights:publish` is a separate step the user asks for).

## Paths

| What | Where |
|---|---|
| Inputs | `<root>/<slug>/story.v<N>.json` (latest), `verify.md`, `src/sources.json`, `<slug>_v<N>.mp4`, `anim/src` (emoji, Lottie credits), `<root>/channel.json` |
| Outputs v1 | `<slug>/metadata.md`, `<slug>/thumbnail.json`, `<slug>/thumbnail-<slug>.jpg` |
| Outputs vN (N>1) | `metadata.v<N>.md`, `thumbnail.v<N>.json`, `thumbnail-<slug>_v<N>.jpg`; earlier files are kept |
| Generator | `${CLAUDE_PLUGIN_ROOT}/scripts/thumbnail.py` (Pillow venv from `scripts/setup.sh`; it re-execs itself into it) |
| Cost | `${CLAUDE_PLUGIN_ROOT}/scripts/cost.py` |

If `thumbnail.py` says Pillow is missing, run `bash ${CLAUDE_PLUGIN_ROOT}/scripts/setup.sh` once.

## Procedure

1. **Read** the story lines (latest version), verify.md (compact), `src/sources.json`, the scene's emoji (`grep -o "LOTTIE\.[a-z]*" anim/src/Scene.tsx anim/src/*.tsx`), channel.json. Note what the video actually shows and says: that is the limit of what the title and thumbnail may promise.
2. **Title: ONE.** Hinglish hook + one English keyword after a `|`, under about 65 characters, at most one emoji. Example: `Phone uthate hi "Hello" kyun bolte hain? 📞 | Hello Ka Raaz`. Lead with the familiar object. Never promise more than the video pays off (no "3 secrets" for 1, no claim the video softens).
3. **Description: ONE, short, engagement-first.** Exactly this shape, blank line between blocks:
   1. Line 1 = the hook (a question or the twist teaser, Hinglish, one emoji).
   2. 2-3 short lines of the story in your own words (no stitched quotes, only VERIFIED claims).
   3. A comment prompt that asks for a NUMBER or a one-word choice: `1, 2 ya 3? Sirf number likho 👇` or `Ahoy ya Hello? Ek word likho 👇`.
   4. `Aise aur Hinglish facts ke liye subscribe karo: @mindbogglingsach`
   5. Credits ONLY where a licence requires them (step 4 below).
   6. `Narration voice is AI-generated.`
   7. Exactly 3 hashtags on the last line, ending with `#Shorts` (e.g. `#Hello #Facts #Shorts`).
   **No "Sources:" lines.** Nothing in the description that verify.md does not mark VERIFIED. Soften anything unverified into a question or "ek explanation ye ho sakti hai" and list it under the checklist.
4. **Credits (read `src/sources.json`).** Public domain and CC0: no credit. CC BY / CC BY-SA: `"<title>" by <author>, <licence>, via Wikimedia Commons` per file (author and licence are in the log; if the author is missing, open the page URL). Another CC BY style licence: same. Unknown licence or user-supplied photo: no credit possible, flag it in the checklist. Animated Noto emoji (Lottie) used: add `Noto Emoji Animation by Google, CC BY 4.0.` Only credit images that are actually in the video. A cut-out (`"origin": "cut-out of <file>"`, from cutout.py) carries its original's credit: credit the original once, even if both are used.
5. **Tags**: 10-15, comma separated, for the Studio box: topic words, Hinglish spellings, `amazing facts in hindi, hinglish facts, mind blowing facts, facts shorts, mindboggling sach`.
6. **Pinned comment**: a question that invites an answer (a choice or a number), not "like and subscribe".
7. **Upload settings**: Audience: not made for kids; Language: Hindi; Category: Education (Entertainment only for a comedy twist; say which and why in one line); Altered or synthetic content: yes (AI voice).
8. **Before you upload**: a short numbered checklist. Flag each that applies, and say plainly when none do:
   - claims in the script or on screen that verify.md does not mark VERIFIED (quote the line and its second);
   - photos with unknown licence or user-supplied, and photos showing real people;
   - a photo labelled as a named person that may be someone else (check the Commons title against the on-screen name tag);
   - health claims (never advice; say if the video drifts into it);
   - jokes that may draw angry comments (a group, a religion, a gender);
   - anything the title or thumbnail implies that the video does not deliver.
9. **Thumbnail** (always vertical 1080x1920 JPEG, under 2 MB, saved next to the mp4):
   - Build from the video's OWN assets: `src/` photos, a big emoji, or the layout rebuilt in Pillow. Never use a video frame (captions are baked in), and never cut emoji out of frames. If the only source image is small, say it will look soft (the script warns).
   - Write `thumbnail.json` (format: docstring of `thumbnail.py`): `top` (short curiosity line, white), `word` (the single big yellow word, no more than about 14 characters), optional `strip` (red or yellow, bottom), one `hero` (`emoji`, `photo`, `pair` with `badge` and `labels`, or `photo` + `photo2`), optional `stamp` (`RUKO!`, `AHOY!`, `JHOOTH!`) and `prohibit`. At most about 4 text elements. The text creates curiosity without giving away the twist and matches the title's promise.
   - Run `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/thumbnail.py <slug folder> [--version N]`. **Read the JPEG** and fix overlaps, clipping, blurry emoji, a face cut off, text near the edges or in the bottom 150 px; re-run. Check it at small size too (does it still read at 270 px wide?). Fix any WARN line.
   - A Short with a photo of a real, named person: the photo must be public domain/CC0 or the licence logged; otherwise use a drawn hero or emoji.
10. **Write `metadata.md`** (or `metadata.v<N>.md`) in this order: `# Metadata: <topic> (<mp4>, <duration>)`, `## Title (copy exactly)`, `## Description (copy exactly)`, `## Tags (Studio "Tags" box)`, `## Pinned comment`, `## Upload settings`, `## Thumbnail` (path, hero used, text on it), `## Credits` (what is credited and why, or "all public domain / CC0, none required"), `## Before you upload`. Plain text under Title / Description (the files are read in an editor), no code fences inside the file.
11. **Cost**: `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/cost.py --step "metadata" --slug <slug>` (the thumbnail is part of this step; a separate run with `--step "thumbnail"` only when it was done alone).
12. **Ledger**: `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/ideas.py set <slug> --status made --note "<mp4>"`.
13. **`open` the thumbnail**, then hand over in this format, nothing more:
    - one line naming the audience: `Written for: the channel owner, to paste into YouTube Studio.`
    - **Title**, **Description**, **Pinned comment**, each in its own copy-ready code block;
    - the thumbnail path (and its text);
    - **Before you upload**: the flags that apply;
    - the cost lines for this step.
    Then stop and ask what next, offering: `Upload it? /yt-insights:upload <folder> <time>` (an offer only; never start an upload yourself).

## Called from other skills

`video` (hand-over), `make` (last step) and `revise` (after any change to the video or the narration) run this skill without being asked. In revise: the new version gets new file names (`metadata.v<N+1>.md`, `thumbnail-<slug>_v<N+1>.jpg`); if the change leaves the hook, the story and the photos alone, say so and still re-check the checklist against the new video, re-using the previous title/thumbnail text.

## Hard rules

- ONE title, ONE description. No "Sources:" lines. Exactly 3 hashtags, last is `#Shorts`.
- Every claim is VERIFIED in verify.md; the rest is softened and flagged.
- `Narration voice is AI-generated.` is always in the description (exact text).
- Credits only where a licence requires them, and they match `src/sources.json`.
- The thumbnail is built from the video's own assets, vertical 1080x1920, under 2 MB, and was looked at before hand-over.
- Nothing is uploaded or published by this skill; uploading is `/yt-insights:upload`, and only when the user asks. Earlier metadata and thumbnails are never overwritten or regenerated unasked.
