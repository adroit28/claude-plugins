---
name: script
description: Write the Hinglish (Roman script) narration for a facts-channel Short from its verify.md like a storyteller - a story spine first, then full lines where each answers the last line's question (one idea per line, past tense for the past, every number picturable, an ending set up earlier), a graded self-review and a cheap fresh-listener check before the user sees it, shown as the complete script first (claims table second, cuts offered as a separate list; story first at about 45-60 s, up to ~75 s when the beats earn it), iterate with the user, then write story.v1.json with a caption text and a spoken tts per line (numbers as words, pauses, CAPS emphasis) and no source citations, validate it, and hand off to narrate. Use when the user says "write the script", "draft the Hinglish script", "make the beats", "change line 3", pastes a facts-shorts script handoff, or invokes /facts-shorts:script.
---

# Script

`verify.md` in, approved `story.v1.json` out.

## Paths

| What | Where |
|---|---|
| Short folder | `<root>/<slug>/` with `verify.md` (`<root>` = `${CLAUDE_PROJECT_DIR}/facts-channel`, `FACTS_DIR` overrides) |
| Style guide | `${CLAUDE_PLUGIN_ROOT}/skills/script/references/style.md` (read it every time; the storytelling rules and before → after examples live there, so never web-search storytelling advice per script) |
| Fresh listener | agent `facts-shorts:listener` (Haiku; gets only the plain script) |
| Channel | `<root>/channel.json` (length, style prompt, pace) |
| Scripts | `${CLAUDE_PLUGIN_ROOT}/scripts/{validate.py,cost.py}` |
| Example | `<root>/hello-short/story.v1.json` (schema differs: football-story/1.0; copy its lines, not its schema) |

`<story>` is the FULL path to `story.v<N>.json` (a file, never the folder). Pass that file to every script.

## Inputs

| Input | Default |
|---|---|
| Slug + handoff notes | most recent `picked` topic |
| Length | story first: about 45–60 s; 60–75 s is fine when the beats earn it (style.md, Format) |

## Procedure

1. **Read** style.md, `verify.md`, channel.json. **Pick the mode:** if the topic is a habit or belief viewers practise and it is wrong or harmful, use Myth-buster mode from style.md (accusation hook, stakes beat, open loop, fix, payoff that sends the hand back to the habit) and say so in one line; otherwise the normal explainer shape. If the user says to skip verification, still never state anything verify.md marks unverified or invents; drama is framing, not new claims. Only VERIFIED claims become statements; myths only as myths; interpretations only hedged ("shayad isliye") or cut.
2. **Draft like a storyteller** (style.md "One connected story" + "Storyteller craft"; do 2a–2d before showing anything).
   - **2a. Spine.** Write the story as 4–6 plain sentences joined by "isliye" or "lekin" (craft rule 1). Then write the payoff line and list the earlier beats it needs (rule 10). Pick the starting fact: the weirdest true detail that sits on something the viewer already pictures (rule 3).
   - **2b. Lines.** Expand the spine into full spoken lines, 6–11 of them. Line 1 = the hook question (accusation in Myth-buster mode); the twist by ~8 s; the last line pays off the hook or flips an earlier line. One idea per line, never a skipped step, full sentences, past tense for past events, English nouns, at most one number per line and each number given a picture. Re-read the note under each claim in verify.md (disputed dates, 'only one opened source', 'say reportedly'); the line must respect it.
   - **2c. Self-review, then fix.** Read the lines top to bottom as plain text and grade each check pass/fail. Fix every fail and re-grade; never show a draft with a known fail.
     | # | Check |
     |---|---|
     | 1 | Between every pair of lines, "isliye" or "lekin" fits (not just "aur phir"); at most about 3 lines start with "Aur" |
     | 2 | Each line followable by someone who heard only the lines before it: no unexplained name, term or "it" |
     | 3 | One idea per line; no line carries two of phir bhi / isliye / kyunki / balki / jabki; no causal step skipped |
     | 4 | Every line a full sentence a person would say (subject, verb); no telegraph fragments |
     | 5 | Tense matches time (past for past events, present only for what's still true) |
     | 6 | English nouns where English is natural (sound, desert, earthquake, safe, speed) |
     | 7 | Every number rounded, one main number per line, compared to something familiar; measurements say of what and which way |
     | 8 | Every line can be drawn (the video step needs something to show) |
     | 9 | Every line needed: no padding, reaction, recap or second example of the same point |
     | 10 | Nothing out of context: every name and fact set up before it matters |
     | 11 | The ending grows out of earlier lines (answers the hook or flips something said); no new idea in the last line |
     | 12 | Facts: only VERIFIED claims, myths as myths, interpretations hedged; no gimmick phrases, no paraphrase in quote marks, no confusing word in context ("ghanti" after Bell) |
   - **2d. Fresh listener** (default on; skip only if the user says so). Spawn the `facts-shorts:listener` agent with ONLY the plain lines (numbered, caption text, no verify.md, no notes, no topic briefing beyond the lines). It reports, per line, what it now wants to know, plus any line it couldn't follow or picture and where it lost interest. Fix each real problem (an unanswered question at the end, a line it couldn't follow, a jump), then re-run 2c. Don't argue with confusion: if a newcomer was confused, a viewer will be too. Every item in its "Lost me" and "Felt random" lists gets fixed or the line is cut; anything you keep anyway goes to the user as an open flag in 2e, with your reason. If either list had items, run the listener once more on the fixed lines (a fresh agent, not a reply to the first one). Late names and "why nobody has done it since" beats (another vehicle, a later attempt) are the usual offenders: cut them unless an earlier line sets them up.
   - **2e. Show it**, in this order:
     1. **The full script**, every line written out in full and numbered, read top to bottom the way a viewer hears it. Under it: spoken words and estimated length (count the **tts** words, since numbers grow when spoken, or run validate.py on a draft story), at the pace you assume.
     2. **The check table:** `| # | Listener asks (the question this line answers) | Claim (verify.md #) | Needs from earlier | To draw |`
     3. One line: self-review result (all 12 pass) and what the fresh listener flagged and how you fixed it.
     4. Any claim you softened, 1–2 alternative hooks and 2–3 alternative endings.
     5. **If you want it shorter** (only when over 60 s): a numbered list of specific cuts with seconds saved, and pace 1.05–1.1 as an option. Never apply a cut you weren't asked for.
   Don't show a beat outline, an "idea per beat" placeholder or a table in place of the script; the first thing the user reads is the finished narration.
   **Iterate.** Apply the user's edits literally. When they cut a beat, check that the next line still follows (and that the ending still has its setup). Re-run 2c on every new draft; re-run the listener only when the structure changed. Keep iterating until they approve. **Over length after approval:** never trim approved wording on your own. Offer the choice (faster pace, which `validate.py` accounts for, or listed cuts) and apply what the user picks.
3. **Write `story.v1.json`** once approved:
   ```json
   {"schema": "facts-story/1.0", "id": "facts-<slug>", "slug": "<slug>", "version": 1, "format": "explainer-2d",
    "status": "script", "title": "<working title>", "category": "<category>",
    "narration": {"style": "<channel.json style unless the user changed it>", "pace": <1.0 unless the user chose another>, "lead": 0.5,
      "lines": [{"id": "L1", "no_claim": true, "text": "<caption>", "tts": "<spoken, only if it differs>"}]},
    "disclosure": "Narration voice is AI-generated.", "length": {"max": 60}}
   ```
   - Every line has `"no_claim": true` (claims are traced in verify.md, not cited here). No URLs, no facts list.
   - `text` = caption: digits OK ("1877", "10-20 feet"), quote marks only around exact words.
   - `tts` whenever the spoken form differs: numbers and years as words ("eighteen seventy-seven", "das-bees feet"), `...` or `<short pause>` before a reveal, CAPS on one surprising word. Lines with digits in `text` must have `tts` (validate.py checks).
   - `lead`: 0.5 s of silence before the voice when the opening has a sound (ring, click, whoosh); 0 otherwise.
4. `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/validate.py <slug>/story.v1.json`; fix every ERROR, judge each warn.
5. **Cost.** `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/cost.py --step "script" --slug <slug>`.
6. **Hand over.** Write `<slug>/NEXT.md`, show it in a code block, and suggest a fresh session:
   ```
   /facts-shorts:narrate <slug>/story.v1.json
   Script approved on <date>. Voice: en-in-commercial-1, no audition, pace <story pace>. Lead: <0.5|0> s (<opening sound>).
   Then /facts-shorts:video. Visual ideas: <per line, 1 short phrase>. Report the cost after each step.
   ```

## Hard rules

- No claim in the script that verify.md doesn't mark VERIFIED (or present as myth/hedged interpretation).
- Roman-script Hinglish only; mostly English words, light Hindi glue. Complete sentences with natural transitions, never clipped fragments (see style.md).
- The first thing the user sees is the complete script, already self-reviewed (2c) and listener-checked (2d). Good story over the length target: never cut or squeeze approved-quality beats silently; offer cuts as a list.
- No storytelling web research during a script run; style.md holds it. Fact research belongs to the research skill.
- No source citations in the story file (the user's rule); sources stay in verify.md.
- Versions only go up: after narration exists, script changes go through `revise` (story.v2.json).
