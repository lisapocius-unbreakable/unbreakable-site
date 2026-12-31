#!/usr/bin/env python3
"""Build the files AI agents read: Markdown copies in md/ and agent-index.json.

Runs in the "Auto-update sitemap and feeds" Action. By hand:
  pip install beautifulsoup4==4.15.0 markdownify==1.2.4
  python3 scripts/build_agent_files.py

Covers the sitemap pages only, so /listen/, /exercise-trackers/ and test.html
stay out. Never edit md/ or agent-index.json by hand.
"""
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urljoin

from bs4 import BeautifulSoup, Comment
from markdownify import markdownify

from generate_sitemap import BASE_URL, REPO_ROOT, STATIC_PAGES, collect_blog_posts

DROP = ("header.top, footer, nav, script, style, noscript, form, svg, iframe, img, picture, "
        "button, .skip, .crumbs, .more-shelf, .rev-controls, .dots, [aria-hidden=true]")


def convert(url: str) -> tuple[str, dict]:
    rel = url[len(BASE_URL) + 1:]
    src = rel + "index.html" if rel == "" or rel.endswith("/") else rel
    soup = BeautifulSoup((REPO_ROOT / src).read_text(encoding="utf-8"), "html.parser")
    robots = soup.find("meta", attrs={"name": "robots"})
    if robots and "noindex" in robots.get("content", ""):
        raise SystemExit(f"{src} is noindex but listed in the sitemap")
    desc = soup.find("meta", attrs={"name": "description"})["content"].strip()
    body = soup.body
    for c in body.find_all(string=lambda s: isinstance(s, Comment)):
        c.extract()
    for el in body.select(DROP):
        el.decompose()
    h1 = body.find("h1")
    title = " ".join(h1.get_text(" ").split())
    h1.decompose()
    for a in body.find_all("a", href=True):
        a["href"] = urljoin(url, a["href"])
        # A linked card holds headings, which Markdown links cannot.
        if a.find(["h2", "h3", "h4"]):
            head = a.find(["h2", "h3", "h4"])
            link = soup.new_tag("a", href=a["href"])
            link.string = " ".join(head.get_text(" ").split())
            head.clear()
            head.append(link)
            a.unwrap()
        elif not a.get_text(strip=True):
            a.decompose()
    for sp in body.select("strong + span"):
        sp.insert_before(", ")
    headings = [" ".join(h.get_text(" ").split()) for h in body.find_all(["h2", "h3"])]
    text = markdownify(str(body), heading_style="ATX", bullets="-")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    md = f"# {title}\n\n> {desc}\n\nSource: {url}\nAuthor: Lisa Pocius, MD\n\n{text}\n"
    entry = {"title": title, "url": url, "description": desc,
             "markdown": "/md/" + re.sub(r"\.html$", ".md", src), "headings": headings}
    return md, entry


def main() -> None:
    out = REPO_ROOT / "md"
    shutil.rmtree(out, ignore_errors=True)
    posts = {p["loc"]: p["published"] for p in collect_blog_posts()}
    index = []
    for url in [p["loc"] for p in STATIC_PAGES] + list(posts):
        md, entry = convert(url)
        if url in posts:
            entry["published"] = posts[url]
        path = REPO_ROOT / entry["markdown"].lstrip("/")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(md, encoding="utf-8")
        index.append(entry)
    (REPO_ROOT / "agent-index.json").write_text(
        json.dumps({"pages": index}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(index)} Markdown pages and agent-index.json")


if __name__ == "__main__":
    main()
