"""Работа с PDF, картинками и документами Office.

Исходные файлы никогда не меняются: результат сохраняется рядом под новым именем.
"""
import io
import os
from pathlib import Path

import pymupdf
from PIL import Image, ImageOps

import extra
from core import EXCEL, IMG, KINDS, PDF, STATE, WORD, Problem, flat, free, open_pdf, pages_of, save_img

def describe(path):
    p = Path(path)
    out = {"path": str(p), "name": p.name, "size": p.stat().st_size, "ext": p.suffix.lower(), "info": ""}
    try:
        if out["ext"] in PDF:
            with pymupdf.open(p) as d:
                out["info"] = "защищён паролем" if d.needs_pass else f"страниц: {d.page_count}"
        elif out["ext"] in IMG:
            with Image.open(p) as im:
                out["info"] = f"{im.width} × {im.height}"
    except Exception:
        out["info"] = "не удалось прочитать"
    return out


# ---------- PDF ----------

def merge(paths, o):
    if len(paths) < 2:
        raise Problem("нужно хотя бы два файла")
    first = Path(paths[0])
    with pymupdf.open() as out:
        for p in paths:
            with open_pdf(p) as d:
                out.insert_pdf(d)
        dst = free(first.parent, f"{first.stem} (объединённый).pdf")
        out.save(dst, garbage=3, deflate=True)
    return [dst]


def extract(p, o):
    with open_pdf(p) as d:
        if o.get("mode") == "each":
            folder = free(p.parent, f"{p.stem} (по страницам)")
            folder.mkdir()
            for i in range(d.page_count):
                with pymupdf.open() as one:
                    one.insert_pdf(d, from_page=i, to_page=i)
                    one.save(folder / f"{p.stem} {i + 1:03}.pdf", garbage=3, deflate=True)
            return [folder]
        d.select(pages_of(o.get("pages", ""), d.page_count))
        dst = free(p.parent, f"{p.stem} (страницы).pdf")
        d.save(dst, garbage=3, deflate=True)
        return [dst]


def compress(p, o):
    dpi, quality = {"strong": (96, 50), "light": (200, 82)}.get(o.get("level"), (150, 70))
    with open_pdf(p) as d:
        d.rewrite_images(dpi_threshold=dpi + 20, dpi_target=dpi, quality=quality)
        dst = free(p.parent, f"{p.stem} (сжатый).pdf")
        d.save(dst, garbage=4, deflate=True, use_objstms=1)
    if dst.stat().st_size >= p.stat().st_size:
        dst.unlink()
        raise Problem("файл уже сжат, меньше не получится")
    return [dst]


def rotate(p, o):
    with open_pdf(p) as d:
        pick = pages_of(o["pages"], d.page_count) if o.get("pages", "").strip() else range(d.page_count)
        for i in pick:
            d[i].set_rotation((d[i].rotation + int(o.get("angle", 90))) % 360)
        dst = free(p.parent, f"{p.stem} (повёрнутый).pdf")
        d.save(dst)
    return [dst]


def pdf2img(p, o):
    ext, dpi = o.get("format", "png"), int(o.get("dpi", 150))
    with open_pdf(p) as d:
        many = d.page_count > 1
        folder = p.parent
        if many:
            folder = free(p.parent, f"{p.stem} (картинки)")
            folder.mkdir()
        for i, page in enumerate(d):
            dst = folder / f"{p.stem} {i + 1:03}.{ext}" if many else free(folder, f"{p.stem}.{ext}")
            pix = page.get_pixmap(dpi=dpi)
            pix.save(dst, jpg_quality=90) if ext == "jpg" else pix.save(dst)
        return [folder if many else dst]


def pdf2text(p, o):
    with open_pdf(p) as d:
        text = "\n\n".join(page.get_text().strip() for page in d).strip()
    if not text:
        raise Problem("в файле нет текста, похоже, это скан")
    dst = free(p.parent, f"{p.stem}.txt")
    dst.write_text(text, encoding="utf-8-sig")
    return [dst]


def lock(p, o):
    pw = o.get("password", "")
    if not pw:
        raise Problem("введи пароль")
    with open_pdf(p) as d:
        dst = free(p.parent, f"{p.stem} (с паролем).pdf")
        d.save(dst, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw=pw, owner_pw=pw)
    return [dst]


def unlock(p, o):
    with pymupdf.open(p) as d:
        if not d.needs_pass:
            raise Problem("на файле нет пароля")
        if not d.authenticate(o.get("password", "")):
            raise Problem("пароль не подошёл")
        dst = free(p.parent, f"{p.stem} (без пароля).pdf")
        d.save(dst, encryption=pymupdf.PDF_ENCRYPT_NONE)
    return [dst]


# ---------- Картинки ----------

def convert(p, o):
    with Image.open(p) as im:
        dst = free(p.parent, f"{p.stem}.{o.get('format', 'jpg')}")
        save_img(ImageOps.exif_transpose(im), dst, int(o.get("quality", 85)))
    return [dst]


def resize(p, o):
    side = int(o.get("side") or 0)
    if not 16 <= side <= 20000:
        raise Problem("размер должен быть от 16 до 20000 пикселей")
    with Image.open(p) as im:
        out = ImageOps.exif_transpose(im)
        if out.mode == "P":
            out = out.convert("RGBA")
        out.thumbnail((side, side), Image.Resampling.LANCZOS)  # только уменьшает
        ext = p.suffix.lower() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") else ".jpg"
        dst = free(p.parent, f"{p.stem} ({out.width}x{out.height}){ext}")
        save_img(out, dst, int(o.get("quality", 85)))
    return [dst]


def img2pdf(paths, o):
    first = Path(paths[0])
    with pymupdf.open() as doc:
        for p in paths:
            with Image.open(p) as im:
                buf = io.BytesIO()
                pic = flat(ImageOps.exif_transpose(im))
                pic.save(buf, "JPEG", quality=92)
            w, h = pic.size
            if o.get("page") == "fit":
                page = doc.new_page(width=w * 0.75, height=h * 0.75)
                box = page.rect
            else:
                page = doc.new_page(width=842 if w > h else 595, height=595 if w > h else 842)
                box = page.rect + (24, 24, -24, -24)
            page.insert_image(box, stream=buf.getvalue())
        dst = free(first.parent, f"{first.stem}.pdf")
        doc.save(dst, garbage=3, deflate=True)
    return [dst]


# ---------- Office ----------

def office(name):
    import win32com.client
    try:
        app = win32com.client.DispatchEx(name)
    except Exception:
        raise Problem(f"не удалось запустить {name.split('.')[0]}")
    try:
        app.AutomationSecurity = 3  # макросы в открываемых файлах не запускаются
    except Exception:
        pass
    return app


def doc2pdf(p, o):
    dst = free(p.parent, f"{p.stem}.pdf")
    ext = p.suffix.lower()
    if ext in WORD:
        app = office("Word.Application")
        try:
            app.DisplayAlerts = 0
            d = app.Documents.Open(str(p), False, True, False)
            d.ExportAsFixedFormat(str(dst), 17)
            d.Close(0)
        finally:
            app.Quit(0)
    elif ext in EXCEL:
        app = office("Excel.Application")
        try:
            app.DisplayAlerts = False
            d = app.Workbooks.Open(str(p), 0, True)
            d.ExportAsFixedFormat(0, str(dst))
            d.Close(False)
        finally:
            app.Quit()
    else:
        app = office("PowerPoint.Application")
        try:
            d = app.Presentations.Open(str(p), True, False, False)
            d.SaveAs(str(dst), 32)
            d.Close()
        finally:
            # PowerPoint всегда один: не закрываем, если в нём открыты презентации пользователя
            if app.Presentations.Count == 0:
                app.Quit()
    return [dst]


def pdf2word(p, o):
    open_pdf(p).close()
    dst = free(p.parent, f"{p.stem}.docx")
    app = office("Word.Application")
    try:
        app.DisplayAlerts = 0
        d = app.Documents.Open(str(p), False, True, False)
        d.SaveAs2(str(dst), 16)
        d.Close(0)
    finally:
        app.Quit(0)
    return [dst]


# имя: (функция, вид файлов, все файлы сразу)
TOOLS = {
    "merge": (merge, "pdf", True), "extract": (extract, "pdf", False), "compress": (compress, "pdf", False),
    "rotate": (rotate, "pdf", False), "pdf2img": (pdf2img, "pdf", False), "pdf2word": (pdf2word, "pdf", False),
    "pdf2text": (pdf2text, "pdf", False), "lock": (lock, "pdf", False), "unlock": (unlock, "pdf", False),
    "convert": (convert, "img", False), "resize": (resize, "img", False), "img2pdf": (img2pdf, "img", True),
    "doc2pdf": (doc2pdf, "doc", False),
    **extra.TOOLS,
}


def item(r):
    if isinstance(r, dict):
        return r
    return {"path": str(r), "name": r.name, "folder": r.is_dir(), "size": 0 if r.is_dir() else r.stat().st_size}


def run(tool, paths, options):
    """Возвращает {done: [результаты], errors: [текст]}."""
    import pythoncom
    fn, kind, together = TOOLS[tool]
    paths = [Path(p) for p in paths]
    jobs = [paths] if together else paths
    done, errors = [], []
    STATE.update(note="", cancel=False)
    pythoncom.CoInitialize()
    try:
        for n, job in enumerate(jobs):
            who = "" if together else f"{job.name}: "
            STATE["note"] = f"{n + 1} из {len(jobs)}" if len(jobs) > 1 else ""
            try:
                extra.check_cancel()
                for p in (job if together else [job]):
                    name = f"{p.name}: " if together else ""
                    if kind and KINDS[kind] and p.suffix.lower() not in KINDS[kind]:
                        raise Problem(name + "этот тип файла не подходит")
                    if not p.is_file():
                        raise Problem(name + "файл не найден")
                done += [item(r) for r in fn(job, options)]
            except Problem as e:
                errors.append(who + str(e))
                if STATE["cancel"]:
                    break
            except PermissionError:
                errors.append(who + "нет доступа к файлу или папке")
            except Exception as e:
                errors.append(who + f"не получилось ({type(e).__name__})")
    finally:
        pythoncom.CoUninitialize()
        STATE["note"] = ""
    return {"done": done, "errors": errors}


def cancel():
    STATE["cancel"] = True
    if STATE["proc"]:
        STATE["proc"].terminate()


def expand(paths):
    """Из перетащенных папок берём файлы внутри (без вложенных папок)."""
    for p in map(Path, paths):
        if p.is_dir():
            yield from sorted(x for x in p.iterdir() if x.is_file())
        elif p.is_file():
            yield p


def reveal(path):
    import subprocess
    subprocess.Popen(f'explorer /select,"{os.path.normpath(path)}"')
