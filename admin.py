"""Админ: мониторинг, сроки SSL и доменов, сетевые инструменты, подключения RDP и SSH."""
import ctypes
import json
import os
import re
import shutil
import socket
import ssl
import struct
import subprocess
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.parse import urlsplit

import dns.exception
import dns.resolver
import pythoncom
import win32com.client

from sites import UA
from store import Problem

OK, SLOW, DOWN, UNKNOWN = 1, 2, 0, 3  # номера состояний в интерфейсе
HOST = re.compile(r"(?!-)[A-Za-z0-9_](?:[A-Za-z0-9._-]*[A-Za-z0-9_])?")


def split_host(text, port=None):
    """'https://host:8443/path', 'host:22' или 'host' -> (host, port)."""
    text = text.strip()
    if "//" in text:
        text = urlsplit(text).netloc
    text = text.split("/")[0].rsplit("@", 1)[-1]
    host, sep, p = text.partition(":")
    if not host.isascii():
        try:
            host = host.encode("idna").decode()
        except UnicodeError:
            host = ""
    if not HOST.fullmatch(host) or sep and not (p.isdigit() and 0 < int(p) < 65536):
        raise Problem("Проверь адрес")
    return host, int(p) if sep else port


# --- ping через системный ICMP: права администратора не нужны ---
class _Options(ctypes.Structure):
    _fields_ = [("ttl", ctypes.c_ubyte), ("tos", ctypes.c_ubyte), ("flags", ctypes.c_ubyte),
                ("size", ctypes.c_ubyte), ("data", ctypes.c_void_p)]


_ip = ctypes.WinDLL("iphlpapi")
_ip.IcmpCreateFile.restype = ctypes.c_void_p
_ip.IcmpCloseHandle.argtypes = [ctypes.c_void_p]
_ip.IcmpSendEcho.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_char_p, ctypes.c_ushort,
                             ctypes.POINTER(_Options), ctypes.c_void_p, ctypes.c_uint32, ctypes.c_uint32]


def echo(ip, timeout=1500, ttl=128):
    """(кто ответил, мс, дошло ли до цели) или None."""
    h = _ip.IcmpCreateFile()
    try:
        buf = ctypes.create_string_buffer(256)
        n = _ip.IcmpSendEcho(h, struct.unpack("<I", socket.inet_aton(ip))[0], b"yupi" * 8, 32,
                             ctypes.byref(_Options(ttl=ttl)), buf, len(buf), timeout)
        if not n:
            return None
        addr, status, ms = struct.unpack("<III", buf.raw[:12])
        if status not in (0, 11013):  # 11013: закончился TTL, ответил промежуточный узел
            return None
        return socket.inet_ntoa(struct.pack("<I", addr)), ms, status == 0
    finally:
        _ip.IcmpCloseHandle(h)


def resolve(host):
    try:
        return socket.getaddrinfo(host, None, socket.AF_INET)[0][4][0]
    except OSError as e:
        raise Problem("Такой адрес не найден") from e


# --- мониторинг ---
_loose = ssl.create_default_context()  # здесь важно, отвечает ли сайт; сертификат проверяется отдельно
_loose.check_hostname = False
_loose.verify_mode = ssl.CERT_NONE


def probe(kind, address):
    """(состояние, мс)."""
    start = time.perf_counter()
    took = lambda: max(1, round((time.perf_counter() - start) * 1000))
    try:
        if kind == "Сайт":
            req = urllib.request.Request(address, headers={"User-Agent": UA})
            try:
                with urllib.request.urlopen(req, timeout=10, context=_loose) as r:
                    r.read(1)
            except urllib.error.HTTPError as e:
                e.close()
                if e.code >= 500:
                    return DOWN, 0
            ms, slow = took(), 1500
        else:
            host, port = split_host(address)
            if port:
                socket.create_connection((host, port), 5).close()
                ms, slow = took(), 1000
            else:
                ip = resolve(host)
                got = echo(ip) or echo(ip)
                if not got or not got[2]:
                    return DOWN, 0
                ms, slow = max(1, got[1]), 300
        return (SLOW if ms > slow else OK), ms
    except (OSError, ValueError, Problem):
        return DOWN, 0
    except Exception:  # сервер ответил не по правилам HTTP
        return DOWN, 0


def online():
    for ip in ("1.1.1.1", "8.8.8.8"):
        try:
            socket.create_connection((ip, 443), 3).close()
            return True
        except OSError:
            pass
    return False


class Monitor:
    def __init__(self, store, tell, once):
        self.store, self.tell, self.once = store, tell, once
        self.state, self.wake = {}, threading.Event()  # {вид|адрес: {st, ms, fails, beats}}
        self.expiry, self.checked = self.store.cached("expiry")[0] or {}, 0

    def snapshot(self):
        return {"hosts": {k: {"st": s["st"], "ms": s["ms"], "beats": s["beats"]} for k, s in self.state.items()},
                "expiry": list(self.expiry.values())}

    def check(self):
        hosts = self.store.value("hosts", [])
        keys = {f"{h[2]}|{h[1]}": h for h in hosts}
        self.state = {k: s for k, s in self.state.items() if k in keys}
        if not keys:
            return
        with ThreadPoolExecutor(16) as pool:
            got = dict(zip(keys, pool.map(lambda h: probe(h[2], h[1]), keys.values())))
        if all(st == DOWN for st, _ in got.values()) and not online():
            return  # пропала сеть на этом компьютере: серверы тут ни при чём
        down = []
        for k, (st, ms) in got.items():
            s = self.state.setdefault(k, {"fails": 0, "beats": []})
            s["fails"] = s["fails"] + 1 if st == DOWN else 0
            s.update(st=st, ms=ms, beats=(s["beats"] + [st])[-24:])
            if s["fails"] == 2:
                down.append(keys[k][0])
        self.tell("monitored", self.snapshot())
        if down:
            self.tell("hostsDown", down)

    def check_expiry(self):
        """Сертификаты и домены сайтов из мониторинга, два раза в сутки."""
        want = {}
        for h in self.store.value("hosts", []):
            if h[2] == "Сайт":
                try:
                    host, port = split_host(h[1], 443)
                except Problem:
                    continue
                if h[1].lower().startswith("https"):
                    want[f"SSL|{host}:{port}"] = (cert_until, host, port)
                want[f"Домен|{host}"] = (domain_until, host, None)
        now, new = time.time(), {}
        old = {k: v for k, v in self.expiry.items()
               if k in want and now - v["at"] < (43200 if v["until"] else 3600)}

        def one(k):
            fn, host, port = want[k]
            try:
                name, until = fn(host, port) if port else fn(host)
            except Exception:
                name, until = host, None
            prev = self.expiry.get(k)
            if until is None and prev:
                until = prev["until"]
            return {"name": name, "kind": k.split("|")[0], "until": until, "at": now}

        todo = [k for k in want if k not in old]
        with ThreadPoolExecutor(6) as pool:
            new = dict(zip(todo, pool.map(one, todo)))
        changed = bool(new) or set(self.expiry) != set(old)
        self.expiry = {**old, **new}
        if changed:
            self.store.cache("expiry", self.expiry)
            self.tell("monitored", self.snapshot())
        self.remind_expiry()

    def remind_expiry(self):
        soon, seen = [], set()
        for x in self.expiry.values():
            if not x["until"] or (x["kind"], x["name"]) in seen:
                continue
            seen.add((x["kind"], x["name"]))
            left = (x["until"] - time.time()) / 86400
            step = 7 if left <= 7 else 30 if left <= 30 else None
            if step:
                soon.append((f"x|{x['kind']}|{x['name']}|{x['until']}|{step}",
                             {"name": x["name"], "kind": x["kind"], "until": x["until"]}))
        if soon:
            self.once(soon, lambda items: self.tell("expiring", items))

    def run(self, stop):
        stop.wait(4)
        while not stop.is_set():
            self.wake.clear()
            for step in (self.check, self.check_expiry):
                try:
                    step()
                except Exception:
                    pass  # одна неудачная проверка не должна остановить мониторинг
            for _ in range(60):
                if self.wake.is_set() or stop.wait(1):
                    break


# --- сроки ---
def cert_until(host, port=443):
    with socket.create_connection((host, port), 8) as s, _loose.wrap_socket(s, server_hostname=host) as t:
        der = t.getpeercert(True)
    # срок действия внутри сертификата: две даты подряд, нужна вторая
    m = re.search(rb"\x30[\x1e\x20\x22](?:\x17\x0d|\x18\x0f)\d+Z(?:\x17\x0d|\x18\x0f)(\d+)Z", der)
    end = m[1].decode()
    if len(end) == 12:
        end = ("19" if end[:2] >= "50" else "20") + end
    return host, int(datetime.strptime(end, "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc).timestamp())


def candidates(host):
    parts = host.lower().rstrip(".").split(".")
    if len(parts) < 2 or parts[-1].isdigit() or parts[-1] in ("local", "lan", "internal", "home", "test"):
        return []
    first = 3 if len(parts[-1]) == 2 and parts[-2] in ("co", "com", "org", "net", "gov", "edu", "ac") else 2
    return [".".join(parts[-n:]) for n in range(first, min(len(parts), 3) + 1)]


def rdap(name):
    req = urllib.request.Request(f"https://rdap.org/domain/{name}", headers={"Accept": "application/rdap+json", "User-Agent": UA})
    with urllib.request.urlopen(req, timeout=10) as r:
        d = json.loads(r.read(500_000))
    dates = {e.get("eventAction"): e.get("eventDate", "") for e in d.get("events", [])}
    who = ""
    for e in d.get("entities", []):
        if "registrar" in e.get("roles", []):
            for f in (e.get("vcardArray") or [0, []])[1]:
                if f[0] == "fn":
                    who = f[3]
    return {"until": parse_date(dates.get("expiration", "")), "since": parse_date(dates.get("registration", "")),
            "who": who, "ns": [n.get("ldhName", "").lower() for n in d.get("nameservers", [])]}


def whois_raw(server, query):
    with socket.create_connection((server, 43), 8) as s:
        s.sendall(query.encode() + b"\r\n")
        out = b""
        while len(out) < 200_000 and (part := s.recv(8192)):
            out += part
    return out.decode("utf-8", "replace")


def whois43(name):
    ref = re.search(r"(?im)^whois:\s*(\S+)", whois_raw("whois.iana.org", name.rsplit(".", 1)[-1]))
    if not ref:
        raise ValueError("нет сервера whois")
    text = whois_raw(ref[1], name)

    def field(names):
        m = re.search(rf"(?im)^\W*(?:{names})[ .]*:[ \t]*(\S.*)$", text)
        return m[1].strip() if m else ""

    return {"until": parse_date(field(r"[\w ]*expir\w*(?: date| on| time)?|paid-till|renewal date")),
            "since": parse_date(field(r"creat\w*(?: date| on)?|registration date|registered(?: on)?")),
            "who": field("registrar(?: name)?"), "ns": [n.lower() for n in re.findall(r"(?im)^\W*(?:name server|dns|nserver)[ .]*:\s*([\w.-]+)", text)]}


def parse_date(s):
    s = s.strip()
    for size, fmt in ((19, "%Y-%m-%dT%H:%M:%S"), (19, "%Y-%m-%d %H:%M:%S"), (10, "%Y-%m-%d"), (19, "%d.%m.%Y %H:%M:%S"),
                      (10, "%d.%m.%Y"), (11, "%d-%b-%Y"), (10, "%Y.%m.%d"), (10, "%Y/%m/%d"), (10, "%d/%m/%Y")):
        try:
            return int(datetime.strptime(s[:size], fmt).replace(tzinfo=timezone.utc).timestamp())
        except ValueError:
            pass
    return None


def domain_info(host):
    """(домен, сведения): сначала RDAP, затем обычный whois."""
    best = None
    for name in candidates(host):
        for ask in (rdap, whois43):
            try:
                d = ask(name)
            except (OSError, ValueError, KeyError, IndexError, TypeError):
                continue
            if d["until"]:
                return name, d
            if d["who"] or d["ns"]:
                best = best or (name, d)
    if best:
        return best
    raise Problem("О домене нет открытых сведений")


def domain_until(host):
    name, d = domain_info(host)
    return name, d["until"]


# --- сетевые инструменты: ответ готовым текстом ---
def t_ping(text):
    host, _ = split_host(text)
    ip, out, ms = resolve(host), [], []
    for n in range(4):
        if n:
            time.sleep(0.3)
        got = echo(ip)
        ok = got and got[2]
        out.append(f"Ответ от {ip}: {max(1, got[1])} мс" if ok else "Нет ответа")
        if ok:
            ms.append(max(1, got[1]))
    lost = 4 - len(ms)
    end = "Узел не отвечает на ping" if not ms else \
        (f"Потеряно: {lost} из 4" if lost else "Потерь нет") + f", в среднем {round(sum(ms) / len(ms))} мс"
    return "\n".join(out) + "\n\n" + end


def t_trace(text):
    ip = resolve(split_host(text)[0])
    with ThreadPoolExecutor(30) as pool:  # все шаги сразу, иначе ждать пришлось бы до минуты
        got = list(pool.map(lambda ttl: echo(ip, 2000, ttl) or echo(ip, 2000, ttl), range(1, 31)))
    out = []
    for n, g in enumerate(got, 1):
        out.append(f"{n:<4}" + (f"{max(1, g[1])} мс".ljust(9) + g[0] if g else "*        нет ответа"))
        if g and g[2]:
            return "\n".join(out)
    while out and out[-1].endswith("нет ответа"):
        out.pop()
    return "\n".join(out + ["", "Дальше ответов нет"])


def t_dns(text):
    host, _ = split_host(text)
    r = dns.resolver.Resolver()
    r.lifetime = 5

    def one(kind):
        try:
            return [f"{kind:<7}{x.to_text()}" for x in r.resolve(host, kind)]
        except dns.resolver.NXDOMAIN as e:
            raise Problem("Такой адрес не найден") from e
        except dns.exception.DNSException:
            return []

    with ThreadPoolExecutor(6) as pool:
        out = [line for part in pool.map(one, ("A", "AAAA", "CNAME", "MX", "NS", "TXT")) for line in part]
    if not out:
        raise Problem("Записей не нашлось")
    return "\n".join(out)


def t_port(text):
    host, port = split_host(text)
    ip = resolve(host)

    def one(p):
        try:
            socket.create_connection((ip, p), 3).close()
            return f"{p:<6}открыт"
        except OSError:
            return f"{p:<6}закрыт"

    with ThreadPoolExecutor(4) as pool:
        return "\n".join(pool.map(one, [port] if port else [22, 80, 443, 3389]))


def t_whois(text):
    name, d = domain_info(split_host(text)[0])
    day = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime("%d.%m.%Y")
    rows = [("Домен", name), ("Регистратор", d["who"]), ("Создан", d["since"] and day(d["since"])),
            ("До", d["until"] and day(d["until"])), ("Серверы", ", ".join(d["ns"]))]
    return "\n".join(f"{(k + ':'):<13}{v}" for k, v in rows if v)


def t_ip(_):
    pythoncom.CoInitialize()
    try:
        cards = win32com.client.GetObject("winmgmts:").ExecQuery(
            "select IPAddress, DefaultIPGateway, DNSServerSearchOrder from Win32_NetworkAdapterConfiguration where IPEnabled=true")
        cards = [(c.IPAddress or (), c.DefaultIPGateway or (), c.DNSServerSearchOrder or ()) for c in cards]
    finally:
        pythoncom.CoUninitialize()
    v4 = lambda a: ", ".join(x for x in a if ":" not in x)
    try:
        with urllib.request.urlopen(urllib.request.Request("https://api.ipify.org", headers={"User-Agent": UA}), timeout=6) as r:
            ext = r.read(60).decode()
    except (OSError, ValueError):
        ext = "нет интернета"
    main = next((c for c in cards if v4(c[1])), cards[0] if cards else ((), (), ()))
    return "\n".join(f"{(k + ':'):<11}{v or '—'}" for k, v in
                     (("Внешний", ext), ("Локальный", v4(main[0])), ("Шлюз", v4(main[1])), ("DNS", v4(main[2]))))


TOOLS = {"ping": t_ping, "trace": t_trace, "dns": t_dns, "port": t_port, "whois": t_whois, "ip": t_ip}


# --- подключения ---
def connect(kind, target):
    """Открывает RDP или SSH в программе Windows. Пароль спросит она сама."""
    user = target.strip().rpartition("@")[0]
    host, port = split_host(target)
    if user and not re.fullmatch(r"(?!-)[\w.\\-]+", user):
        raise Problem("Проверь имя пользователя")
    if kind == "RDP":
        cmd = [os.path.join(os.environ["WINDIR"], "System32", "mstsc.exe"), f"/v:{host}" + (f":{port}" if port else "")]
        flags = 0
    else:
        exe = shutil.which("ssh.exe", path=os.path.join(os.environ["WINDIR"], "System32", "OpenSSH")) or shutil.which("ssh.exe")
        if not exe:
            raise Problem("В Windows не установлен клиент OpenSSH")
        cmd = [exe] + (["-p", str(port)] if port else []) + [f"{user}@{host}" if user else host]
        flags = subprocess.CREATE_NEW_CONSOLE
        wt = shutil.which("wt.exe")
        if wt:
            cmd, flags = [wt] + cmd, 0
    try:
        subprocess.Popen(cmd, creationflags=flags, close_fds=True)
    except OSError as e:
        raise Problem("Не удалось открыть подключение") from e
