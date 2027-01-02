#!/usr/bin/env python3
"""KLIPY meme fetcher for Vivid KC edits.

Key: read from the KLIPY_API_KEY environment variable (set it in the cloud
environment's settings, never in the repo or chat).

  python3 klipy.py search "i'm bored" [--n 12] [--type gifs|stickers|clips]
  python3 klipy.py get <id-or-slug> [--name bored_monkey]   # downloads to ../memes/

Search prints a numbered list with ids and preview URLs; `get` saves the best
MP4 (falls back to GIF/WebP) plus a 1-frame PNG poster for HyperFrames cards.
"""
import argparse, json, os, subprocess, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = "https://api.klipy.com/api/v1"
OUT = Path(__file__).resolve().parent.parent / "memes"
CACHE = OUT / ".last_search.json"


def key():
    k = os.environ.get("KLIPY_API_KEY")
    if not k:
        sys.exit("KLIPY_API_KEY is not set. Add it in the environment settings, then start a new session.")
    return k


def call(path, **params):
    url = f"{API}/{key()}/{path}?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "vividkc-kit/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace")[:500]
        sys.exit(f"KLIPY refused the request (HTTP {e.code}): {body}")


def items(resp):
    d = resp.get("data", resp)
    if isinstance(d, dict):
        d = d.get("data", d.get("items", []))
    return d if isinstance(d, list) else []


def best_url(it):
    """Pick the best file: prefer hd/md MP4, then GIF, then WebP."""
    files = it.get("file") or it.get("files") or {}
    for size in ("hd", "md", "sm", "xs"):
        f = files.get(size) or {}
        for fmt in ("mp4", "gif", "webp"):
            u = (f.get(fmt) or {}).get("url") if isinstance(f.get(fmt), dict) else f.get(fmt)
            if u:
                return u, fmt, size
    return None, None, None


def dims(it, size, fmt):
    f = ((it.get("file") or it.get("files") or {}).get(size) or {}).get(fmt)
    return f"{f.get('width')}x{f.get('height')}" if isinstance(f, dict) and f.get("width") else "?"


def search(q, n, kind):
    resp = call(f"{kind}/search", q=q, per_page=n, customer_id="vividkc", locale="en")
    res = items(resp)
    if not res:
        print(json.dumps(resp, indent=1)[:1500])
        sys.exit("No results (or an unexpected response shape, shown above).")
    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(res))
    for i, it in enumerate(res, 1):
        u, fmt, size = best_url(it)
        print(f"{i:2d}. {it.get('title','')}  [{fmt} {dims(it, size, fmt)}]  id={it.get('id')}\n    {u}")


def get(ref, name):
    res = json.loads(CACHE.read_text()) if CACHE.exists() else []
    it = next((x for x in res if str(x.get("id")) == ref or x.get("slug") == ref), None)
    if it is None and ref.isdigit() and 0 < int(ref) <= len(res):
        it = res[int(ref) - 1]
    if it is None:
        sys.exit("Not in the last search. Run search first, then get <number|id|slug>.")
    u, fmt, _ = best_url(it)
    if not u:
        sys.exit("No downloadable file in that result:\n" + json.dumps(it, indent=1)[:1200])
    name = name or (it.get("slug") or str(it.get("id")))[:60]
    raw = OUT / f"{name}.{fmt}"
    req = urllib.request.Request(u, headers={"User-Agent": "vividkc-kit/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw.write_bytes(r.read())
    except urllib.error.URLError as e:
        host = urllib.parse.urlparse(u).hostname
        sys.exit(f"Download from {host} failed: {getattr(e, 'reason', e)}\n"
                 f"If this says 403/blocked, allow {host} in the environment's network settings.")
    mp4 = OUT / f"{name}.mp4"
    if fmt != "mp4":  # normalise to MP4 for HyperFrames <video> cards
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-movflags", "faststart",
                        "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", str(mp4)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-frames:v", "1", str(OUT / f"{name}.png")], check=True)
    print(f"saved {mp4}  (+ poster {name}.png)  source={u}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search"); s.add_argument("q"); s.add_argument("--n", type=int, default=12)
    s.add_argument("--type", default="gifs", choices=["gifs", "stickers", "clips"])
    g = sub.add_parser("get"); g.add_argument("ref"); g.add_argument("--name")
    a = p.parse_args()
    search(a.q, a.n, a.type) if a.cmd == "search" else get(a.ref, a.name)
