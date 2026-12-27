"""Погода, курсы и новости из открытых источников. Ключи не нужны."""
import json
import re
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from urllib.parse import urlencode, urljoin, urlsplit

from sites import fetch, site_info
from store import Problem

CURRENCIES = ("USD", "CAD", "UAH")


def text(url, limit=4_000_000):
    data, final, charset = fetch(url, limit, 15)
    try:
        return data.decode(charset or "utf-8", "replace"), final
    except LookupError:
        return data.decode("utf-8", "replace"), final


def ask(url, **q):
    return json.loads(text(url + "?" + urlencode(q))[0])


# --- погода ---
def weather(city, lang="ru"):
    found = ask("https://geocoding-api.open-meteo.com/v1/search", name=city, count=1, language=lang).get("results")
    if not found:
        raise Problem("Город не найден")
    p = found[0]
    where = {"latitude": p["latitude"], "longitude": p["longitude"], "timezone": "auto"}
    f = ask("https://api.open-meteo.com/v1/forecast", **where, forecast_days=7, wind_speed_unit="ms",
            current="temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,weather_code,"
                    "cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
            hourly="temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,"
                   "wind_speed_10m,is_day,visibility,dew_point_2m,pressure_msl,uv_index",
            daily="weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,"
                  "precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,cloud_cover_mean")
    try:
        aqi = ask("https://air-quality-api.open-meteo.com/v1/air-quality", **where, current="european_aqi")
        aqi = aqi["current"]["european_aqi"]
    except (OSError, ValueError, KeyError):
        aqi = None  # без качества воздуха прогноз всё равно полезен
    c, h, d = f["current"], f["hourly"], f["daily"]
    i = h["time"].index(c["time"][:13] + ":00")
    n = lambda v: v or 0
    minutes = lambda t: int(t[11:13]) * 60 + int(t[14:16])
    trend = n(c["pressure_msl"]) - n(h["pressure_msl"][max(0, i - 3)])
    return {
        "city": p["name"],
        "now": {"t": round(c["temperature_2m"]), "f": round(c["apparent_temperature"]), "c": round(n(c["cloud_cover"])),
                "code": c["weather_code"], "mm": n(c["precipitation"]), "n": not c["is_day"],
                "w": round(n(c["wind_speed_10m"])), "g": round(n(c["wind_gusts_10m"])), "dir": n(c["wind_direction_10m"]),
                "hum": round(n(c["relative_humidity_2m"])), "press": round(n(c["pressure_msl"])),
                "trend": 1 if trend > 1 else -1 if trend < -1 else 0, "dew": round(n(h["dew_point_2m"][i])),
                "vis": None if h["visibility"][i] is None else round(h["visibility"][i] / 1000),
                "uv": round(n(h["uv_index"][i])), "aqi": aqi},
        "hs": [{"h": int(h["time"][k][11:13]), "t": round(n(h["temperature_2m"][k])), "c": round(n(h["cloud_cover"][k])),
                "p": round(n(h["precipitation_probability"][k])), "mm": n(h["precipitation"][k]),
                "w": round(n(h["wind_speed_10m"][k])), "n": not h["is_day"][k], "code": h["weather_code"][k]}
               for k in range(i, i + 24)],
        "days": [{"date": d["time"][k], "hi": round(n(d["temperature_2m_max"][k])), "lo": round(n(d["temperature_2m_min"][k])),
                  "c": round(n(d["cloud_cover_mean"][k])), "p": round(n(d["precipitation_probability_max"][k])),
                  "mm": round(n(d["precipitation_sum"][k]), 1), "w": round(n(d["wind_speed_10m_max"][k])),
                  "g": round(n(d["wind_gusts_10m_max"][k])), "uv": round(n(d["uv_index_max"][k])),
                  "code": d["weather_code"][k]} for k in range(len(d["time"]))],
        "up": minutes(d["sunrise"][0]), "dn": minutes(d["sunset"][0])}


# --- курсы: 1 евро в других валютах за 30 дней ---
def rates():
    start = date.today() - timedelta(days=36)
    rows = json.loads(text("https://api.frankfurter.dev/v2/rates?" + urlencode(
        {"base": "EUR", "quotes": ",".join(CURRENCIES), "from": start.isoformat()}))[0])
    by = {c: {} for c in CURRENCIES}
    for r in rows:
        if r["quote"] in by:
            by[r["quote"]][r["date"]] = r["rate"]
    if not all(by.values()):
        raise ValueError("нет курса")
    out = {}
    for c, days in by.items():
        last, line = days[min(days)], []
        for k in range(37):
            last = days.get((start + timedelta(days=k)).isoformat(), last)  # в выходные курс прежний
            line.append(last)
        out[c] = line[-30:]
    return {"date": max(r["date"] for r in rows), "ser": out}


CRYPTO = {"BTC": "XBTUSD", "ETH": "ETHUSD", "SOL": "SOLUSD"}


def crypto():
    """{монета: 30 дневных цен в долларах}, последняя цена текущая. Биржа Kraken, ключ не нужен."""
    since = int(time.time()) - 32 * 86400

    def one(pair):
        d = json.loads(text("https://api.kraken.com/0/public/OHLC?" + urlencode({"pair": pair, "interval": 1440, "since": since}))[0])
        line = [float(day[4]) for day in next(v for k, v in d["result"].items() if k != "last")][-30:]
        return [line[0]] * (30 - len(line)) + line

    with ThreadPoolExecutor(3) as pool:
        return dict(zip(CRYPTO, pool.map(one, CRYPTO.values())))


# --- новости ---
FEEDS = {"v": ("Черногория", "https://www.vijesti.me/rss"),
         "t": ("Украина", "https://tsn.ua/ru/rss/full.rss"),
         "p": ("Украина", "https://www.pravda.com.ua/rus/rss/"),
         "b": ("Мир", "https://feeds.bbci.co.uk/russian/rss.xml"),
         "i": ("Технологии", "https://itc.ua/feed/"),
         "c": ("Админ", "https://www.bleepingcomputer.com/feed/")}
TSN = ["", "/ukrayina", "/svit", "/groshi", "/glamur", "/politika"]


def clean(s):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def web(url, base=""):
    url = urljoin(base, (url or "").strip())
    return re.sub(r"[?&](utm_[^&]*|at_[^&]*)(?=&|$)", "", url) if urlsplit(url).scheme in ("http", "https") else ""


def stamp(s):
    s = (s or "").strip()
    for parse in (parsedate_to_datetime, lambda x: datetime.fromisoformat(x.replace("Z", "+00:00"))):
        try:
            return int(parse(s).timestamp())
        except (ValueError, TypeError, OverflowError, OSError):
            pass
    return 0


def read_feed(url):
    """[(заголовок, ссылка, время)] из RSS или Atom."""
    raw, _, _ = fetch(url, 6_000_000, 15)
    root = ET.fromstring(raw)
    out = []
    for e in root.iter():
        if e.tag.rsplit("}", 1)[-1] not in ("item", "entry"):
            continue
        f = {}
        for x in e:
            name = x.tag.rsplit("}", 1)[-1]
            if name == "link" and x.get("href"):
                if x.get("rel", "alternate") == "alternate":
                    f["link"] = x.get("href")
            else:
                f.setdefault(name, "".join(x.itertext()))
        title, link = clean(f.get("title")), web(f.get("link"), url)
        at = next((t for t in map(stamp, (f.get("pubDate"), f.get("published"), f.get("date"), f.get("updated"))) if t), 0)
        if title and link and at:
            out.append((title, link, at))
    return out


def stems(title):
    return {w[:5] for w in re.findall(r"\w{4,}", title.lower().replace("ё", "е"))}


def same(a, b):
    both = len(a & b)
    return both >= 3 and both / min(len(a), len(b)) >= 0.4


def merge(items):
    """Одинаковые новости разных сайтов в одной теме становятся одной строкой."""
    out = []
    for n in sorted(items, key=lambda n: -n[4]):
        words = stems(n[2])
        for m, w in out:
            if m[0] == n[0] and m[1] != n[1] and n[1] not in m[5] and abs(m[4] - n[4]) < 43200 and same(words, w):
                m[5].append(n[1])
                break
        else:
            out.append((n, words))
    return [n for n, _ in out]


def news(extra=()):
    """extra: свои источники [ключ, имя, адрес, тема, значок, лента]."""
    feeds = dict(FEEDS)
    feeds.update({s[0]: (s[3], s[5]) for s in extra if len(s) > 5 and s[5]})

    def one(k):
        try:
            return [[feeds[k][0], k, t, u, at, []] for t, u, at in read_feed(feeds[k][1])[:40]], None
        except (OSError, ValueError, ET.ParseError):
            return [], k

    with ThreadPoolExecutor(8) as pool:
        got = list(pool.map(one, feeds))
    items = [n for part, _ in got for n in part]
    if not items:
        raise OSError("ни одна лента не ответила")
    return {"items": merge(items), "bad": [k for _, k in got if k]}


MONTHS = {m: i for i, m in enumerate(("januar", "februar", "mart", "april", "maj", "jun", "jul", "avgust",
                                      "septembar", "oktobar", "novembar", "decembar"), 1)}


def popular_vijesti():
    page, base = text("https://www.vijesti.me/najcitanije-vijesti")
    out, today = [], date.today()
    for b in re.split(r'<div class="newsItem', page)[1:]:
        h = re.search(r'<h2><a href="([^"]+)"[^>]*>(.*?)</a>', b, re.S)
        t = re.search(r'class="time">\s*(\d+)\.\s*(\w+)\s+(\d{4})', b)
        k = re.search(r'#icon-comments"></use></svg>\s*(\d+)', b)
        if h and t and "/marketing/" not in h[1] and "/naslovne-strane/" not in h[1] \
                and (int(t[3]), MONTHS.get(t[2].lower()), int(t[1])) == (today.year, today.month, today.day):
            out.append([clean(h[2]), web(h[1], base), int(k[1]) if k else 0])
    return out[:10]


def popular_tsn():
    def one(path):
        try:
            return text("https://tsn.ua/ru" + path)[0]
        except (OSError, ValueError):
            return ""

    if not one(""):
        raise OSError("tsn.ua не ответил")
    found, today = {}, date.today().isoformat()
    with ThreadPoolExecutor(3) as pool:
        for page in pool.map(one, TSN):
            for a in re.findall(r"<article.*?</article>", page, re.S):
                h = re.search(r'c-entry__title[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', a, re.S)
                v = re.search(r"i-icon-eye[^>]*>\s*</i>\s*([\d\s]+)<", a)
                t = re.search(r'<time[^>]*datetime="([^"]+)"', a)
                if h and v and t and t[1][:10] == today:
                    found[web(h[1])] = [clean(h[2]), web(h[1]), int(re.sub(r"\D", "", v[1]) or 0)]
    return sorted(found.values(), key=lambda n: -n[2])[:10]


def popular():
    out, failed = {}, 0
    for k, get in (("v", popular_vijesti), ("t", popular_tsn)):
        try:
            out[k] = get()
        except (OSError, ValueError):
            out[k] = []
            failed += 1
    if failed == 2:
        raise OSError("оба сайта не ответили")
    return out


def find_feed(url):
    """Ищет ленту новостей на сайте: {name, icon, feed}."""
    url = url.strip()
    url = url if re.match(r"https?://", url, re.I) else "https://" + url
    try:
        page, base = text(url, 2_000_000)
    except (OSError, ValueError) as e:
        raise Problem("Сайт не открылся. Проверь адрес") from e
    tries = [url] if re.search(r"<(rss|feed|rdf:RDF)\b", page[:2000]) else []
    for tag in re.findall(r"<link\b[^>]*>", page, re.I):
        if re.search(r"application/(rss|atom)\+xml", tag, re.I):
            h = re.search(r'href=["\']?([^"\'\s>]+)', tag, re.I)
            if h:
                tries.append(urljoin(base, unescape(h[1])))
    root = "{0.scheme}://{0.netloc}".format(urlsplit(base))
    tries += [root + p for p in ("/rss", "/feed/", "/rss.xml", "/feed.xml", "/atom.xml")]
    for t in dict.fromkeys(tries):
        try:
            if read_feed(t):
                info = site_info(root)
                return {"name": info["name"] or urlsplit(root).netloc.removeprefix("www."),
                        "icon": (info["icons"] or [""])[0], "feed": t, "url": root}
        except (OSError, ValueError, ET.ParseError):
            continue
    raise Problem("На этом сайте нет ленты новостей, которую можно читать")
