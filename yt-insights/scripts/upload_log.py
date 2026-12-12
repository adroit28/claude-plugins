"""Record a finished /yt-insights:upload: one line in <project>/yt-insights/data/publish.log and upload.json in the
Short's folder. Run it only after Studio (or the API fallback) has confirmed the upload. Never touches YouTube.

Usage:
  upload_log.py --plan /tmp/yt-upload-<slug>.json --video <id> [--link URL] [--route studio|api]
                [--visibility scheduled|public|private] [--dialog "text Studio showed"] [--no-log]
--plan is the JSON written by `meta_parse.py ... --json`. publishAt comes from the plan's slot.
Prints the record, plus any other uploads on the same IST day (2 h spacing rule).
"""
import argparse, json, os, sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from meta_parse import IST, SPACING_H, same_day  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--link")
    ap.add_argument("--route", default="studio", choices=["studio", "api"])
    ap.add_argument("--visibility", choices=["scheduled", "public", "private"])
    ap.add_argument("--dialog", default="")
    ap.add_argument("--no-log", action="store_true", help="publish.py already logged it (API route)")
    a = ap.parse_args()

    j = json.loads(Path(a.plan).read_text())
    w = j.get("when") or {}
    vis = a.visibility or {"schedule": "scheduled", "public": "public", "private": "private"}.get(w.get("mode"), "private")
    publish_at = w.get("publishAt_utc") if vis == "scheduled" else None
    link = a.link or f"https://youtube.com/shorts/{a.video}"
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")

    out = Path(j["folder"]) / "upload.json"
    if out.exists():
        sys.exit(f"{out} already exists; not overwriting (nothing logged)")
    log = Path(j["channel"]["publish_log"])
    log.parent.mkdir(parents=True, exist_ok=True)
    with open(os.devnull if a.no_log else log, "a") as f:
        f.write(json.dumps({"at": now, "action": "upload", "video": a.video, "ok": True, "route": a.route,
                            "detail": {"file": j["files"]["mp4"], "title": j["title"], "publishAt": publish_at,
                                       "visibility": vis, "channel": j["channel"]["id"]}}, ensure_ascii=False) + "\n")

    rec = {"video": a.video, "link": link, "studio_link": f"https://studio.youtube.com/video/{a.video}/edit",
           "channel": {k: j["channel"][k] for k in ("name", "handle", "id")}, "visibility": vis,
           "publishAt_utc": publish_at, "publishAt_ist": w.get("label") if vis == "scheduled" else None,
           "title": j["title"], "file": Path(j["files"]["mp4"]).name, "thumbnail": j["files"]["thumbnail"],
           "route": a.route, "uploaded_at": now, "dialog": a.dialog,
           "pinned_comment": j.get("pinned_comment", ""), "pinned_comment_posted": False}
    out.write_text(json.dumps(rec, indent=2, ensure_ascii=False))
    print(json.dumps({"logged_to": str(log), "wrote": str(out), **rec}, indent=2, ensure_ascii=False))

    if publish_at:
        slot = datetime.fromisoformat(publish_at.replace("Z", "+00:00")).astimezone(IST)
        for h in same_day(log, slot, Path(j["files"]["mp4"])):
            tag = f"UNDER {SPACING_H} h" if h["gap_h"] < SPACING_H else "same day"
            print(f"SPACING ({tag}): '{h['title']}' ({h['video']}) at {h['at']} IST, {h['gap_h']} h apart", file=sys.stderr)


if __name__ == "__main__":
    main()
