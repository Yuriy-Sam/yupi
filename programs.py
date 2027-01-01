"""Установленные программы Windows: список, значки, запуск."""
import base64
import ctypes
import io
import os
import threading
import time
from ctypes import wintypes

import pythoncom
import win32api
import win32com.client
import win32con
import win32gui
import win32process
from PIL import Image
from win32com.propsys import propsys, pscon

SHELL = {"Progman", "WorkerW", "Shell_TrayWnd", "Windows.UI.Core.CoreWindow"}
FILE = "file:"  # так начинается id программы, которую выбрали файлом
_lock = threading.Lock()
_list, _at = {}, 0


def installed(fresh=False):
    """{id: {id, name, exe}} из меню «Пуск»."""
    global _list, _at
    with _lock:
        if fresh or not _list or time.time() - _at > 600:
            pythoncom.CoInitialize()
            try:
                found = {}
                for i in win32com.client.Dispatch("Shell.Application").NameSpace("shell:AppsFolder").Items():
                    exe = i.ExtendedProperty("System.Link.TargetParsingPath") or ""
                    if exe.lower().startswith(("http:", "https:")) or \
                            exe.lower().endswith((".html", ".htm", ".url", ".txt", ".chm", ".pdf", ".rtf")):
                        continue  # справки и ссылки в меню «Пуск», а не программы
                    found[i.Path] = {"id": i.Path, "name": i.Name, "exe": exe}
                _list, _at = found, time.time()
            finally:
                pythoncom.CoUninitialize()
        return _list


class SIZE(ctypes.Structure):
    _fields_ = [("cx", ctypes.c_long), ("cy", ctypes.c_long)]


class BITMAP(ctypes.Structure):
    _fields_ = [("type", ctypes.c_long), ("w", ctypes.c_long), ("h", ctypes.c_long), ("stride", ctypes.c_long),
                ("planes", ctypes.c_ushort), ("bpp", ctypes.c_ushort), ("bits", ctypes.c_void_p)]


IID = (ctypes.c_byte * 16).from_buffer_copy(bytes(pythoncom.MakeIID("{bcc18b79-ba16-442f-80c4-8a59c30c463b}")))
_create = ctypes.windll.shell32.SHCreateItemFromParsingName
_create.argtypes = [wintypes.LPCWSTR, ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
_create.restype = ctypes.c_long
_gdi = ctypes.WinDLL("gdi32")
_gdi.GetObjectW.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p]
_gdi.DeleteObject.argtypes = [ctypes.c_void_p]


def icon(app_id, size=96):
    """Значок программы как data-URI или пустая строка."""
    if not app_id.startswith(FILE) and app_id not in installed():
        return ""
    name = app_id[len(FILE):] if app_id.startswith(FILE) else "shell:AppsFolder\\" + app_id
    pythoncom.CoInitialize()
    item = ctypes.c_void_p()
    try:
        if _create(name, None, IID, ctypes.byref(item)) < 0 or not item:
            return ""
        table = ctypes.cast(ctypes.cast(item, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
        get = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, SIZE, ctypes.c_int,
                                 ctypes.POINTER(ctypes.c_void_p))(table[3])
        bmp = ctypes.c_void_p()
        try:
            if get(item, SIZE(size, size), 4, ctypes.byref(bmp)) < 0 or not bmp:
                return ""
            b = BITMAP()
            _gdi.GetObjectW(bmp, ctypes.sizeof(b), ctypes.byref(b))
            if not b.bits or b.bpp != 32:
                return ""
            im = Image.frombuffer("RGBa", (b.w, b.h), ctypes.string_at(b.bits, b.stride * b.h),
                                  "raw", "BGRa", b.stride, -1).convert("RGBA")
            out = io.BytesIO()
            im.save(out, "PNG", optimize=True)
            return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()
        finally:
            if bmp:
                _gdi.DeleteObject(bmp)
            ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)(table[2])(item)
    finally:
        pythoncom.CoUninitialize()


def _process(pid):
    """Путь к exe и AppUserModelID процесса."""
    try:
        h = win32api.OpenProcess(0x1000, False, pid)
    except win32api.error:
        return "", ""
    try:
        try:
            exe = win32process.GetModuleFileNameEx(h, 0)
        except win32process.error:
            n, buf = wintypes.DWORD(1024), ctypes.create_unicode_buffer(1024)
            ok = ctypes.windll.kernel32.QueryFullProcessImageNameW(wintypes.HANDLE(int(h)), 0, buf, ctypes.byref(n))
            exe = buf.value if ok else ""
        n, buf = wintypes.UINT(512), ctypes.create_unicode_buffer(512)
        bad = ctypes.windll.kernel32.GetApplicationUserModelId(wintypes.HANDLE(int(h)), ctypes.byref(n), buf)
        return exe, "" if bad else buf.value
    finally:
        h.Close()


def windows():
    """Открытые окна: (hwnd, exe, AppUserModelID)."""
    out, seen = [], {}

    def each(h, _):
        if not win32gui.IsWindowVisible(h) or not win32gui.GetWindowText(h) or win32gui.GetClassName(h) in SHELL \
                or win32gui.GetWindow(h, win32con.GW_OWNER):
            return
        pid = win32process.GetWindowThreadProcessId(h)[1]
        if pid not in seen:
            seen[pid] = _process(pid)
        exe, aumid = seen[pid]
        try:
            own = propsys.SHGetPropertyStoreForWindow(h, propsys.IID_IPropertyStore) \
                .GetValue(pscon.PKEY_AppUserModel_ID).GetValue()
        except pythoncom.com_error:
            own = None
        out.append((h, exe, own or aumid))

    win32gui.EnumWindows(each, None)
    return out


def find_window(app, opened):
    want = os.path.normcase(app["exe"]) if app["exe"] and not app["exe"].startswith("::") else ""
    if app["id"] == "Microsoft.Windows.Explorer":
        want = os.path.normcase(os.path.join(os.environ["WINDIR"], "explorer.exe"))
    for h, exe, aumid in opened:
        if (aumid and aumid.lower() == app["id"].lower()) or (want and os.path.normcase(exe) == want):
            return h
    return None


def launch(app_id):
    """'started', 'shown' (уже открыта) или 'missing'."""
    path = app_id[len(FILE):] if app_id.startswith(FILE) else ""
    if path:
        app = {"id": app_id, "exe": path if path.lower().endswith(".exe") else ""}
    else:
        app = installed().get(app_id) or installed(fresh=True).get(app_id)
    if not app or path and not os.path.isfile(path):
        return "missing"
    pythoncom.CoInitialize()
    try:
        h = find_window(app, windows())
        if h:
            try:
                if win32gui.IsIconic(h):
                    win32gui.ShowWindow(h, win32con.SW_RESTORE)
                win32gui.SetForegroundWindow(h)
            except win32gui.error:
                pass  # окно успело закрыться или Windows не отдала фокус
            return "shown"
        if path:  # многие программы ищут свои файлы рядом с собой
            os.startfile(path, cwd=os.path.dirname(path))
        else:
            os.startfile("shell:AppsFolder\\" + app_id)
        return "started"
    except OSError:
        return "missing"
    finally:
        pythoncom.CoUninitialize()
