"""Проверка ссылки на радиостанцию: настоящий адрес потока и название."""
import http.client
import re
import urllib.request
from urllib.parse import urljoin, urlsplit

from store import Problem

AUDIO = ("audio/", "application/ogg", "video/mp4", "video/webm", "application/octet-stream")
LISTS = ("mpegurl", "scpls", "pls+xml", "x-pn-realaudio")


def _text(raw):
    """Название станции: серверы присылают UTF-8, а заголовки читаются как latin-1."""
    raw = (raw or "").strip()
    try:
        return raw.encode("latin-1").decode("utf-8")
    except UnicodeError:
        return raw


def info(url, depth=0):
    """{url, name, hls}"""
    url = str(url).strip()
    if urlsplit(url).scheme.lower() not in ("http", "https") or not urlsplit(url).hostname:
        raise Problem("Нужна ссылка, которая начинается с http:// или https://")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Yupi", "Accept": "*/*"})
        with urllib.request.urlopen(req, timeout=10) as r:
            kind = (r.headers.get("Content-Type") or "").lower()
            path = urlsplit(r.geturl()).path.lower()
            is_list = any(k in kind for k in LISTS) or path.endswith((".m3u", ".m3u8", ".pls"))
            name = _text(r.headers.get("icy-name"))
            body = r.read(65536).decode("utf-8", "replace") if is_list else ""
            real = r.geturl()
    except http.client.BadStatusLine:  # старый сервер Shoutcast отвечает «ICY 200 OK», это и есть поток
        return {"url": url, "name": "", "hls": False}
    except (OSError, ValueError, http.client.HTTPException) as e:
        raise Problem("Станция не отвечает. Проверь ссылку") from e
    if not is_list:
        if not kind.startswith(AUDIO):
            raise Problem("Это страница сайта, а не поток. Нужна прямая ссылка, например на .mp3")
        return {"url": url, "name": name, "hls": False}
    if "#EXT-X-" in body:
        return {"url": url, "name": name, "hls": True}
    first = re.search(r"^\s*File\d+\s*=\s*(\S.*)$" if "[playlist]" in body.lower() else r"^\s*([^#\s].*)$", body, re.M | re.I)
    if not first or depth > 2:
        raise Problem("В этом файле нет ссылки на станцию")
    title = re.search(r"^Title\d+\s*=\s*(.+)$", body, re.M | re.I) or re.search(r"^#EXTINF:[^,\n]*,(.+)$", body, re.M)
    got = info(urljoin(real, first[1].strip()), depth + 1)
    return {**got, "name": got["name"] or (title[1].strip() if title else "")}
