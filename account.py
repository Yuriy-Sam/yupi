"""Google: вход через браузер, календарь и файл Yupi в скрытой папке Google Drive."""
import base64
import hashlib
import json
import os
import secrets
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from html import escape
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, quote, urlencode, urlsplit

import pywintypes
import win32cred

from store import Problem

CALENDAR = "https://www.googleapis.com/auth/calendar.events"
DRIVE = "https://www.googleapis.com/auth/drive.appdata"  # только своя скрытая папка, остальной Drive не виден
EVENTS = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
FILES = "https://www.googleapis.com/drive/v3/files"
UPLOAD = "https://www.googleapis.com/upload/drive/v3/files"
FILE = "yupi.json"
PLACE = "Yupi Google"  # под каким именем вход лежит в Windows


class Expired(Problem):
    """Google больше не принимает сохранённый вход."""


def http(method, url, data=None, headers=None, timeout=20):
    """(код, тело). Ошибки сети остаются OSError."""
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        with e:
            return e.code, e.read()


def open_private(url):
    """Приватное окно Edge: аккаунт Google не остаётся в браузере. Нет Edge: обычный браузер."""
    try:
        os.startfile("msedge.exe", arguments=f'--inprivate "{url}"')
    except OSError:
        webbrowser.open(url)


class Vault:
    """Диспетчер учётных данных Windows: вход хранится там, а не в базе и не в копиях."""

    def __init__(self, target=""):
        self.target = target or PLACE

    def load(self):
        try:
            return json.loads(win32cred.CredRead(self.target, win32cred.CRED_TYPE_GENERIC)["CredentialBlob"].decode("utf-16-le"))
        except (pywintypes.error, ValueError):
            return None

    def save(self, value):
        win32cred.CredWrite({"Type": win32cred.CRED_TYPE_GENERIC, "TargetName": self.target, "UserName": "Yupi",
                             "CredentialBlob": json.dumps(value), "Persist": win32cred.CRED_PERSIST_LOCAL_MACHINE}, 0)

    def clear(self):
        try:
            win32cred.CredDelete(self.target, win32cred.CRED_TYPE_GENERIC, 0)
        except pywintypes.error:
            pass


class Google:
    _cancel = None  # ожидание входа одно на всю программу

    def __init__(self, folder, vault=None, scopes=(CALENDAR, DRIVE)):
        self.folder, self.vault, self.scopes = folder, vault or Vault(), scopes
        self.saved = self.vault.load()  # {refresh, email, scope}
        self.expired, self._access, self._until = False, "", 0
        self._lock = threading.Lock()

    # --- вход ---
    def client(self):
        for p in [self.folder / "google.json", *sorted(self.folder.glob("client_secret*.json"))]:
            try:
                c = json.loads(p.read_text("utf-8"))["installed"]
                return c["client_id"], c["client_secret"]
            except (OSError, ValueError, KeyError, TypeError):
                continue
        raise Problem("Нет файла ключа Google в папке Yupi")

    def status(self):
        return {"email": self.saved["email"] if self.saved else "", "expired": self.expired}

    def login(self, page, wait=300, accept=lambda email: None, hint=""):
        """Открывает браузер и ждёт ответа Google. page: (заголовок, текст) страницы после входа.
        accept(email) может отказаться от аккаунта исключением Problem."""
        cid, secret = self.client()
        if Google._cancel:
            Google._cancel.set()  # предыдущая попытка брошена, начинаем заново
        stop = Google._cancel = threading.Event()
        state, verifier, got = secrets.token_urlsafe(24), secrets.token_urlsafe(64), {}

        class Answer(BaseHTTPRequestHandler):
            def do_GET(self):
                q = {k: v[0] for k, v in parse_qs(urlsplit(self.path).query).items()}
                mine = secrets.compare_digest(q.get("state", ""), state)
                if mine:
                    got.update(q)
                self.send_response(200 if mine else 404)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                if mine:
                    self.wfile.write(f"<!doctype html><meta charset=utf-8><title>Yupi</title><body style='font:18px Segoe UI;"
                                     f"background:#f1ebe0;display:grid;place-content:center;height:90vh;text-align:center'>"
                                     f"<h1>{escape(page[0])}</h1><p>{escape(page[1])}</p>".encode())

            def log_message(self, *_):
                pass

        with HTTPServer(("127.0.0.1", 0), Answer) as server:
            server.timeout = 0.5
            back = f"http://127.0.0.1:{server.server_port}"
            challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
            open_private("https://accounts.google.com/o/oauth2/v2/auth?" + urlencode({
                "client_id": cid, "redirect_uri": back, "response_type": "code", "state": state,
                "scope": " ".join(("openid", "email", *self.scopes)), "code_challenge": challenge, "code_challenge_method": "S256",
                "access_type": "offline", "prompt": "consent" if hint else "consent select_account",
                **({"login_hint": hint} if hint else {})}))
            end = time.monotonic() + wait
            while not got and not stop.is_set() and time.monotonic() < end:
                server.handle_request()
        if "code" not in got:
            raise Problem("Вход отменён")
        code, body = http("POST", "https://oauth2.googleapis.com/token", urlencode({
            "client_id": cid, "client_secret": secret, "code": got["code"], "code_verifier": verifier,
            "redirect_uri": back, "grant_type": "authorization_code"}).encode())
        if code != 200:
            raise Problem("Google не принял вход. Попробуй ещё раз")
        t = json.loads(body)
        if not set(self.scopes) <= set(t.get("scope", "").split()):
            raise Problem("Войди снова и отметь все галочки доступа")
        part = t["id_token"].split(".")[1]
        email = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))).get("email", "")
        accept(email)
        with self._lock:
            self.saved = {"refresh": t["refresh_token"], "email": email}
            self.vault.save(self.saved)
            self._access, self._until, self.expired = t["access_token"], time.time() + t["expires_in"] - 60, False
        return email

    def take(self, new):
        """Забирает вход, полученный другим объектом."""
        with self._lock:
            self.vault.save(new.saved)
            self.saved, self._access, self._until, self.expired = new.saved, new._access, new._until, False

    def logout(self):
        with self._lock:
            self.vault.clear()
            self.saved, self._access, self._until, self.expired = None, "", 0, False

    def _token(self):
        with self._lock:
            if not self.saved or self.expired:
                raise Expired("Вход устарел, войди снова")
            if time.time() > self._until:
                cid, secret = self.client()
                code, body = http("POST", "https://oauth2.googleapis.com/token", urlencode({
                    "client_id": cid, "client_secret": secret, "refresh_token": self.saved["refresh"],
                    "grant_type": "refresh_token"}).encode())
                if code in (400, 401):
                    self.expired = b"invalid_grant" in body
                    raise Expired("Вход устарел, войди снова") if self.expired else Problem("Google не принял ключ приложения")
                if code != 200:
                    raise OSError(f"Google ответил {code}")
                t = json.loads(body)
                self._access, self._until = t["access_token"], time.time() + t["expires_in"] - 60
            return self._access

    def api(self, method, url, body=None, kind="application/json", ok=()):
        data = body if isinstance(body, bytes) or body is None else json.dumps(body).encode()
        for again in (True, False):
            headers = {"Authorization": "Bearer " + self._token()}
            if data is not None:
                headers["Content-Type"] = kind
            code, out = http(method, url, data, headers)
            if code == 401 and again:
                self._until = 0
                continue
            break
        if code < 300:
            return out
        if code in ok:
            return None
        if b"accessNotConfigured" in out or b"SERVICE_DISABLED" in out:
            raise Problem("Включи Google Calendar API и Google Drive API в консоли Google")
        if code == 403 and b"insufficient" in out.lower():
            raise Problem("Войди снова и отметь все галочки доступа")
        if code in (403, 404):
            raise Problem("Google не разрешил это изменение")
        raise OSError(f"Google ответил {code}")

    # --- календарь ---
    def events(self):
        now = datetime.now().astimezone()
        q = {"singleEvents": "true", "orderBy": "startTime", "maxResults": 2500,
             "timeMin": (now - timedelta(days=92)).isoformat(), "timeMax": (now + timedelta(days=400)).isoformat(),
             "fields": "nextPageToken,defaultReminders,items(id,status,summary,location,hangoutLink,htmlLink,start,end,"
                       "reminders,attendees(self,responseStatus))"}
        out = []
        while True:
            d = json.loads(self.api("GET", EVENTS + "?" + urlencode(q)))
            for e in d.get("items", []):
                out += to_items(e, d.get("defaultReminders", []))
            if not d.get("nextPageToken"):
                return out
            q["pageToken"] = d["nextPageToken"]

    def save_event(self, new, old=None):
        """old: событие до правки; отправляются только изменённые поля."""
        day = datetime.fromisoformat(new["k"])
        when = lambda m: {"dateTime": (day + timedelta(minutes=m)).astimezone().isoformat()}
        body = {}
        if not old or old["t"] != new["t"]:
            body["summary"] = new["t"]
        if not old or [old[x] for x in "kse"] != [new[x] for x in "kse"]:
            body["start"], body["end"] = when(new["s"]), when(new["e"])
        if (old or {}).get("l", "") != new.get("l", ""):
            body["location"] = new.get("l", "")
        r = new.get("r", "10")
        if not old or old.get("r", "") != r:
            body["reminders"] = {"useDefault": False, "overrides": [{"method": "popup", "minutes": int(r)}] if r else []}
        if old:
            if body:
                self.api("PATCH", f"{EVENTS}/{quote(old['id'][1:])}", body)
        else:  # свой номер события: повтор после обрыва связи не создаст второе такое же
            body["id"] = "e" + hashlib.sha1(f"{new['id']}|{new['k']}|{new['t']}".encode()).hexdigest()
            self.api("POST", EVENTS, body, ok=(409,))

    def delete_event(self, event_id):
        self.api("DELETE", f"{EVENTS}/{quote(event_id[1:])}", ok=(404, 410))

    # --- файл в Drive ---
    def _find(self):
        q = {"spaces": "appDataFolder", "q": f"name='{FILE}' and trashed=false", "orderBy": "createdTime",
             "fields": "files(id,headRevisionId)"}
        found = json.loads(self.api("GET", FILES + "?" + urlencode(q)))["files"]
        return (found[0]["id"], found[0].get("headRevisionId")) if found else (None, None)

    def read_file(self):
        """(метка версии, данные или None)."""
        mark = self._find()
        return mark, json.loads(self.api("GET", f"{FILES}/{mark[0]}?alt=media")) if mark[0] else None

    def write_file(self, mark, value):
        """Записывает, если файл не изменился после чтения. False: пора прочитать заново."""
        if self._find() != mark:
            return False
        data = json.dumps(value, ensure_ascii=False).encode()
        if mark[0]:
            self.api("PATCH", f"{UPLOAD}/{mark[0]}?uploadType=media", data)
        else:
            line = secrets.token_hex(16)
            meta = json.dumps({"name": FILE, "parents": ["appDataFolder"]})
            body = (f"--{line}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n--{line}\r\n"
                    f"Content-Type: application/json\r\n\r\n").encode() + data + f"\r\n--{line}--".encode()
            self.api("POST", f"{UPLOAD}?uploadType=multipart", body, f"multipart/related; boundary={line}")
        return True


class Accounts:
    """Главный аккаунт (календарь и синхронизация) и дополнительные, от которых нужен только календарь."""
    def __init__(self, folder, vault=Vault):
        self.folder, self.vault, self.prefix = folder, vault, PLACE + ": "
        self.main, self.extra = Google(folder, vault()), {}
        for target in self._targets():
            g = Google(folder, vault(target), (CALENDAR,))
            if g.saved:
                self.extra[g.saved["email"]] = g

    def _targets(self):
        try:
            return [c["TargetName"] for c in win32cred.CredEnumerate(self.prefix + "*", 0)]
        except pywintypes.error:  # дополнительных аккаунтов нет
            return []

    def all(self):
        """{почта: аккаунт}, главный первым. Порядок постоянный: от него зависят цвета."""
        return {**({self.main.saved["email"]: self.main} if self.main.saved else {}), **dict(sorted(self.extra.items()))}

    def ask_main(self, page, other=False):
        """Вход в главный аккаунт. Прежний работает, пока новый не передан в set_main.
        other: предложить выбор аккаунта, а не повторный вход в прежний."""
        g = Google(self.folder, _Nowhere())
        g.login(page, hint=self.main.saved["email"] if self.main.saved and not other else "")
        return g

    def set_main(self, new):
        """Делает вход главным. True, если аккаунт сменился."""
        email, old = new.saved["email"], self.main.saved
        self.main.take(new)
        if email in self.extra:
            self.remove(email)
        return not old or old["email"] != email

    def add(self, page, email=""):
        """Добавляет аккаунт. email: повторный вход в уже добавленный."""
        def accept(got):
            if self.main.saved and got == self.main.saved["email"] or got in self.extra and got != email:
                raise Problem("Этот аккаунт уже добавлен")

        g = Google(self.folder, _Nowhere(), (CALENDAR,))
        got = g.login(page, accept=accept, hint=email)
        g.vault = self.vault(self.prefix + got)
        g.vault.save(g.saved)
        self.extra[got] = g
        return got

    def remove(self, email):
        self.extra.pop(email).logout()

    def pick(self, email):
        g = self.all().get(email) if email else self.main
        if not g:
            raise Problem("Этот аккаунт отключён")
        return g

    def status(self, errors=None):
        return [{"email": e, "main": g is self.main, "expired": g.expired, "error": (errors or {}).get(e, "")}
                for e, g in self.all().items()]

    def events(self, old):
        """(события, ошибки). Если аккаунт не ответил, остаются его прежние события."""
        errors = {}

        def one(item):
            email, g = item
            try:
                return [{**x, "a": email} for x in g.events()]
            except Problem as e:
                errors[email] = str(e)
            except Exception:
                errors[email] = "off"
            return [{**x, "a": email} for x in old if x.get("a", email if g is self.main else None) == email]

        out, seen = [], set()
        with ThreadPoolExecutor(4) as pool:
            for part in pool.map(one, self.all().items()):
                ids = {x["id"] for x in part}
                out += [x for x in part if x["id"] not in seen]  # общая встреча приходит в каждый аккаунт
                seen |= ids
        return out, errors


class _Nowhere:
    """Пока почта неизвестна, вход хранить негде."""
    load = save = clear = lambda *_: None


def to_items(e, default):
    """Событие Google -> записи Yupi по дням."""
    if e.get("status") == "cancelled" or any(a.get("self") and a.get("responseStatus") == "declined" for a in e.get("attendees", [])):
        return []
    base = {"id": "g" + e["id"], "t": e.get("summary", ""), "c": "g", "l": e.get("location") or e.get("hangoutLink", ""),
            "url": e.get("htmlLink", "")}
    if "date" in e["start"]:
        a, b = date.fromisoformat(e["start"]["date"]), date.fromisoformat(e["end"]["date"])
        return [{**base, "k": (a + timedelta(days=n)).isoformat(), "s": 0, "e": 1440, "r": "", "all": True}
                for n in range(min(max(1, (b - a).days), 120))]
    a, b = (datetime.fromisoformat(e[x]["dateTime"]).astimezone() for x in ("start", "end"))
    rem = e.get("reminders", {})
    pops = [r["minutes"] for r in (default if rem.get("useDefault") else rem.get("overrides", [])) if r.get("method") == "popup"]
    base["r"] = str(max(pops)) if pops else ""
    out, day = [], a.date()
    last = b.date() if b.hour or b.minute or b <= a else b.date() - timedelta(days=1)
    while day <= last and len(out) < 120:
        s = a.hour * 60 + a.minute if day == a.date() else 0
        end = b.hour * 60 + b.minute if day == b.date() else 1440
        out.append({**base, "k": day.isoformat(), "s": s, "e": max(end, s + 1), **({"r": ""} if out else {})})
        day += timedelta(days=1)
    if len(out) > 1:
        for i in out:
            i["multi"] = True
    return out
