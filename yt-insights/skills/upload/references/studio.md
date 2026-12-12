# YouTube Studio upload: selectors, step helpers, gotchas

The click path was proven on 2026-12-12 (a real Short uploaded and scheduled for a 4:30 PM IST slot).
Studio is a Polymer app and its markup changes. Element IDs marked **proven** worked that day. Anything marked
*verify* is a best guess: confirm it with a scoped `take_snapshot` before you rely on it.

All tools are `mcp__chrome-studio__*`. Every call needs `pageId` (from `list_pages` / `new_page`).

## Rules for driving Studio

- **Never take a full-page `take_snapshot` while the upload dialog is open.** The a11y tree is huge and
  `Accessibility.queryAXTree` can time out. Scope it instead: `take_snapshot {selector: "ytcp-uploads-dialog"}`, or
  a narrower selector such as `#title-textarea` or `ytcp-video-thumbnail-editor`.
- Use `evaluate_script` (`waitForStableDom: false` for reads) to read state and to click elements by ID. You only
  need snapshot uids for `fill`, `upload_file` and `type_text` focus.
- "Accessibility.queryAXTree timed out" errors in the console are harmless. Ignore them.
- After each action, read the state back (a value, a checked radio, the visible text). Don't assume it worked.
- `upload_file` paths must be absolute and local to the user's Mac (the browser is the real Chrome).

## 0. Reach Studio on the right channel

```
new_page {url: "https://studio.youtube.com/"}
evaluate_script () => ({url: location.href, title: document.title,
  oops: /Oops/i.test(document.body.innerText.slice(0, 2000)),
  channel: document.querySelector('#entity-name, ytcp-entity-page-header #channel-title')?.textContent?.trim()})
```

- If `url` is not on studio.youtube.com, or `oops` is true: open `https://www.youtube.com/`, click the avatar button
  (`button#avatar-btn`), and read the active channel name from the account menu (scoped snapshot on
  `ytd-multi-page-menu-renderer`). If it matches the target channel, click the menu's "YouTube Studio" link. That link
  carries the right brand account.
- If the active channel is **not** the target: STOP and ask the user. Don't switch accounts, sign in or type a
  password.
- Studio's channel name lives in the left drawer (`#entity-name`, *verify*). It must equal `channel.name` from the plan.

## 1. Open the upload dialog and send the file

```
evaluate_script () => { document.querySelector('#upload-icon')?.click(); return !!document.querySelector('#upload-icon'); }   // proven
wait_for {text: ["Select files"]}
take_snapshot {selector: "ytcp-uploads-file-picker"}       // find the "Select files" button uid
upload_file {uid: <Select files uid>, filePaths: ["<abs mp4>"]}
wait_for {text: ["Details"], timeout: 60000}
```

If the Create menu opens instead of the dialog (newer layouts: `#create-icon` → "Upload videos"), click that item.

## 2. Details: title, description, thumbnail

Title and description are contenteditable boxes, and they already hold the channel's default upload template.
`fill` replaces it. Afterwards, read both boxes back and compare them to the plan.

```
take_snapshot {selector: "ytcp-video-metadata-editor-basics"}     // *verify* container; uids for the two textboxes
fill {uid: <Title textbox>, value: plan.title}
fill {uid: <Description textbox>, value: plan.description}
evaluate_script () => [...document.querySelectorAll('#textbox')].map(e => e.innerText.length)   // [title, description] lengths
```

If a read-back length is off by more than a couple of characters (emoji count as 2 in JS), clear the box with
`evaluate_script` (select all, then delete) and `fill` it again.

Thumbnail:
```
take_snapshot {selector: "ytcp-thumbnails-compact-editor-uploader, ytcp-video-thumbnail-editor"}   // *verify*
upload_file {uid: <"Upload file" button>, filePaths: ["<abs thumbnail>"]}
```
If "Upload file" is missing, custom Shorts thumbnails aren't enabled for this channel yet. Tell the user and carry on
without one.

## 3. Advanced settings

```
evaluate_script () => { const b=[...document.querySelectorAll('ytcp-button, button')].find(x=>/Show (more|advanced)/i.test(x.innerText)); b?.click(); return !!b; }
```
- **Audience**: "No, it's not made for kids" radio (`tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]`, *verify*). Studio may default it from the channel; check it anyway.
- **Paid promotion**: leave the "contains paid promotion" checkbox unticked (read it back).
- **Altered content / AI**: the radio "Yes" or "No" under "Altered content", to match `settings.synthetic`.
- **Tags** (proven): click the Tags input, then `type_text` with `plan.tags_studio` (comma-separated, with a trailing
  comma so the last tag commits). Read the chips back: `[...document.querySelectorAll('ytcp-chip')].map(c=>c.innerText)`.
- **Language / category**: usually set from the channel defaults. Read the two dropdown labels. If one differs from
  the plan, open it and click the matching option (scoped snapshot on the open listbox).

## 4. Next ×3 → Visibility

```
evaluate_script () => { document.querySelector('#next-button')?.click(); return document.querySelector('#step-badge-3, [test-id="REVIEW"]') ? 'ok' : 'clicked'; }   // proven ×3
wait_for {text: ["Visibility"]}
```
Steps 2 and 3 (Video elements, Checks) need nothing for a Short. If Checks reports a copyright claim, stop and tell the user.

## 5. Visibility

**Schedule** (proven):
```
evaluate_script () => document.querySelector('#second-container-expand-button')?.click()     // opens "Schedule"
evaluate_script () => document.querySelector('#datepicker-trigger')?.click()
// the calendar shows a month header; move with its next arrow if the target month differs
evaluate_script (day) => { const d=[...document.querySelectorAll('.calendar-day')].find(e=>e.innerText.trim()===String(day) && !e.hasAttribute('disabled')); d?.click(); return !!d; }
// time: click the time input (*verify* '#time-of-day-container input' / 'ytcp-form-input-container#time-of-day-container'),
// then pick the option whose text equals plan.when.studio_time (e.g. "6:15 PM") from the "Select time" listbox
evaluate_script (t) => { const o=[...document.querySelectorAll('tp-yt-paper-item, [role=option]')].find(e=>e.innerText.trim()===t); o?.click(); return !!o; }
```
Check that the zone label shows GMT+0530, and that the date and time fields read the plan's values. Then:
```
evaluate_script () => document.querySelector('#done-button')?.click()      // proven; the button reads "Schedule"
```

**Public now**: the "Public" radio (`tp-yt-paper-radio-button[name="PUBLIC"]`, *verify*), then `#done-button` ("Publish").
**Private**: the "Private" radio (`name="PRIVATE"`, *verify*), then `#done-button` ("Save").

## 6. Read the result

```
wait_for {text: ["Video scheduled", "Video published", "Video saved"], timeout: 120000}
evaluate_script () => { const d=document.querySelector('ytcp-video-share-dialog, ytcp-uploads-still-processing-dialog'); 
  return {text: d?.innerText?.slice(0, 600), link: d?.querySelector('a[href*="youtu"]')?.href}; }
```
The video ID is the last path part of the link (`https://youtube.com/shorts/<id>` or `youtu.be/<id>`). Close the
dialog. Leave the tab open so the upload can finish processing.

## Pinned comment, later (only after the video is public)

Studio route: open `https://www.youtube.com/shorts/<id>`, open comments, post the text, then use the comment's ⋮ menu
→ Pin. API route (only if `secrets/token-write.json` exists): `commentThreads.insert` posts the comment. **The Data
API has no pin call**, so pinning is always a Studio/app click.

## Gotchas

- The dialog **autosaves as a draft** once the file is in. If something fails partway, the video is sitting as a
  private draft in Content. Tell the user. Don't start a second upload.
- `fill` on the description can lose newlines in some builds. Compare the line count of the read-back with the plan
  and re-fill if it differs.
- A title over 100 characters or containing `<` / `>` turns the box red and Next stays disabled. meta_parse catches
  this first.
- The time list only has 15-minute steps. meta_parse has already rounded the time.
- A slot under ~15 minutes away can be rejected ("must be in the future"). Pick the next slot after asking.
- Brand accounts: studio.youtube.com may open the wrong channel or show "Oops". Go through the youtube.com account menu (step 0).
