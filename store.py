"""Данные Yupi: база yupi.db, заметки файлами .md, копии в ZIP."""
import hashlib
import json
import os
import re
import sqlite3
import threading
import time
import uuid
import zipfile
from contextlib import contextmanager
from pathlib import Path

LOCK = threading.RLock()
SCHEMA = """
create table if not exists kv(key text primary key, value text not null, changed real not null);
create table if not exists note(id text primary key, file text not null unique, hash text not null, pos integer not null);
create table if not exists cache(key text primary key, value text not null, at real not null);
"""


class Problem(Exception):
    """Ошибка с понятным текстом для пользователя."""


def dumps(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"))


def digest(s):
    return hashlib.sha256(s.encode("utf-8", "surrogatepass")).hexdigest()


def note_text(title, body):
    return f"# {title}\n\n{body}"


def note_parse(text, stem):
    m = re.match(r"# ?([^\n]*)(?:\n\n?|$)(.*)", text, re.S)
    return (m[1].strip(), m[2]) if m else (stem, text)


def file_name(title):
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]', " ", title)
    s = re.sub(r"\s+", " ", s).strip(" .")[:60].strip(" .") or "Без названия"
    return "_" + s if re.fullmatch(r"(?i)(con|prn|aux|nul|com\d|lpt\d)(\..*)?", s) else s


class Store:
    def __init__(self, folder, notes):
        self.folder, self.notes = Path(folder), Path(notes)
        self.folder.mkdir(parents=True, exist_ok=True)
        self.path = self.folder / "yupi.db"
        self._open = None
        with self.db() as c:
            c.executescript(SCHEMA)

    @contextmanager
    def db(self):
        """Одно соединение на операцию; вложенный вызов работает в той же транзакции."""
        with LOCK:
            if self._open:
                yield self._open
                return
            c = self._open = sqlite3.connect(self.path, timeout=10, check_same_thread=False)
            try:
                with c:
                    yield c
            finally:
                self._open = None
                c.close()

    # настройки, сайты, дела: ключ и готовая строка JSON
    def load(self):
        with self.db() as c:
            data = dict(c.execute("select key, value from kv"))
        fresh = not data
        notes = self.read_notes()
        if notes or not fresh:
            data["notes"] = dumps(notes)
        return {"fresh": fresh, "data": data}

    def save(self, items):
        now = time.time()
        for v in items.values():
            json.loads(v)  # в базу попадает только целый JSON
        with self.db() as c:
            for k, v in items.items():
                if k == "notes":
                    self.write_notes(json.loads(v))
                else:
                    c.execute("insert into kv values(?,?,?) on conflict(key) do update set "
                              "value=excluded.value, changed=excluded.changed", (k, v, now))

    def value(self, key, default=None):
        with self.db() as c:
            r = c.execute("select value from kv where key=?", (key,)).fetchone()
        return json.loads(r[0]) if r else default

    def cached(self, key):
        with self.db() as c:
            r = c.execute("select value, at from cache where key=?", (key,)).fetchone()
        return (json.loads(r[0]), r[1]) if r else (None, 0)

    def cached_all(self, prefix):
        with self.db() as c:
            rows = c.execute("select key, value from cache where substr(key,1,?)=?", (len(prefix), prefix)).fetchall()
        return {k[len(prefix):]: json.loads(v) for k, v in rows}

    def cache(self, key, value):
        with self.db() as c:
            c.execute("insert or replace into cache values(?,?,?)", (key, dumps(value), time.time()))

    # заметки
    def _read(self, name):
        try:
            return (self.notes / name).read_text("utf-8-sig", "replace")
        except OSError:
            return None

    def _write(self, name, text):
        self.notes.mkdir(parents=True, exist_ok=True)
        tmp = self.notes / f".{uuid.uuid4().hex}.tmp"
        with open(tmp, "w", encoding="utf-8", errors="replace", newline="\n") as f:
            f.write(text)
        os.replace(tmp, self.notes / name)

    def _free(self, title, busy):
        base = file_name(title)
        for n in range(1, 10000):
            name = f"{base}.md" if n == 1 else f"{base} ({n}).md"
            if name.lower() not in busy and not (self.notes / name).exists():
                return name
        raise Problem("Слишком много заметок с одним названием")

    def read_notes(self):
        """[[название, текст, id]]: свои по порядку, новые файлы из папки сверху."""
        with self.db() as c:
            known = {f: (i, p) for i, f, p in c.execute("select id, file, pos from note")}
            found = sorted(self.notes.glob("*.md")) if self.notes.is_dir() else []
            out = []
            for p in found:
                text = self._read(p.name)
                if text is None:
                    continue
                i, pos = known.get(p.name) or (uuid.uuid4().hex, -1)
                c.execute("insert or replace into note values(?,?,?,?)", (i, p.name, digest(text), pos))
                out.append((pos, [*note_parse(text, p.stem), i]))
            have = {p.name for p in found}
            c.executemany("delete from note where file=?", [(f,) for f in known if f not in have])
        return [n for _, n in sorted(out, key=lambda x: x[0])]

    def notes_time(self):
        return max((p.stat().st_mtime for p in self.notes.glob("*.md")), default=0) if self.notes.is_dir() else 0

    # Отключено: кнопка «Выйти» теперь только закрывает программу, данные остаются.
    # def wipe(self):
    #     """Убирает данные с этого компьютера: базу, свои заметки и сохранённые копии."""
    #     with self.db() as c:
    #         for (name,) in c.execute("select file from note").fetchall():
    #             (self.notes / name).unlink(missing_ok=True)
    #         for table in ("kv", "note", "cache"):
    #             c.execute(f"delete from {table}")
    #     for p in (self.folder / "copies").glob("*.zip"):
    #         p.unlink(missing_ok=True)

    def write_notes(self, notes):
        with self.db() as c:
            known = {i: (f, h) for i, f, h in c.execute("select id, file, hash from note")}
            busy = {f.lower() for f, _ in known.values()}
            for pos, (title, body, i) in enumerate(notes):
                text = note_text(title, body)
                name, old = known.pop(i, (None, None))
                disk = self._read(name) if name else None
                if disk is not None and note_parse(disk, Path(name).stem) == (title.strip(), body):
                    c.execute("update note set pos=?, hash=? where id=?", (pos, digest(disk), i))
                    continue
                if disk is not None and digest(disk) != old:
                    name = None  # файл правили снаружи: его не трогаем, свою версию кладём рядом
                    c.execute("delete from note where id=?", (i,))
                if name is None:
                    name = self._free(title, busy)
                elif not re.fullmatch(re.escape(file_name(title)) + r"( \(\d+\))?\.md", name):
                    new = self._free(title, busy)
                    if disk is not None:
                        os.replace(self.notes / name, self.notes / new)
                    name = new
                busy.add(name.lower())
                self._write(name, text)
                c.execute("insert or replace into note values(?,?,?,?)", (i, name, digest(text), pos))
            for i, (name, old) in known.items():  # удалённые в Yupi: текст уже лежит в корзине
                disk = self._read(name)
                if disk is not None and digest(disk) == old:
                    (self.notes / name).unlink(missing_ok=True)
                c.execute("delete from note where id=?", (i,))

    # копии
    def backup(self, target):
        target = Path(target)
        tmp = self.folder / f"copy-{uuid.uuid4().hex}.db"
        part = target.with_name(target.name + ".part")
        try:
            with self.db() as c:
                d = sqlite3.connect(tmp)
                try:
                    c.backup(d)
                    d.execute("delete from cache")
                    d.commit()
                finally:
                    d.close()
                with zipfile.ZipFile(part, "w", zipfile.ZIP_DEFLATED) as z:
                    z.write(tmp, "yupi.db")
                    if self.notes.is_dir():
                        for p in sorted(self.notes.glob("*.md")):
                            z.write(p, f"notes/{p.name}")
            os.replace(part, target)
        except OSError as e:
            raise Problem("Не удалось сохранить копию: нет доступа к папке или места на диске") from e
        finally:
            tmp.unlink(missing_ok=True)
            part.unlink(missing_ok=True)
        return str(target)

    def restore(self, source):
        tmp = self.folder / f"restore-{uuid.uuid4().hex}.db"
        try:
            try:
                with zipfile.ZipFile(source) as z:
                    if sum(i.file_size for i in z.infolist()) > 500_000_000:
                        raise Problem("Файл слишком большой для копии Yupi")
                    tmp.write_bytes(z.read("yupi.db"))
                    notes = {n[6:]: z.read(n) for n in z.namelist()
                             if re.fullmatch(r'notes/[^/\\:*?"<>|]+\.md', n)}
                d = sqlite3.connect(tmp)
                try:
                    if d.execute("pragma integrity_check").fetchone()[0] != "ok":
                        raise Problem("Копия повреждена")
                    kv = d.execute("select key, value, changed from kv").fetchall()
                    rows = d.execute("select id, file, hash, pos from note").fetchall()
                    for _, v, _ in kv:
                        json.loads(v)
                finally:
                    d.close()
            except (zipfile.BadZipFile, KeyError, sqlite3.Error, ValueError, OSError) as e:
                raise Problem("Это не копия Yupi или файл повреждён") from e
            keep = self.folder / "copies"
            keep.mkdir(exist_ok=True)
            safe = self.backup(keep / f"Перед восстановлением {time.strftime('%Y-%m-%d %H-%M-%S')}.zip")
            with self.db() as c:
                for (name,) in c.execute("select file from note").fetchall():
                    (self.notes / name).unlink(missing_ok=True)
                self.notes.mkdir(parents=True, exist_ok=True)
                names = {}
                for name, raw in notes.items():
                    new = name if not (self.notes / name).exists() else self._free(Path(name).stem, set())
                    (self.notes / new).write_bytes(raw)
                    names[name] = new
                c.execute("delete from kv")
                c.execute("delete from note")
                c.executemany("insert into kv values(?,?,?)", kv)
                c.executemany("insert into note values(?,?,?,?)",
                              [(i, names[f], h, p) for i, f, h, p in rows if f in names])
            return safe
        finally:
            tmp.unlink(missing_ok=True)
