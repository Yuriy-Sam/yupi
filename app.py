"""Yupi: окно программы. Интерфейс лежит в ui/index.html."""
import ctypes
import json
import os
import socket
import sys
import threading
import time
from pathlib import Path

import bottle
import pywintypes
import webview
import win32api
import win32event
import winerror
from webview.dom import DOMEventHandler
from win32com.shell import shell, shellcon

import account
import admin
import desk
import extra
import files
import live
import programs
import radio
import tray
import update
from sites import picture, site_info
from store import Problem, Store
from sync import Sync

HERE = Path(__file__).parent
PORT = 47821
# сколько секунд ответ сети считается свежим
FRESH = {"weather": 600, "rates": 3000, "crypto": 240, "news": 300, "popular": 300}
DATA = Path(os.environ["LOCALAPPDATA"]) / "Yupi"
NAMES = {"pdf": "PDF", "img": "Картинки", "doc": "Документы Office", "scan": "PDF и картинки",
         "media": "Видео и звук", "zip": "Архивы ZIP", "any": "Все файлы"}


class Api:
    """Методы, которые вызывает интерфейс через window.pywebview.api."""

    def __init__(self, store):
        self._made = set()  # открывать разрешаем только то, что сделали сами
        self._store = store
        self._reminders = desk.Reminders(store, lambda items: self._tell("remind", items))
        self._monitor = admin.Monitor(store, self._tell, self._reminders.once)
        self._stop = threading.Event()
        self._tray, self._leaving, self._found, self._args = None, False, None, ()
        self._accounts = account.Accounts(store.folder)
        self._google = self._accounts.main
        self._sync = Sync(store, self._google)

    def _tell(self, name, data):
        """Передаёт данные странице; False, если она ещё не загрузилась."""
        try:
            return webview.windows[0].evaluate_js(f"window.{name}?({name}({json.dumps(data)}),true):false") is True
        except Exception:
            return False

    def _watch(self):
        for run, args in ((self._reminders.run, (self._stop,)), (self._monitor.run, (self._stop,)),
                          (desk.watch_clip, (self._stop, lambda text: self._tell("clipped", text)))):
            threading.Thread(target=run, args=args, daemon=True).start()

    # --- окно, автозапуск, обновление ---
    def started(self):
        """Интерфейс загрузился."""
        update.confirm(self._store.folder)
        return {"version": update.VERSION, "autostart": tray.autostart(), "returned": "--returned" in sys.argv,
                "hidden": not webview.windows[0].native.Visible}

    def autostart(self, on):
        try:
            return tray.autostart(bool(on))
        except OSError:
            return tray.autostart()

    def update_check(self):
        try:
            self._found = update.check()
            return {"ok": self._found and {k: self._found[k] for k in ("version", "notes")}}
        except Exception:
            return {"error": "Нет связи с GitHub"}

    def update_install(self):
        """Скачивает найденное обновление, сохраняет копию данных и закрывает Yupi: дальше работает update.helper."""
        if not update.FROZEN:
            return {"error": "Обновление работает только в установленной программе"}
        folder = self._store.folder
        try:
            setup = update.download(self._found, folder / "update", lambda pct: self._tell("updating", pct))
            (folder / "copies").mkdir(exist_ok=True)
            self._store.backup(folder / "copies" / f"before-{self._found['version']}.zip")
            update.hand_over(setup, folder, self._args)
        except Problem as e:
            return {"error": str(e)}
        except OSError:
            return {"error": "Не удалось загрузить обновление"}
        self.quit()
        return {"ok": True}

    # --- данные ---
    def load_data(self):
        return {**self._store.load(), "apps": self._apps(self._store.cached("programs")[0] or [])}

    def save_data(self, items):
        self._store.save(items)

    def backup(self):
        got = webview.windows[0].create_file_dialog(
            webview.FileDialog.SAVE, save_filename=f"Yupi {time.strftime('%Y-%m-%d %H-%M')}.zip",
            file_types=("Копия Yupi (*.zip)",))
        if not got:
            return None
        try:
            return {"path": self._store.backup(got if isinstance(got, str) else got[0])}
        except Problem as e:
            return {"error": str(e)}

    def restore(self):
        got = webview.windows[0].create_file_dialog(webview.FileDialog.OPEN, file_types=("Копия Yupi (*.zip)",))
        if not got:
            return None
        try:
            return {"ok": True, "safe": self._store.restore(got[0])}
        except Problem as e:
            return {"error": str(e)}

    # --- программы ---
    def _apps(self, found):
        icons = self._store.cached_all("icon:")
        own = self._store.value("myapps", [])
        return [{"id": a["id"], "name": a["name"], "icon": icons.get(a["id"])} for a in [*found, *own]]

    def add_programs(self):
        """Выбор программ файлами. Возвращает {apps, ids}: весь список и id выбранных."""
        got = webview.windows[0].create_file_dialog(
            webview.FileDialog.OPEN, allow_multiple=True,
            file_types=("Программы (*.exe;*.lnk;*.url;*.bat;*.cmd;*.msc)", "Все файлы (*.*)"))
        if not got:
            return None
        known = programs.installed()
        by_exe = {os.path.normcase(a["exe"]): i for i, a in known.items() if a["exe"]}
        own, ids = self._store.value("myapps", []), []
        for path in got:
            path = os.path.normpath(path)
            app_id = by_exe.get(os.path.normcase(path)) or next(
                (a["id"] for a in own if os.path.normcase(a["id"]) == os.path.normcase(programs.FILE + path)), None)
            if not app_id:
                app_id = programs.FILE + path
                stem = os.path.splitext(os.path.basename(path))[0]
                own.append({"id": app_id, "name": desk.exe_title(path, stem) if path.lower().endswith(".exe") else stem})
                self._store.cache("icon:" + app_id, programs.icon(app_id))
            ids.append(app_id)
        self._store.save({"myapps": json.dumps(own, ensure_ascii=False)})
        return {"apps": self._apps(self._store.cached("programs")[0] or []), "ids": ids}

    def edit_programs(self, names):
        """names: {id: название} добавленных программ; кого нет, тех убираем из списка."""
        own = [{"id": a["id"], "name": str(names[a["id"]]).strip() or a["name"]}
               for a in self._store.value("myapps", []) if a["id"] in names]
        self._store.save({"myapps": json.dumps(own, ensure_ascii=False)})
        return self._apps(self._store.cached("programs")[0] or [])

    def _launch(self, app_id):
        """Файлом запускаем только то, что выбрали в окне Windows."""
        if app_id.startswith(programs.FILE) and app_id not in [a["id"] for a in self._store.value("myapps", [])]:
            return "missing"
        return programs.launch(app_id)

    def radio_info(self, url):
        try:
            return radio.info(url)
        except Problem as e:
            return {"error": str(e)}

    def programs(self):
        found = [{"id": a["id"], "name": a["name"]} for a in programs.installed(fresh=True).values()]
        self._store.cache("programs", found)
        return self._apps(found)

    def program_icons(self, ids):
        out = {}
        for i in ids:
            out[i] = programs.icon(i)
            self._store.cache("icon:" + i, out[i])
        return out

    def launch(self, app_id):
        return self._launch(app_id)

    def launch_set(self, items):
        """Открывает программы и сайты по порядку, возвращает имена тех, что не открылись."""
        bad = []
        for i in items:
            if "app" in i:
                ok = self._launch(i["app"]) != "missing"
            else:
                ok = str(i.get("url", "")).lower().startswith(("http://", "https://"))
                if ok:
                    try:
                        os.startfile(i["url"])
                    except OSError:
                        ok = False
            if not ok:
                bad.append(i.get("name", ""))
            time.sleep(0.3)  # чтобы окна открывались в заданном порядке
        return bad

    # --- музыка, громкость, нагрузка ---
    def sound(self):
        return desk.sound()

    def set_volume(self, name, value):
        desk.set_volume(name, value)

    def set_device(self, device_id):
        desk.set_device(device_id)

    def media(self, what):
        desk.press(what)

    def load(self):
        return desk.load()

    # --- скриншот ---
    def shot(self):
        """Прячет окно Yupi, снимает экран и возвращает окно."""
        w = webview.windows[0]
        w.minimize()
        time.sleep(0.5)  # дождаться, пока окно свернётся
        try:
            return desk.grab()
        except OSError:
            return {"error": "Не удалось снять экран"}
        finally:
            w.restore()

    def _picture(self, url, act):
        try:
            return {"ok": act(desk.picture(url))}
        except Problem as e:
            return {"error": str(e)}

    def shot_copy(self, url):
        return self._picture(url, desk.copy_picture)

    def shot_text(self, url):
        return self._picture(url, desk.read_text)

    def shot_save(self, url):
        got = webview.windows[0].create_file_dialog(
            webview.FileDialog.SAVE, save_filename=f"Скриншот {time.strftime('%Y-%m-%d %H-%M-%S')}.png",
            file_types=("PNG (*.png)",))
        if not got:
            return None
        path = Path(got if isinstance(got, str) else got[0])
        try:
            path.write_bytes(desk.picture(url))
        except OSError:
            return {"error": "Не удалось сохранить файл"}
        return {"ok": path.name}

    # --- напоминания ---
    def snooze(self, key):
        self._reminders.snooze(key)

    def toast(self, title, text):
        """Уведомление Windows, если окно Yupi не перед глазами."""
        w = webview.windows[0]
        if desk.in_front(w.title):
            return

        try:
            desk.toast(title, text, lambda: tray.show(w))
        except OSError:
            pass  # уведомления выключены в Windows, напоминание останется в окне

    # --- Google ---
    def _cloud(self, act):
        """{ok} или {error, expired}; error off: нет связи."""
        try:
            return {"ok": act()}
        except Problem as e:
            return {"error": str(e), "expired": self._google.expired}
        except Exception:  # обрыв связи или неожиданный ответ: попробуем в следующий раз
            return {"error": "off", "expired": self._google.expired}

    def google_status(self):
        return {**self._google.status(), "events": self._store.cached("gcal")[0] or [], "accounts": self._accounts.status()}

    def _enter(self, page, other):
        new = self._accounts.ask_main(page, other)
        with self._sync.lock:  # идущая синхронизация не должна начать с одним аккаунтом, а закончить с другим
            if self._accounts.set_main(new):
                self._sync.forget()

    def google_login(self, title, text, extra=False, email="", other=False):
        """extra: дополнительный аккаунт только ради календаря. other: сменить главный аккаунт."""
        page = (title, text)
        r = self._cloud(lambda: self._accounts.add(page, email) if extra else self._enter(page, other))
        tray.show(webview.windows[0])
        return r

    def google_events(self):
        """{events, accounts}: у каждого аккаунта своё состояние."""
        found, errors = self._accounts.events(self._store.cached("gcal")[0] or [])
        accounts = self._accounts.status(errors)
        here = {a["email"] for a in accounts}  # пока шёл запрос, аккаунт могли отключить
        found = [e for e in found if e["a"] in here]
        self._store.cache("gcal", found)
        return {"events": found, "accounts": accounts}

    def google_remove(self, email):
        """Отключает дополнительный аккаунт на этом компьютере, в самом Google ничего не меняется."""
        self._accounts.remove(email)

    def event_save(self, new, old):
        return self._cloud(lambda: self._accounts.pick(new.get("a")).save_event(new, old))

    def event_delete(self, event_id, email):
        return self._cloud(lambda: self._accounts.pick(email).delete_event(event_id))

    def sync(self, admin_too, defaults):
        return self._cloud(lambda: self._sync.run(admin_too, defaults))

    def sync_done(self, keys):
        self._sync.done(keys)

    def quit(self):
        """Закрывает программу совсем: последние правки сохранятся и уйдут в Drive."""
        self._leaving = True
        webview.windows[0].destroy()

    def google_logout(self):
        """Выходит из главного аккаунта. Данные Yupi остаются и на компьютере, и в Drive."""
        with self._sync.lock:
            self._google.logout()
            self._sync.forget()
        here = {a["email"] for a in self._accounts.status()}
        self._store.cache("gcal", [e for e in self._store.cached("gcal")[0] or [] if e.get("a") in here])

    def _last_sync(self):
        if self._google.saved and not self._google.expired:
            self._cloud(lambda: self._sync.done(list(self._sync.run(bool(self._store.value("asy", True))))))

    # --- админ ---
    def monitor(self):
        return self._monitor.snapshot()

    def check_now(self):
        self._monitor.wake.set()

    def net_tool(self, tool, text):
        try:
            return {"text": admin.TOOLS[tool](text)}
        except Problem as e:
            return {"error": str(e)}
        except Exception:
            return {"error": "Не удалось получить ответ"}

    def connect(self, kind, target):
        try:
            admin.connect(kind, target)
        except Problem as e:
            return str(e)
        return None

    # --- погода, курсы, новости ---
    def live(self, kind, arg, cached_only, force=False):
        """{data, at, error}: error это off (нет интернета), err или готовый текст."""
        key = "live:" + kind + (":" + arg[0].lower() if kind == "weather" else "")
        data, at = self._store.cached(key)
        if kind == "rates" and data and set(data["ser"]) != set(live.CURRENCIES):
            data, at = None, 0  # сохранено прежней версией, где валют было меньше
        if cached_only or data and time.time() - at < FRESH[kind] and kind != "news" and not force:
            return {"data": data, "at": at, "error": None}
        try:
            data = {"weather": lambda: live.weather(*arg), "rates": live.rates, "crypto": live.crypto,
                    "news": lambda: live.news(arg), "popular": live.popular}[kind]()
            self._store.cache(key, data)
            return {"data": data, "at": time.time(), "error": None}
        except Problem as e:
            return {"data": None, "at": 0, "error": str(e)}
        except Exception:  # чужой сервис может ответить чем угодно
            try:
                socket.getaddrinfo("api.open-meteo.com", 443)
                error = "err"
            except OSError:
                error = "off"
            return {"data": data, "at": at, "error": error}

    def find_feed(self, url):
        try:
            return live.find_feed(url)
        except Problem as e:
            return {"error": str(e)}

    # --- сайты и файлы ---

    def site_info(self, url):
        return site_info(url)

    def icon_url(self, url):
        """Своя иконка сайта по ссылке на картинку."""
        try:
            return {"ok": picture(url)}
        except Problem as e:
            return {"error": str(e)}

    def pick_files(self, kind):
        mask = ";".join("*" + e for e in files.KINDS[kind] or (".*",))
        got = webview.windows[0].create_file_dialog(
            webview.FileDialog.OPEN, allow_multiple=True, file_types=(f"{NAMES[kind]} ({mask})",))
        return [files.describe(p) for p in got or []]

    def run_tool(self, tool, paths, options):
        res = files.run(tool, paths, options)
        for d in res["done"]:
            self._made.update([d["path"]] if "path" in d else d.get("group", []))
        return res

    def pick_folder(self):
        got = webview.windows[0].create_file_dialog(webview.FileDialog.FOLDER)
        return got[0] if got else None

    def progress(self):
        return files.STATE["note"]

    def cancel(self):
        files.cancel()

    def thumbs(self, path, start):
        try:
            return extra.thumbs(path, start)
        except files.Problem as e:
            return {"error": str(e)}

    def preview(self, path):
        return extra.preview(path)

    def undo_rename(self):
        return extra.undo_rename()

    def open_result(self, path):
        if path in self._made and os.path.exists(path):
            os.startfile(path)
            return True
        return False

    def reveal_result(self, path):
        if path in self._made and os.path.exists(path):
            files.reveal(path)
            return True
        return False


def on_drop(e):
    paths = [f.get("pywebviewFullPath") for f in e["dataTransfer"]["files"]]
    found = [files.describe(p) for p in files.expand(p for p in paths if p)]
    webview.windows[0].evaluate_js(f"window.yupiDrop({json.dumps(found)})")


def no_cache():
    """Запрещает окну запоминать файлы интерфейса: после обновления оно показало бы старые.
    pywebview ставит этот запрет сам, но его ответ с файлом теряет заголовки."""
    plain = bottle.static_file

    def fresh(*args, **kwargs):
        answer = plain(*args, **kwargs)
        answer.set_header("Cache-Control", "no-store")
        return answer

    bottle.static_file = fresh


def bind_drop(window):
    window.dom.get_element("#drop").events.drop += DOMEventHandler(on_drop, prevent_default=True)


def adopt_old_data():
    """До переименования программа называлась «Пульт»: забираем её данные."""
    old = DATA.with_name("Pult")
    if old.exists() and not DATA.exists():
        try:
            old.rename(DATA)
        except OSError:  # старое окно ещё открыто
            return old
    return DATA


def notes_folder():
    return Path(shell.SHGetKnownFolderPath(shellcon.FOLDERID_Documents)) / "Yupi" / "Заметки"


def already_running(port):
    """Второе окно перезаписало бы данные первого, поэтому показываем уже открытое."""
    global _mutex
    _mutex = win32event.CreateMutex(None, False, f"Yupi-{port}")
    taken = win32api.GetLastError() == winerror.ERROR_ALREADY_EXISTS
    with socket.socket() as s:
        s.settimeout(0.5)
        taken = taken or s.connect_ex(("127.0.0.1", port)) == 0
    if taken:
        try:  # открытая программа сама покажет окно, даже если она в трее
            ctypes.windll.user32.AllowSetForegroundWindow(-1)
            win32event.SetEvent(win32event.OpenEvent(win32event.EVENT_MODIFY_STATE, False, f"Yupi-show-{port}"))
        except pywintypes.error:
            pass
    return taken


def answer_second(window, port, stop):
    """Ждёт, когда Yupi запустят второй раз, и показывает уже открытое окно."""
    call = win32event.CreateEvent(None, False, False, f"Yupi-show-{port}")
    while not stop.is_set():
        if win32event.WaitForSingleObject(call, 1000) == win32event.WAIT_OBJECT_0:
            tray.show(window)


def save_on_close(window, api):
    """Крестик прячет окно в трей. При выходе сначала сохраняются последние правки."""
    done = threading.Event()

    def finish():
        saved = threading.Event()
        try:
            window.evaluate_js("flush().then(()=>{holdSave=true})", lambda _: saved.set())
            saved.wait(3)
        except Exception:
            pass  # страница не загрузилась: сохранять нечего
        window.hide()
        last = threading.Thread(target=api._last_sync, daemon=True)
        last.start()
        last.join(10)
        if api._tray:
            api._tray.remove()
        done.set()
        window.destroy()

    def closing():
        if done.is_set() or ctypes.windll.user32.GetSystemMetrics(0x2000):  # Windows выключается: не задерживаем
            return True
        if api._tray and not api._leaving:
            window.hide()
            if not api._store.value("trayed"):
                api._store.save({"trayed": "1"})
                threading.Thread(target=api._tell, args=("trayed", None), daemon=True).start()
            return False
        threading.Thread(target=finish, daemon=True).start()
        return False

    window.events.closing += closing


def main(data=None, notes=None, port=PORT, started=None, hidden=False, args=()):
    if already_running(port):
        return
    data = data or adopt_old_data()
    data.mkdir(parents=True, exist_ok=True)
    update.clean(data)
    api = Api(Store(data, notes or notes_folder()))
    api._args = args
    window = webview.create_window("Yupi", str(HERE / "ui" / "index.html"), js_api=api,
                                   width=1360, height=860, min_size=(520, 560), hidden=hidden)

    def loaded():
        bind_drop(window)
        if not api._tray:
            api._tray = tray.Tray(window, lambda: api._store.value("lang"), api.quit, lambda x: api._tell("sleeping", x))

    window.events.loaded += loaded
    no_cache()
    threading.Thread(target=answer_second, args=(window, port, api._stop), daemon=True).start()
    save_on_close(window, api)
    window.events.closed += api._stop.set
    api._watch()
    # постоянный порт нужен, чтобы при первом запуске с базой забрать данные из прежнего хранилища окна
    webview.start(started, window if started else None, private_mode=False, storage_path=str(data), http_port=port,
                  icon=tray.ICON)


def run(argv):
    if argv[:1] == ["--update"]:
        return update.helper(*argv[1:])
    if "--folder" in argv:  # отдельные данные и порт: для проверки рядом с обычной программой
        folder = Path(argv[argv.index("--folder") + 1])
        account.PLACE = "Yupi проверка"  # чужой для неё настоящий вход в Google не нужен
        return main(folder / "data", folder / "notes", PORT + 1, hidden="--tray" in argv, args=("--folder", str(folder)))
    main(hidden="--tray" in argv)


if __name__ == "__main__":
    if update.FROZEN:  # иначе папка сборки достанется программам, которые запускает Yupi
        ctypes.windll.kernel32.SetDllDirectoryW(None)
    run(sys.argv[1:])
