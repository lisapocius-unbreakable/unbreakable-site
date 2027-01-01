#!/usr/bin/env python3
"""
"Listen to this article" audio for mybone.health.

  article_audio.py script SLUG OUT.txt         make the plain text reading script
  article_audio.py add SLUG FILE.mp3 --made D  install a finished recording (D = YYYY-MM-DD)
  article_audio.py list                        rewrite docs/ARTICLE-AUDIO-LIST.md
  article_audio.py check                       fail if a placeholder or mismatched file is present
  article_audio.py preview OUTDIR              copy the site to OUTDIR with a test sound

A post gets a player only through `add`. Posts without audio contain an empty
slot, so readers see nothing. `add` and `preview` need ffmpeg installed.
"""

from __future__ import annotations

import argparse
import datetime
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
START, END = "<!-- mbh:audio:start -->", "<!-- mbh:audio:end -->"
SLOT_RE = re.compile(re.escape(START) + r"(.*?)" + re.escape(END), re.S)
PLACEHOLDER = "MYBONE-PLACEHOLDER-DO-NOT-PUBLISH"
CLOSING = ("This article is general information and isn't a substitute for "
           "advice from your own doctor.")
LOG = Path("audio/audio-log.json")
LIST = Path("docs/ARTICLE-AUDIO-LIST.md")


def page_path(root: Path, slug: str) -> Path:
    path = root / "blog" / f"{slug}.html"
    if not path.is_file():
        sys.exit(f"No such post: {slug}")
    return path


def read_log(root: Path) -> dict:
    path = root / LOG
    return json.loads(path.read_text()) if path.exists() else {}


def write_log(root: Path, log: dict) -> None:
    (root / LOG).write_text(json.dumps(log, indent=2, sort_keys=True) + "\n")


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


# ---------- reading script ----------

class Blocks(HTMLParser):
    """Collect the text of each paragraph, heading and list item."""

    TAGS = {"p", "h1", "h2", "h3", "h4", "li"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.blocks: list[str] = []
        self.current: list[str] | None = None
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            sys.exit("This post has a table. Write its spoken sentences by hand and have Lisa approve them.")
        if tag in {"aside", "figure", "script", "style"}:
            self.skip += 1
        elif tag in self.TAGS and not self.skip:
            self.current = []

    def handle_endtag(self, tag):
        if tag in {"aside", "figure", "script", "style"}:
            self.skip -= 1
        elif tag in self.TAGS and self.current is not None:
            text = " ".join("".join(self.current).split())
            if text:
                self.blocks.append(text)
            self.current = None

    def handle_data(self, data):
        if self.skip:
            return
        if self.current is not None:
            self.current.append(data)
        elif data.strip():
            sys.exit(f"Text outside a paragraph, heading or list: {data.strip()[:80]!r}")


# A bracketed citation is a link to another site with nothing else in the brackets.
CITATION_RE = re.compile(r'\s*\(<a\b[^>]*href="https?://[^"]*"[^>]*>[^<]*</a>\)')


def reading_script(page: str) -> str:
    def one(pattern: str) -> str:
        found = re.findall(pattern, page, re.S)
        if len(found) != 1:
            sys.exit(f"Expected exactly one match for {pattern}")
        return found[0]

    title = one(r"(<h1>.*?</h1>)")
    body = CITATION_RE.sub("", one(r"<!-- mbh:body:start -->(.*?)<!-- mbh:body:end -->"))
    disclaimer = one(r'(<p class="post-disclaimer">.*?</p>)')
    parser = Blocks()
    parser.feed(title + body + disclaimer)
    parser.close()
    return "\n\n".join(parser.blocks + [CLOSING]) + "\n"


# ---------- player ----------

def spoken_length(seconds: int) -> str:
    m, s = divmod(seconds, 60)
    minutes = f"{m} minute{'' if m == 1 else 's'}"
    secs = f"{s} second{'' if s == 1 else 's'}"
    return " ".join(x for x in (minutes if m else "", secs if s else "") if x)


def player(slug: str, seconds: int, digest: str, placeholder: bool = False) -> str:
    src = html.escape(f"../audio/{slug}.mp3?v={digest[:10]}")
    test = " data-placeholder" if placeholder else ""
    note = "Read by Dr. Lisa Pocius's digital voice."
    # Without JavaScript the browser's own basic player is offered instead.
    fallback = "" if placeholder else (
        f'\n  <noscript><p>Listen to this article</p><audio controls preload="none" src="{src}"></audio>'
        f"<p>{note}</p></noscript>")
    return f"""
  <link rel="stylesheet" href="../css/article-audio.css?v=1">
  <div class="mbh-audio" role="group" aria-label="Article audio" data-src="{src}"{test} hidden>
    <div class="mbh-audio-row">
      <button type="button" class="mbh-audio-play"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg><span class="mbh-audio-label">Listen to this article</span></button>
      <button type="button" class="mbh-audio-back" hidden>Back 15 seconds</button>
      <label class="mbh-audio-speed" hidden>Speed <select><option value="0.75">Slower</option><option value="1" selected>Normal</option><option value="1.25">A little faster</option><option value="1.5">Faster</option></select></label>
    </div>
    <p>{note} <span class="mbh-audio-position">Total length: </span>{spoken_length(seconds)}.</p>
    <p class="mbh-audio-status" role="status"></p>
  </div>{fallback}
  <script defer src="../js/article-audio.js?v=1"></script>
  """


def fill_slot(path: Path, content: str) -> None:
    page = path.read_text()
    if len(SLOT_RE.findall(page)) != 1:
        sys.exit(f"{path.name} needs exactly one audio slot under its byline")
    path.write_text(SLOT_RE.sub(lambda _: START + content + END, page))


def duration(mp3: Path) -> int:
    info = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=format_name,duration", "-of", "json", str(mp3)],
        check=True, capture_output=True, text=True).stdout)["format"]
    if info["format_name"] != "mp3":
        sys.exit(f"{mp3.name} is not an MP3 file")
    return round(float(info["duration"]))


def recording_problem(data: bytes, seconds: int, words: int) -> str | None:
    """Reject test sounds, including one that has lost its placeholder tag."""
    if PLACEHOLDER.encode() in data:
        return "this is the placeholder test sound"
    wpm = words / (seconds / 60) if seconds else 0
    if not 80 <= wpm <= 260:
        return f"its length doesn't fit the article ({seconds} seconds for {words} words)"
    return None


# ---------- commands ----------

def cmd_script(args) -> None:
    text = reading_script(page_path(ROOT, args.slug).read_text())
    Path(args.out).write_text(text)
    log = read_log(ROOT)
    log.setdefault(args.slug, {}).update(
        script_made=datetime.datetime.now(ZoneInfo("America/Chicago")).date().isoformat(), script_sha256=sha(text.encode()),
        script_words=len(text.split()))
    write_log(ROOT, log)


def cmd_add(args) -> None:
    datetime.date.fromisoformat(args.made)
    log = read_log(ROOT)
    entry = log.get(args.slug, {})
    if "script_sha256" not in entry:
        sys.exit("Make the reading script first, so the recording can be compared with the article")
    path = page_path(ROOT, args.slug)
    data = Path(args.file).read_bytes()
    seconds = duration(Path(args.file))
    problem = recording_problem(data, seconds, entry["script_words"])
    if problem:
        sys.exit(f"Not added: {problem}")
    fill_slot(path, player(args.slug, seconds, sha(data)))
    (ROOT / "audio" / f"{args.slug}.mp3").write_bytes(data)
    # The recording matches the script it was read from, not whatever the
    # article says today, so later edits show up as out of date.
    entry.update(audio_made=args.made, audio_seconds=seconds, audio_sha256=sha(data),
                 recorded_script_sha256=entry["script_sha256"], recorded_words=entry["script_words"])
    write_log(ROOT, log)
    cmd_list(args)


def state(page: str, entry: dict) -> tuple[str, str, str]:
    updated = re.search(r'"dateModified":\s*"(\d{4}-\d{2}-\d{2})', page).group(1)
    made = entry.get("audio_made")
    if not made:
        return updated, "None", "No audio yet"
    if sha(reading_script(page).encode()) != entry["recorded_script_sha256"]:
        return updated, made, "OUT OF DATE: the article's words have changed since this recording"
    if updated > made:
        return updated, made, "Check: the Updated date is newer, but the words are the same"
    return updated, made, "Up to date"


def cmd_list(args) -> None:
    log = read_log(ROOT)
    rows = []
    for path in sorted((ROOT / "blog").glob("*.html")):
        page = path.read_text()
        if START in page:
            rows.append(f"| {path.stem} | " + " | ".join(state(page, log.get(path.stem, {}))) + " |")
    (ROOT / LIST).write_text(
        "# Article audio list\n\n"
        "This list is made by `scripts/article_audio.py list`. Don't edit it by hand.\n"
        "Posts that aren't listed haven't been set up for audio.\n"
        "\"Updated\" is the date the post gives search engines. The words themselves are\n"
        "compared too, because small edits don't always change that date.\n\n"
        "| Post | Updated | Audio made | Status |\n|---|---|---|---|\n" + "\n".join(rows) + "\n")


def cmd_check(args) -> None:
    log, errors, players = read_log(ROOT), [], 0
    for path in sorted((ROOT / "blog").glob("*.html")):
        page, slug = path.read_text(), path.stem
        slots = SLOT_RE.findall(page)
        outside = SLOT_RE.sub("", page)
        if len(slots) > 1 or "mbh-audio" in outside or "article-audio" in outside:
            errors.append(f"{slug}: player code outside the audio slot")
        if not slots or not slots[0].strip():
            continue
        players += 1
        entry, mp3 = log.get(slug, {}), ROOT / "audio" / f"{slug}.mp3"
        if not entry.get("audio_made") or not mp3.exists():
            errors.append(f"{slug}: has a player but no recorded audio")
            continue
        data = mp3.read_bytes()
        if sha(data) != entry["audio_sha256"]:
            errors.append(f"{slug}: the MP3 was changed without using `add`")
        elif slots[0] != player(slug, entry["audio_seconds"], entry["audio_sha256"]):
            errors.append(f"{slug}: the player doesn't match the recording")
        problem = recording_problem(data, entry["audio_seconds"], entry["recorded_words"])
        if problem:
            errors.append(f"{slug}: {problem}")
    for slug, entry in log.items():
        page = ROOT / "blog" / f"{slug}.html"
        if entry.get("audio_made") and not (page.is_file() and "mbh-audio" in page.read_text()):
            errors.append(f"{slug}: has a recording but the player is missing from the page")
    known = {f"{s}.mp3" for s, e in log.items() if e.get("audio_made")} | {LOG.name}
    errors += [f"unexpected file: audio/{f.name}" for f in (ROOT / "audio").iterdir() if f.name not in known]
    if errors:
        sys.exit("Audio check failed:\n  " + "\n  ".join(errors))
    print(f"Audio check passed. Posts with a player: {players}.")


def cmd_preview(args) -> None:
    out = Path(args.out).resolve()
    if out.exists() or out.is_relative_to(ROOT):
        sys.exit("Choose a new folder outside the site, so the test sound can't be committed")
    shutil.copytree(ROOT, out, ignore=shutil.ignore_patterns(".git", ".github", "__pycache__", "scripts", "docs"))
    for path in sorted((out / "blog").glob("*.html")):
        if START not in path.read_text():
            continue
        mp3 = out / "audio" / f"{path.stem}.mp3"
        if mp3.exists():
            continue
        subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=40",
             "-af", "volume=0.25,tremolo=f=0.5:d=0.8", "-metadata", f"title={PLACEHOLDER}",
             "-id3v2_version", "3", "-write_id3v1", "0", "-b:a", "128k", str(mp3)], check=True)
        # ID3v2.3 text is UTF-16, so add the tag again as plain bytes for the check.
        with mp3.open("ab") as f:
            f.write(PLACEHOLDER.encode())
        fill_slot(path, player(path.stem, duration(mp3), sha(mp3.read_bytes()), placeholder=True))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(required=True)
    p = sub.add_parser("script"); p.add_argument("slug"); p.add_argument("out"); p.set_defaults(run=cmd_script)
    p = sub.add_parser("add"); p.add_argument("slug"); p.add_argument("file")
    p.add_argument("--made", required=True); p.set_defaults(run=cmd_add)
    sub.add_parser("list").set_defaults(run=cmd_list)
    sub.add_parser("check").set_defaults(run=cmd_check)
    p = sub.add_parser("preview"); p.add_argument("out"); p.set_defaults(run=cmd_preview)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
