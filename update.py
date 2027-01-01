"""Обновление через GitHub Releases.

Порядок: скачать установщик, сверить контрольную сумму, сохранить копию данных и прежнюю программу.
Дальше работает прежняя программа с ключом --update: она ставит новую версию и ждёт, что та запустится.
Если этого не случилось, возвращает прежнюю."""
import ctypes
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

import pywintypes
import win32api
import win32con
import win32event

from store import Problem

REPO = "Yuriy-Sam/yupi"
LATEST = f"https://api.github.com/repos/{REPO}/releases/latest"
SOURCE = f"https://github.com/{REPO}/releases/download/"
FROZEN = getattr(sys, "frozen", False)
ROOT = Path(sys.executable).parent  # папка program установленной программы
VERSION = (Path(__file__).parent / "version.txt").read_text("utf-8").strip()
LOADING = threading.Event()  # идёт новая загрузка: папку обновления не трогаем
LOCK = threading.Lock()
HEADERS = {"User-Agent": "Yupi", "Accept": "application/vnd.github+json"}


def number(text):
    return tuple(int(x) for x in re.findall(r"\d+", text)[:3])


def check():
    """Новая версия {version, notes, url, sha, size} или None."""
    try:
        with urllib.request.urlopen(urllib.request.Request(LATEST, headers=HEADERS), timeout=15) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:  # выпусков ещё нет
            return None
        raise
    if number(d["tag_name"]) <= number(VERSION):
        return None
    for a in d["assets"]:
        if a["name"].endswith(".exe") and (a.get("digest") or "").startswith("sha256:") and a["browser_download_url"].startswith(SOURCE):
            return {"version": d["tag_name"].lstrip("v"), "url": a["browser_download_url"], "sha": a["digest"][7:], "size": a["size"],
                    "notes": [x.strip("-* ") for x in (d.get("body") or "").splitlines() if x.strip().startswith(("-", "*"))][:8]}
    return None  # установщик ещё собирается


def download(info, folder, progress):
    with LOCK:
        LOADING.set()
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(folder).free < info["size"] * 8:  # установщик, прежняя и новая программа
        raise Problem("Мало места на диске для обновления")
    setup, sha, got, shown = folder / "Yupi-Setup.exe", hashlib.sha256(), 0, -1
    with urllib.request.urlopen(urllib.request.Request(info["url"], headers={"User-Agent": "Yupi"}), timeout=30) as r, open(setup, "wb") as f:
        while part := r.read(1 << 18):
            f.write(part)
            sha.update(part)
            got += len(part)
            if (pct := min(100, got * 100 // info["size"])) >= shown + 5 or pct == 100 > shown:
                shown = pct
                progress(pct)
    if sha.hexdigest() != info["sha"]:
        setup.unlink()
        raise Problem("Файл обновления повреждён. Попробуй ещё раз")
    return setup


def start(exe, *args):
    """Запускает программу так, чтобы ей не достались настройки нашей сборки."""
    ctypes.windll.kernel32.SetDllDirectoryW(None)
    return subprocess.Popen([str(exe), *map(str, args)], cwd=str(Path(exe).parent), close_fds=True,
                            env={**os.environ, "PYINSTALLER_RESET_ENVIRONMENT": "1"})


def hand_over(setup, data, extra=()):
    """Копирует прежнюю программу в сторону и поручает ей установку. После этого Yupi должен закрыться."""
    old = setup.parent / "previous"
    shutil.copytree(ROOT, old, dirs_exist_ok=True)
    start(old / Path(sys.executable).name, "--update", setup, os.getpid(), ROOT, data, *extra)


def confirm(data):
    """Новая версия открылась и работает: прежняя и её установщик больше не нужны."""
    folder = data / "update"
    if folder.is_dir():
        (folder / "started").write_text(VERSION, "utf-8")
        threading.Thread(target=tidy, args=(data,), daemon=True).start()


def tidy(data, tries=90):
    """Ждёт, пока прежняя версия закончит обновление и закроется, и удаляет её."""
    for _ in range(tries):
        with LOCK:
            if LOADING.is_set() or not (data / "update").is_dir():
                return
            clean(data)
        time.sleep(2)


def clean(data):
    """Убирает файлы прошлого обновления, если их уже никто не использует."""
    folder = data / "update"
    try:  # отметка старше получаса осталась от прерванного обновления
        busy = time.time() - (folder / "busy").stat().st_mtime < 1800
    except OSError:
        busy = False
    if folder.is_dir() and not busy:
        shutil.rmtree(folder, ignore_errors=True)


def wait_exit(pid, seconds):
    try:
        h = win32api.OpenProcess(win32con.SYNCHRONIZE, False, pid)
    except pywintypes.error:
        return True  # уже закрылся
    try:
        return win32event.WaitForSingleObject(h, seconds * 1000) == win32event.WAIT_OBJECT_0
    finally:
        win32api.CloseHandle(h)


def put_back(old, root):
    bad = root.with_name(root.name + ".bad")
    shutil.rmtree(bad, ignore_errors=True)
    for _ in range(20):
        try:
            if root.exists():
                root.rename(bad)
            break
        except OSError:  # антивирус или закрывающаяся программа ещё держит файлы
            time.sleep(1)
    shutil.copytree(old, root, dirs_exist_ok=True)
    shutil.rmtree(bad, ignore_errors=True)


def helper(setup, pid, root, data, *extra, patience=90):
    """Работает из копии прежней программы: установка, проверка запуска, возврат при сбое."""
    setup, root, data = Path(setup), Path(root), Path(data)
    folder, exe = setup.parent, root / Path(sys.executable).name
    busy, mark = folder / "busy", folder / "started"
    busy.touch()
    try:
        if not wait_exit(int(pid), 90):
            return "Yupi не закрылся"
        mark.unlink(missing_ok=True)
        new = None
        try:
            code = start(setup, "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", f"/DIR={root.parent}",
                         f"/LOG={folder / 'install.log'}").wait(600)
            if code == 0:
                new = start(exe, *extra)
                end = time.monotonic() + patience
                while time.monotonic() < end and not mark.exists() and new.poll() is None:
                    time.sleep(0.5)
        except (OSError, subprocess.TimeoutExpired):
            pass
        if mark.exists():
            return "ok"
        if new and new.poll() is None:
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(new.pid)], capture_output=True, creationflags=subprocess.CREATE_NO_WINDOW)
        put_back(ROOT, root)
        start(exe, "--returned", *extra)
        return "returned"
    finally:
        busy.unlink(missing_ok=True)
