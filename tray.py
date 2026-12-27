"""Значок в трее, показ окна и автозапуск."""
import subprocess
import sys
import threading
import winreg
from pathlib import Path

import win32con
import win32gui

HERE = Path(__file__).parent
ICON = str(HERE / "ui" / "yupi.ico")
RUN = r"Software\Microsoft\Windows\CurrentVersion\Run"
WORDS = {"ru": ("Открыть Yupi", "Выйти"), "sr": ("Otvori Yupi", "Izađi"), "en": ("Open Yupi", "Exit")}


def on_ui(window, act):
    from System import Action
    window.native.BeginInvoke(Action(act))


def show(window):
    """Показывает окно, где бы оно ни было: в трее, свёрнуто или под другими."""
    def act():
        form = window.native
        form.Show()
        h = form.Handle.ToInt64()
        if win32gui.IsIconic(h):
            win32gui.ShowWindow(h, win32con.SW_RESTORE)
        try:
            win32gui.SetForegroundWindow(h)
        except win32gui.error:
            pass  # Windows не отдала фокус, окно мигнёт на панели задач
    on_ui(window, act)


class Tray:
    def __init__(self, window, lang, leave, hidden):
        """lang() возвращает язык интерфейса, leave() закрывает программу совсем, hidden(bool) узнаёт, что окно спрятано."""
        self.window, self.icon = window, None
        on_ui(window, lambda: self._build(lang, leave, hidden))

    def _build(self, lang, leave, hidden):
        from System.Drawing import Icon
        from System.Windows.Forms import ContextMenuStrip, MouseButtons, NotifyIcon
        menu = ContextMenuStrip()
        items = [menu.Items.Add(t) for t in WORDS["ru"]]
        items[0].Click += lambda *_: show(self.window)
        items[1].Click += lambda *_: leave()

        def words(*_):
            for item, text in zip(items, WORDS.get(lang(), WORDS["ru"])):
                item.Text = text

        def click(_, e):
            if e.Button == MouseButtons.Left:
                show(self.window)

        menu.Opening += words
        icon = NotifyIcon()
        icon.Icon, icon.Text, icon.ContextMenuStrip = Icon(ICON), self.window.title, menu
        icon.MouseClick += click
        icon.Visible = True
        self.icon = icon

        def seen(*_):  # в другом потоке: страница отвечает через этот же
            threading.Thread(target=hidden, args=(not self.window.native.Visible,), daemon=True).start()

        self.window.native.VisibleChanged += seen
        seen()

    def remove(self):
        if self.icon:
            icon, self.icon = self.icon, None
            on_ui(self.window, icon.Dispose)  # иначе значок останется висеть, пока на него не наведут мышь


def command():
    if getattr(sys, "frozen", False):
        return subprocess.list2cmdline([sys.executable, "--tray"])
    return subprocess.list2cmdline([str(Path(sys.executable).with_name("pythonw.exe")), str(HERE / "app.py"), "--tray"])


def autostart(on=None, name="Yupi"):
    """Узнаёт или меняет запуск вместе с Windows."""
    with winreg.CreateKeyEx(winreg.HKEY_CURRENT_USER, RUN, 0, winreg.KEY_READ | winreg.KEY_WRITE) as k:
        if on:
            winreg.SetValueEx(k, name, 0, winreg.REG_SZ, command())
        elif on is False:
            try:
                winreg.DeleteValue(k, name)
            except FileNotFoundError:
                pass
        try:
            return bool(winreg.QueryValueEx(k, name)[0])
        except FileNotFoundError:
            return False
