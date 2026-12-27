"""Название и логотипы сайта по его адресу."""
import base64
import io
import json
import re
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.parse import quote, urljoin, urlsplit

from PIL import Image

from store import Problem

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/140.0 Safari/537.36")
MAX_PAGE = 2_000_000
MAX_ICON = 150_000


def fetch(url, limit, timeout=8):
    if urlsplit(url).scheme not in ("http", "https"):
        raise ValueError("Нужен адрес http или https")
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept": "*/*", "Accept-Encoding": "gzip",
        "Accept-Language": "ru,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read(limit + 1)
        if r.headers.get("Content-Encoding") == "gzip":
            # страница могла быть обрезана по лимиту, поэтому распаковываем сколько есть
            data = zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(data, limit + 1)
        return data, r.geturl(), r.headers.get_content_charset()


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta, self.icons, self.title = {}, [], ""
        self.manifest = None
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        if tag == "title" and not self.title:
            self._in_title = True
        elif tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            self.meta.setdefault(key, a.get("content", "").strip())
        elif tag == "link" and a.get("href"):
            rel = a.get("rel", "").lower()
            if "mask-icon" in rel:
                return
            if "manifest" in rel.split():
                self.manifest = a["href"]
            elif "icon" in rel:
                m = re.match(r"(\d+)", a.get("sizes", ""))
                size = int(m[1]) if m else 180 if "apple" in rel else 32
                if ".svg" in a["href"].lower():
                    size = 128
                self.icons.append((size, a["href"]))

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def mime(b):
    if b.startswith(b"\x89PNG"):
        return "image/png"
    if b.startswith(b"\xff\xd8"):
        return "image/jpeg"
    if b.startswith(b"GIF8"):
        return "image/gif"
    if b.startswith(b"\x00\x00\x01\x00"):
        return "image/x-icon"
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        return "image/webp"
    if b"<svg" in b[:1000].lower():
        return "image/svg+xml"
    return None


def load_icon(url):
    try:
        if url.startswith("data:image/"):
            return url if len(url) < MAX_ICON else None
        data, _, _ = fetch(url, MAX_ICON, 6)
        kind = mime(data)
        if kind and len(data) <= MAX_ICON:
            return f"data:{kind};base64," + base64.b64encode(data).decode()
    except Exception:
        pass
    return None


def picture(url):
    """Картинка по ссылке пользователя, уменьшенная до размера иконки."""
    url = url.strip()
    if "://" not in url and not url.startswith("data:"):
        url = "https://" + url
    try:
        if url.startswith("data:image/"):
            with urllib.request.urlopen(url) as r:
                data = r.read()
        else:
            data, _, _ = fetch(url, 10_000_000)
    except Exception as e:
        raise Problem("Картинка не загрузилась. Проверь ссылку") from e
    kind = mime(data)
    if kind == "image/svg+xml" and len(data) <= MAX_ICON:
        return f"data:{kind};base64," + base64.b64encode(data).decode()
    try:
        with Image.open(io.BytesIO(data)) as im:
            im = im.convert("RGBA")
            im.thumbnail((192, 192))
            out = io.BytesIO()
            im.save(out, "PNG")
    except Exception as e:  # страница вместо картинки, слишком большой или повреждённый файл
        raise Problem("По этой ссылке нет картинки") from e
    return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()


def pick_name(head, host):
    labels = host.removeprefix("www.").split(".")
    # ru.wikipedia.org и web.whatsapp.com называем по основному домену
    brand = labels[-2] if len(labels) > 2 and len(labels[0]) <= 3 else labels[0]
    for key in ("og:site_name", "application-name", "apple-mobile-web-app-title"):
        value = head.meta.get(key, "")
        if 0 < len(value) <= 40:
            return value
    parts = [p.strip() for p in re.split(r"\s[-–—|·•]\s|[|:]\s", head.title) if p.strip()]
    for p in parts:
        if brand.lower() in p.lower().replace(" ", "") and len(p) <= 40:
            return p
    if len(parts) == 1 and len(parts[0]) <= 25:
        return parts[0]
    return brand.capitalize()


def site_info(url):
    """Возвращает {name, icons: [data-URI, ...]}, лучший логотип первым."""
    host = urlsplit(url).hostname or ""
    head, base = Head(), url
    try:
        page, base, charset = fetch(url, MAX_PAGE)
        try:
            text = page.decode(charset or "utf-8", "replace")
        except LookupError:
            text = page.decode("utf-8", "replace")
        head.feed(text)
    except Exception:
        head = Head()  # сайт не отвечает или не пускает программы
    # после перехода на страницу входа (другой домен) её название и значок не подходят
    site = lambda h: ".".join((h or "").split(".")[-2:])
    if site(urlsplit(base).hostname) != site(host):
        head, base = Head(), url

    if head.manifest:
        try:
            murl = urljoin(base, head.manifest)
            data, murl, _ = fetch(murl, MAX_PAGE, 5)
            for i in json.loads(data).get("icons", []):
                m = re.match(r"(\d+)", i.get("sizes", ""))
                if "monochrome" not in i.get("purpose", ""):
                    head.icons.append((int(m[1]) if m else 64, urljoin(murl, i["src"])))
        except Exception:
            pass

    # ближе всего к 180 px: чётко на экране и немного весит
    order = sorted(head.icons, key=lambda i: (i[0] < 48, abs(i[0] - 180)))
    urls = list(dict.fromkeys(urljoin(base, u) for _, u in order))[:6]
    urls.append(urljoin(base, "/favicon.ico"))
    with ThreadPoolExecutor(7) as pool:
        icons = list(dict.fromkeys(i for i in pool.map(load_icon, urls) if i))
    if not icons:
        spare = load_icon("https://www.google.com/s2/favicons?sz=128&domain=" + quote(host))
        icons = [spare] if spare else []
    return {"name": pick_name(head, host), "icons": icons[:5]}
