"""Рабочий стол: музыка и громкость, буфер обмена, скриншот, напоминания, нагрузка."""
import asyncio
import base64
import ctypes
import io
import os
import sys
import threading
import time
import winreg
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime, timedelta
from html import escape

import psutil
import pymupdf
import win32api
import win32gui
import win32process
from PIL import Image, ImageGrab

import extra
import programs
from store import Problem

APP_ID = "Yupi"


# --- звук и плеер: вся работа с COM идёт в одном потоке ---
def _start():
    sys.coinit_flags = 0
    import pycaw.pycaw  # noqa: F401  первый импорт включает COM в этом потоке


_audio = ThreadPoolExecutor(1, thread_name_prefix="audio", initializer=_start)
_names, _art = {}, ("", "")


def in_audio(fn, *a):
    return _audio.submit(fn, *a).result(15)


def exe_title(exe, fallback):
    """Название программы из описания exe."""
    if exe not in _names:
        name = ""
        try:
            lang, page = win32api.GetFileVersionInfo(exe, r"\VarFileInfo\Translation")[0]
            name = win32api.GetFileVersionInfo(exe, rf"\StringFileInfo\{lang:04x}{page:04x}\FileDescription")
        except Exception:
            pass  # у файла нет описания или к нему нет доступа
        _names[exe] = (name or fallback.removesuffix(".exe")).strip()
    return _names[exe]


def _ours(process):
    """Звук самого Yupi (радио) идёт из процесса WebView, который он запустил."""
    return process.name().lower() == "msedgewebview2.exe" and os.getpid() in [p.pid for p in process.parents()]


def _sessions():
    """{имя: [громкости]}: у одной программы бывает несколько потоков звука."""
    from pycaw.pycaw import AudioUtilities
    out = {}
    for s in AudioUtilities.GetAllSessions():
        if s.State == 2 or not s.ProcessId or not s.Process:
            continue
        try:
            name = "Yupi" if _ours(s.Process) else exe_title(s.Process.exe(), s.Process.name())
        except psutil.Error:
            continue
        out.setdefault(name, []).append(s.SimpleAudioVolume)
    return out


async def _session():
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager as Manager
    return (await Manager.request_async()).get_current_session()


async def _track():
    global _art
    from winrt.windows.storage.streams import Buffer, InputStreamOptions
    s = await _session()
    if not s:
        return None
    p, line = await s.try_get_media_properties_async(), s.get_timeline_properties()
    if not p.title:
        return None
    playing = s.get_playback_info().playback_status == 4
    pos, end = line.position.total_seconds(), line.end_time.total_seconds()
    if playing and end:
        pos = min(end, pos + max(0, datetime.now().timestamp() - line.last_updated_time.timestamp()))
    source = s.source_app_user_model_id
    key = f"{source}|{p.title}|{p.artist}"
    if _art[0] != key or not _art[1]:
        art = ""
        if p.thumbnail:
            try:
                stream = await p.thumbnail.open_read_async()
                buf = Buffer(min(stream.size, 8_000_000))
                await stream.read_async(buf, buf.capacity, InputStreamOptions.READ_AHEAD)
                with Image.open(io.BytesIO(bytes(buf))) as im:
                    im.thumbnail((160, 160))
                    out = io.BytesIO()
                    im.convert("RGB").save(out, "JPEG", quality=85)
                art = "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()
            except Exception:
                pass  # без обложки плеер работает так же
        _art = (key, art)
    return {"title": p.title, "artist": p.artist, "app": source, "playing": playing,
            "pos": pos, "end": end, "art": _art[1]}


def _sound():
    from pycaw.pycaw import AudioUtilities
    try:
        track = asyncio.run(_track())
    except OSError:
        track = None
    try:
        main = AudioUtilities.GetSpeakers()
        devices = [{"id": d.id, "name": d.FriendlyName}
                   for d in AudioUtilities.GetAllDevices(data_flow=0, device_state=1)]
        volume = round(main.EndpointVolume.GetMasterVolumeLevelScalar() * 100)
        mix = [[n, round(max(v.GetMasterVolume() for v in vs) * 100)] for n, vs in _sessions().items()]
        current = main.id
    except Exception:  # на компьютере нет ни одного устройства вывода
        devices, volume, mix, current = [], None, [], None
    return {"track": track, "volume": volume, "mix": sorted(mix), "devices": devices, "device": current}


def _volume(name, value):
    from pycaw.pycaw import AudioUtilities
    value = min(100, max(0, int(value))) / 100
    if name is None:
        v = AudioUtilities.GetSpeakers().EndpointVolume
        v.SetMasterVolumeLevelScalar(value, None)
        if value and v.GetMute():
            v.SetMute(0, None)
    else:
        for v in _sessions().get(name, []):
            v.SetMasterVolume(value, None)


def _device(device_id):
    from pycaw.pycaw import AudioUtilities
    if device_id in [d.id for d in AudioUtilities.GetAllDevices(data_flow=0, device_state=1)]:
        AudioUtilities.SetDefaultDevice(device_id)


async def _press(what):
    if what == "pause":  # перед радио: останавливаем всё, что сейчас играет
        from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager as Manager
        for s in (await Manager.request_async()).get_sessions():
            if s.get_playback_info().playback_status == 4:
                await s.try_pause_async()
        return
    s = await _session()
    if s:
        await {"prev": s.try_skip_previous_async, "next": s.try_skip_next_async,
               "toggle": s.try_toggle_play_pause_async}[what]()


def sound():
    return in_audio(_sound)


def set_volume(name, value):
    in_audio(_volume, name, value)


def set_device(device_id):
    in_audio(_device, device_id)


def press(what):
    in_audio(lambda: asyncio.run(_press(what)))


# --- нагрузка ---
def load():
    disks = []
    for d in psutil.disk_partitions():
        if "fixed" in d.opts:
            try:
                u = psutil.disk_usage(d.mountpoint)
                disks.append([d.device[:2], u.used, u.total])
            except OSError:
                pass
    m = psutil.virtual_memory()
    return {"cpu": psutil.cpu_percent(0.3), "mem": [m.total - m.available, m.total], "disks": disks}


# --- буфер обмена ---
# Прямые вызовы Windows: win32clipboard портит память на нестандартных форматах.
_u, _k = ctypes.WinDLL("user32", use_last_error=True), ctypes.WinDLL("kernel32", use_last_error=True)
P, U = ctypes.c_void_p, ctypes.c_uint
for _f, _res, _args in ((_u.OpenClipboard, ctypes.c_int, [P]), (_u.GetClipboardData, P, [U]),
                        (_u.SetClipboardData, P, [U, P]), (_u.GetClipboardOwner, P, []),
                        (_u.IsClipboardFormatAvailable, ctypes.c_int, [U]),
                        (_u.RegisterClipboardFormatW, U, [ctypes.c_wchar_p]),
                        (_u.GetClipboardSequenceNumber, U, []), (_k.GlobalAlloc, P, [U, ctypes.c_size_t]),
                        (_k.GlobalLock, P, [P]), (_k.GlobalUnlock, ctypes.c_int, [P]),
                        (_k.GlobalSize, ctypes.c_size_t, [P]), (_k.GlobalFree, P, [P])):
    _f.restype, _f.argtypes = _res, _args
TEXT, DIB = 13, 8
# этими метками программы просят не запоминать скопированное, их ставит и KeePassXC
PRIVATE = [_u.RegisterClipboardFormatW(n) for n in (
    "ExcludeClipboardContentFromMonitorProcessing", "Clipboard Viewer Ignore")]
HISTORY = _u.RegisterClipboardFormatW("CanIncludeInClipboardHistory")
PNG = _u.RegisterClipboardFormatW("PNG")
SECRET_APPS = {"keepassxc.exe", "keepass.exe"}


_clip = threading.Lock()  # двум потокам одной программы Windows разрешает открыть буфер сразу


@contextmanager
def clipboard():
    with _clip:
        for _ in range(10):
            if _u.OpenClipboard(None):
                break
            time.sleep(0.03)
        else:
            raise Problem("Буфер занят другой программой")
        try:
            yield
        finally:
            _u.CloseClipboard()


def _get(fmt):
    h = _u.GetClipboardData(fmt)
    p = h and _k.GlobalLock(h)
    if not p:
        return None
    try:
        return ctypes.string_at(p, _k.GlobalSize(h))
    finally:
        _k.GlobalUnlock(h)


def put_clip(formats):
    """{формат: байты} заменяет содержимое буфера."""
    with clipboard():
        _u.EmptyClipboard()
        for fmt, data in formats.items():
            h = _k.GlobalAlloc(2, len(data))
            ctypes.memmove(_k.GlobalLock(h), data, len(data))
            _k.GlobalUnlock(h)
            if not _u.SetClipboardData(fmt, h):  # при успехе памятью владеет Windows
                _k.GlobalFree(h)
                raise Problem("Буфер занят другой программой")


def _owner():
    try:
        return psutil.Process(win32process.GetWindowThreadProcessId(_u.GetClipboardOwner())[1]).name().lower()
    except Exception:
        return ""


def read_clip():
    """Текст из буфера; None, если его нет или он помечен как секретный."""
    try:
        with clipboard():
            if any(map(_u.IsClipboardFormatAvailable, PRIVATE)) or _owner() in SECRET_APPS:
                return None
            if _u.IsClipboardFormatAvailable(HISTORY) and not any((_get(HISTORY) or b"")[:4]):
                return None
            raw = _get(TEXT) if _u.IsClipboardFormatAvailable(TEXT) else None
    except Problem:
        return None
    text = (raw or b"").decode("utf-16-le", "replace").split("\0")[0]
    return text if text.strip() and len(text) <= 20000 else None


def watch_clip(stop, found):
    last = _u.GetClipboardSequenceNumber()  # то, что скопировано до запуска, не берём
    while not stop.wait(0.5):
        now = _u.GetClipboardSequenceNumber()
        if now != last:
            last = now
            text = read_clip()
            if text is not None:
                found(text)


# --- скриншот ---
def picture(url):
    head, data = url.split(",", 1)
    if head != "data:image/png;base64":
        raise Problem("Картинка не прочиталась")
    return base64.b64decode(data)


def grab():
    im = ImageGrab.grab(all_screens=True)
    out = io.BytesIO()
    im.save(out, "PNG", compress_level=1)
    return {"src": "data:image/png;base64," + base64.b64encode(out.getvalue()).decode(), "w": im.width, "h": im.height}


def copy_picture(png):
    with Image.open(io.BytesIO(png)) as im:
        out = io.BytesIO()
        im.convert("RGB").save(out, "BMP")
    put_clip({DIB: out.getvalue()[14:], PNG: png})


def read_text(png):
    pix = pymupdf.Pixmap(png)
    if pix.alpha:
        pix = pymupdf.Pixmap(pix, 0)
    if pix.width < 1600:  # мелкий текст с экрана распознаётся лучше, если увеличить
        with Image.open(io.BytesIO(png)) as im:
            big = im.convert("RGB").resize((im.width * 2, im.height * 2), Image.LANCZOS)
        pix = pymupdf.Pixmap(pymupdf.csRGB, big.width, big.height, big.tobytes(), False)
    with pymupdf.open("pdf", pix.pdfocr_tobytes(language="rus+srp_latn+eng", tessdata=extra.TESSDATA)) as doc:
        text = doc[0].get_text().strip()
    if not text:
        raise Problem("Текст не распознан")
    return text


# --- напоминания ---
def due(todos, events, now, fired):
    """Что напомнить сейчас. fired: {ключ: время показа, отрицательное — отложено до}."""
    out, ts = [], now.timestamp()

    def add(key, **item):
        was = fired.get(key)
        if was is None or was < 0 and ts >= -was:
            out.append({"key": key, **item})

    for t in todos:
        if len(t) > 2 and t[2] and not t[1]:
            at = datetime.fromisoformat(t[2])
            if at <= now <= at + timedelta(days=7):
                add(f"t|{t[0]}|{t[2]}", kind="todo", title=t[0], at=t[2])
    for e in events:
        before = e.get("r", "10")
        if before in ("", None):
            continue
        day = datetime.fromisoformat(e["k"])
        start, end = day + timedelta(minutes=e["s"]), day + timedelta(minutes=e["e"])
        if start - timedelta(minutes=int(before)) <= now < end:
            add(f"e|{e['id']}|{e['k']}|{e['s']}|{before}", kind="event", title=e["t"],
                at=start.isoformat(timespec="minutes"), place=e.get("l", ""))
    return out


class Reminders:
    def __init__(self, store, show):
        self.store, self.show, self.lock = store, show, threading.Lock()

    def check(self, now=None):
        now = now or datetime.now()
        with self.lock:
            fired = self.store.cached("fired")[0] or {}
            found = due(self.store.value("todos", []), self.store.value("events", []) + (self.store.cached("gcal")[0] or []), now, fired)
            if found and self.show(found):  # не показали, значит попробуем в следующий раз
                for i in found:
                    fired[i["key"]] = now.timestamp()
                old = now.timestamp() - 40 * 86400
                self.store.cache("fired", {k: v for k, v in fired.items() if abs(v) > old})

    def once(self, items, show):
        """items: [(ключ, данные)]. Показывает те, что ещё не показывались."""
        with self.lock:
            fired = self.store.cached("fired")[0] or {}
            new = [(k, v) for k, v in items if k not in fired]
            if new and show([v for _, v in new]):
                fired.update({k: time.time() for k, _ in new})
                self.store.cache("fired", fired)

    def snooze(self, key, minutes=10):
        with self.lock:
            fired = self.store.cached("fired")[0] or {}
            fired[key] = -(time.time() + minutes * 60)
            self.store.cache("fired", fired)

    def run(self, stop):
        while not stop.wait(5):
            try:
                self.check()
            except Exception:
                pass  # одна испорченная запись не должна отключить остальные напоминания


# --- уведомление Windows ---
_toasts = []


def toast(title, text, opened):
    """Обычное уведомление Windows. Нажатие открывает окно Yupi."""
    from winrt.windows.data.xml.dom import XmlDocument
    from winrt.windows.ui.notifications import ToastNotification, ToastNotificationManager
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, rf"Software\Classes\AppUserModelId\{APP_ID}") as k:
        winreg.SetValueEx(k, "DisplayName", 0, winreg.REG_SZ, "Yupi")
    doc = XmlDocument()
    doc.load_xml(f"<toast><visual><binding template='ToastGeneric'><text>{escape(title)}</text>"
                 f"<text>{escape(text)}</text></binding></visual></toast>")
    note = ToastNotification(doc)
    note.add_activated(lambda *_: opened())
    _toasts.append(note)  # иначе обработчик нажатия соберёт сборщик мусора
    del _toasts[:-20]
    ToastNotificationManager.create_toast_notifier_with_id(APP_ID).show(note)


def in_front(title):
    return win32gui.GetWindowText(win32gui.GetForegroundWindow()) == title
