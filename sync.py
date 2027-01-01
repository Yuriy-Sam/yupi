"""Синхронизация данных между компьютерами через один файл в Google Drive.

Для каждого раздела хранится общая версия после прошлой синхронизации (base). Сравнение с ней показывает,
что добавлено, изменено или удалено здесь и на другом компьютере, поэтому правки с двух сторон складываются."""
import json
import threading
import time
from datetime import datetime

# по чему узнаём одну и ту же запись в списке
IDS = {"sites": lambda x: x[1], "sets": lambda x: x["n"], "todos": lambda x: x[0], "events": lambda x: x["id"],
       "trash": lambda x: f"{x['k']}{x['t']}", "tpls": lambda x: x[0], "nmy": lambda x: x[2], "notes": lambda x: x[2],
       "radio": lambda x: x[1], "favs": str, "off": str, "noff": str, "hosts": lambda x: x[2] + x[1], "conns": lambda x: x[0], "cmds": lambda x: x[0]}
PLAIN = ("nhide", "theme", "tone", "lang", "city", "mbtn")
ADMIN = ("hosts", "conns", "cmds")
KEYS = (*PLAIN, *(k for k in IDS if k not in ADMIN))


def index(key, items):
    out = {}
    for x in items or []:
        name, n = IDS[key](x), 1
        while (name, n) in out:
            n += 1
        out[name, n] = x
    return out


def merge(key, local, base, remote, local_newer):
    """Три версии раздела -> одна. None: раздела нет."""
    if local is None or remote is None:
        return remote if local is None else local
    if local == remote or remote == base:
        return local
    if local == base:
        return remote
    if key not in IDS:
        return local if local_newer else remote
    l, b, r = (index(key, v) for v in (local, base, remote))
    order = l if list(r) == list(b) or local_newer and list(l) != list(b) else r
    out = []
    for i in dict.fromkeys([*order, *l, *r]):
        x, was, y = l.get(i), b.get(i), r.get(i)
        if x == y or y == was:
            got = x
        elif x == was:
            got = y
        elif x is None or y is None:
            got = y if x is None else x  # с одной стороны удалено, с другой исправлено: сохраняем
        else:
            got, other = (x, y) if local_newer else (y, x)
            if key == "notes":  # у заметок остаются обе версии
                mark = datetime.now().strftime("%d.%m %H:%M")
                out.append([f"{other[0]} ({mark})", other[1], f"{other[2]}-{int(time.time() * 1000):x}"])
        if got is not None:
            out.append(got)
    return out


class Sync:
    def __init__(self, store, google):
        self.store, self.google = store, google
        self.lock, self.pending = threading.Lock(), None

    def local(self, admin):
        keys = KEYS + (ADMIN if admin else ())
        with self.store.db() as c:
            rows = {k: (json.loads(v), at) for k, v, at in c.execute("select key, value, changed from kv") if k in keys}
        notes = self.store.read_notes()
        if self.store.notes.is_dir() or not (self.store.cached("base")[0] or {}).get("notes"):
            rows["notes"] = (notes, self.store.notes_time())
        else:  # папка заметок пропала целиком: это не повод удалять их на другом компьютере
            keys = tuple(k for k in keys if k != "notes")
        if any(e.get("c") == "g" for e in rows.get("events", ([], 0))[0]):
            rows.pop("events")  # есть событие, которое ещё не ушло в Google Календарь: иначе его отправят оба компьютера
            keys = tuple(k for k in keys if k != "events")
        return keys, rows

    def run(self, admin=False, defaults=None):
        """Обменивается с Drive. Возвращает разделы, которые изменились с другой стороны."""
        with self.lock:
            for _ in range(4):
                keys, mine = self.local(admin)
                base = self.store.cached("base")[0]
                mark, doc = self.google.read_file()
                there = (doc or {}).get("keys", {})
                if base is None and doc:  # новый компьютер: заводские сайты и наборы не нужны, берём общие
                    base = {}
                    for k, names in (defaults or {}).items():
                        if k in mine and k in there:
                            mine[k] = ([x for x in mine[k][0] if IDS[k](x) not in names], 0)
                    for k in PLAIN:
                        if k in there:
                            mine.pop(k, None)
                base = base or {}
                result, new = {}, dict(there)
                for k in keys:
                    v, at = mine.get(k, (None, 0))
                    rv, rat = (there[k]["v"], there[k]["at"]) if k in there else (None, 0)
                    got = merge(k, v, base.get(k), rv, at >= rat)
                    if got is None:
                        continue
                    result[k] = got
                    if got != rv:
                        new[k] = {"v": got, "at": max(at, rat)}
                if new == there or self.google.write_file(mark, {"v": 1, "keys": new}):
                    break
            else:
                raise OSError("файл всё время меняется")
            _, now = self.local(admin)
            now = {k: v for k, (v, _) in now.items()}
            self.pending = (result, now)
            self._keep({k: v for k, v in result.items() if now.get(k) == v})
            return {k: v for k, v in result.items() if now.get(k) != v}

    def forget(self):
        """Аккаунт сменился: общая версия относилась к файлу прежнего. Без неё данные объединятся,
        а с ней отсутствие записи в новом файле выглядело бы как удаление. Вызывать под self.lock."""
        self.pending = None
        self.store.cache("base", None)

    def _keep(self, items):
        self.store.cache("base", {**(self.store.cached("base")[0] or {}), **items})

    def done(self, keys):
        """Интерфейс принял эти разделы: записываем их в базу, если там ничего не успело измениться."""
        with self.lock:
            result, was = self.pending or ({}, {})
            self.pending = None
            keys = [k for k in keys if k in result]
            with self.store.db():
                _, now = self.local(True)
                self.store.save({k: json.dumps(result[k], ensure_ascii=False, separators=(",", ":"))
                                 for k in keys if now.get(k, (None,))[0] == was.get(k)})
                self._keep({k: result[k] for k in keys})
