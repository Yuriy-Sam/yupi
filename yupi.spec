# Сборка: .venv\Scripts\pyinstaller yupi.spec --noconfirm
from PyInstaller.utils.hooks import collect_submodules

a = Analysis(["app.py"], datas=[("ui", "ui"), ("models", "models"), ("version.txt", ".")],
             hiddenimports=collect_submodules("winrt") + ["win32timezone"],
             excludes=["tkinter", "pytest", "setuptools", "pip"])
exe = EXE(PYZ(a.pure), a.scripts, exclude_binaries=True, name="Yupi", icon="ui/yupi.ico", console=False, upx=False)
COLLECT(exe, a.binaries, a.datas, name="program", upx=False)
