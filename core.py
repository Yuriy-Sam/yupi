"""Общее для всех инструментов: типы файлов, открытие, сохранение."""
import re
from pathlib import Path

import pillow_heif
import pymupdf
from PIL import Image

pillow_heif.register_heif_opener()

PDF = (".pdf",)
IMG = (".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif", ".tif", ".tiff", ".heic", ".heif")
WORD = (".doc", ".docx", ".rtf", ".odt")
EXCEL = (".xls", ".xlsx", ".xlsm", ".csv", ".ods")
SLIDES = (".ppt", ".pptx", ".odp")
VIDEO = (".mp4", ".mkv", ".mov", ".avi", ".webm", ".wmv", ".m4v", ".mpg", ".mpeg", ".3gp", ".ts")
AUDIO = (".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg", ".opus", ".wma")
KINDS = {"pdf": PDF, "img": IMG, "doc": WORD + EXCEL + SLIDES, "scan": PDF + IMG,
         "media": VIDEO + AUDIO, "zip": (".zip",), "any": None}

# что происходит сейчас: интерфейс опрашивает note, кнопка «Стоп» ставит cancel
STATE = {"note": "", "cancel": False, "proc": None}


class Problem(Exception):
    """Ошибка с понятным пользователю текстом."""


def free(folder, name):
    """Путь, который ещё не занят: «имя.pdf», «имя (2).pdf»…"""
    p = Path(folder) / name
    n = 2
    while p.exists():
        p = Path(folder) / f"{Path(name).stem} ({n}){Path(name).suffix}"
        n += 1
    return p


def open_pdf(path):
    d = pymupdf.open(path)
    if d.needs_pass:
        d.close()
        raise Problem("файл защищён паролем, сначала сними пароль")
    return d


def pages_of(text, total):
    """«1-3, 5, 8-» → [0, 1, 2, 4, 7, …]"""
    out = []
    for part in re.split(r"[,;\s]+", re.sub(r"\s*[-–—]\s*", "-", text.strip())):
        m = re.fullmatch(r"(\d+)(-(\d*))?", part)
        if not m:
            raise Problem("напиши страницы так: 1-3, 5, 8-")
        a = int(m[1])
        b = a if not m[2] else int(m[3]) if m[3] else total
        if not 1 <= a <= b <= total:
            raise Problem(f"в файле страниц: {total}, а указано «{part}»")
        out += range(a - 1, b)
    return out


def flat(im):
    """Для форматов без прозрачности кладём картинку на белый фон."""
    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.getchannel("A"))
        return bg
    return im.convert("RGB")


def save_img(im, dst, quality=85):
    ext = dst.suffix.lower()
    icc = im.info.get("icc_profile")
    if ext in (".jpg", ".jpeg"):
        flat(im).save(dst, "JPEG", quality=quality, optimize=True, icc_profile=icc)
    elif ext == ".webp":
        im.convert("RGBA" if "A" in im.mode or "transparency" in im.info else "RGB").save(dst, "WEBP", quality=quality, icc_profile=icc)
    elif ext == ".ico":
        im = im.convert("RGBA")
        side = max(im.size)
        sq = Image.new("RGBA", (side, side))
        sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
        sq.save(dst, "ICO", sizes=[(s, s) for s in (16, 32, 48, 64, 128, 256) if s <= max(side, 16)])
    elif ext == ".bmp":
        flat(im).save(dst)
    else:
        im.save(dst, optimize=True) if ext == ".png" else im.save(dst)
