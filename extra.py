"""Сканы, подписи, страницы PDF, видео и звук, фото, файлы, QR-коды."""
import hashlib
import io
import os
import re
import shutil
import subprocess
import uuid
import zipfile
from datetime import datetime
from functools import lru_cache
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops, ImageOps

from core import IMG, STATE, VIDEO, Problem, flat, free, open_pdf, pages_of, save_img

HERE = Path(__file__).parent
TESSDATA = str(HERE / "models" / "tessdata")
FONT = str(Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts" / "arial.ttf")


def check_cancel():
    if STATE["cancel"]:
        raise Problem("остановлено")


# ---------- Сканы ----------

def ocr(p, o):
    lang = o.get("lang", "rus+eng")
    if p.suffix.lower() in IMG:
        src = pymupdf.open()
        with Image.open(p) as im:
            pic = flat(ImageOps.exif_transpose(im))
            buf = io.BytesIO()
            pic.save(buf, "JPEG", quality=95)
        k = 842 / max(pic.size)
        page = src.new_page(width=pic.width * k, height=pic.height * k)
        page.insert_image(page.rect, stream=buf.getvalue())
    else:
        src = open_pdf(p)
    with src, pymupdf.open() as out:
        for i, page in enumerate(src):
            check_cancel()
            STATE["note"] = f"страница {i + 1} из {src.page_count}"
            if page.get_text().strip():  # текст уже есть, страницу не трогаем
                out.insert_pdf(src, from_page=i, to_page=i)
                continue
            pix = page.get_pixmap(dpi=300, alpha=False)
            with pymupdf.open("pdf", pix.pdfocr_tobytes(language=lang, tessdata=TESSDATA)) as one:
                out.insert_pdf(one)
        text = "\n\n".join(page.get_text().strip() for page in out).strip()
        if not text:
            raise Problem("текст не распознан")
        if o.get("out") == "txt":
            dst = free(p.parent, f"{p.stem} (текст).txt")
            dst.write_text(text, encoding="utf-8-sig")
        else:
            out.rewrite_images(dpi_threshold=220, dpi_target=200, quality=80)
            dst = free(p.parent, f"{p.stem} (распознанный).pdf")
            out.save(dst, garbage=4, deflate=True)
    return [dst]


# ---------- Подпись, текст, номера, водяной знак ----------

def chosen(d, o, default="all"):
    text = o.get("pages", "").strip()
    if text:
        return pages_of(text, d.page_count)
    return [d.page_count - 1] if default == "last" else range(d.page_count)


def place(rect, w, h, pos, gap=36):
    x = {"l": rect.x0 + gap, "c": (rect.x0 + rect.x1 - w) / 2, "r": rect.x1 - gap - w}[pos[1]]
    y = {"t": rect.y0 + gap, "m": (rect.y0 + rect.y1 - h) / 2, "b": rect.y1 - gap - h}[pos[0]]
    return pymupdf.Rect(x, y, x + w, y + h)


def ready_page(page):
    page.remove_rotation()
    page.wrap_contents()
    return page


def font_name():
    # имя каждый раз новое: в файле может остаться урезанный шрифт от прошлой надписи
    return "f" + uuid.uuid4().hex[:8]


def put_text(page, text, pos, size, font, gap=36):
    w = pymupdf.Font(fontfile=FONT).text_length(text, size)
    r = place(page.rect, w, size, pos, gap)
    page.insert_text((r.x0, r.y1 - size * 0.2), text, fontsize=size, fontname=font, fontfile=FONT)


def sign(p, o):
    pic = o.get("image")
    if not pic or Path(pic).suffix.lower() not in IMG:
        raise Problem("выбери картинку с подписью или печатью")
    with Image.open(pic) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
    if o.get("white") == "yes":  # белая бумага становится прозрачной
        ink = ImageOps.invert(im.convert("L")).point(lambda v: min(255, max(0, v - 40) * 2))
        im.putalpha(ImageChops.multiply(ink, im.getchannel("A")))
    box = im.getchannel("A").getbbox()
    if not box:
        raise Problem("картинка с подписью пустая")
    im = im.crop(box)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    with open_pdf(p) as d:
        for i in chosen(d, o, "last"):
            page = ready_page(d[i])
            w = page.rect.width * int(o.get("width", 25)) / 100
            page.insert_image(place(page.rect, w, w * im.height / im.width, o.get("pos", "br")), stream=buf.getvalue())
        dst = free(p.parent, f"{p.stem} (подписанный).pdf")
        d.save(dst, garbage=3, deflate=True)
    return [dst]


def stamp(p, o):
    text = o.get("text", "").strip()
    if not text:
        raise Problem("напиши текст")
    font = font_name()
    with open_pdf(p) as d:
        for i in chosen(d, o, "last"):
            put_text(ready_page(d[i]), text, o.get("pos", "br"), int(o.get("size", 12)), font)
        dst = free(p.parent, f"{p.stem} (с текстом).pdf")
        d.subset_fonts()
        d.save(dst, garbage=3, deflate=True)
    return [dst]


def number(p, o):
    font = font_name()
    with open_pdf(p) as d:
        for i in range(d.page_count):
            text = f"{i + 1} / {d.page_count}" if o.get("style") == "total" else str(i + 1)
            put_text(ready_page(d[i]), text, o.get("pos", "bc"), 10, font, 22)
        dst = free(p.parent, f"{p.stem} (с номерами).pdf")
        d.subset_fonts()
        d.save(dst, garbage=3, deflate=True)
    return [dst]


def watermark(p, o):
    text = o.get("text", "").strip()
    if not text:
        raise Problem("напиши текст водяного знака")
    unit = pymupdf.Font(fontfile=FONT).text_length(text, 1)
    font = font_name()
    with open_pdf(p) as d:
        for page in d:
            r = ready_page(page).rect
            size = min(120, 0.75 * (r.width ** 2 + r.height ** 2) ** 0.5 / unit)
            mid = (r.tl + r.br) / 2
            page.insert_text((mid.x - unit * size / 2, mid.y + size * 0.35), text, fontsize=size, fontname=font,
                             fontfile=FONT, color=(0.4, 0.4, 0.4), fill_opacity=int(o.get("alpha", 15)) / 100,
                             morph=(mid, pymupdf.Matrix(45)))
        dst = free(p.parent, f"{p.stem} (водяной знак).pdf")
        d.subset_fonts()
        d.save(dst, garbage=3, deflate=True)
    return [dst]


# ---------- Страницы ----------

def thumbs(path, start, count=20):
    import base64
    with open_pdf(path) as d:
        out = []
        for i in range(start, min(start + count, d.page_count)):
            k = 220 / max(d[i].rect.width, d[i].rect.height)
            jpg = d[i].get_pixmap(matrix=pymupdf.Matrix(k, k), alpha=False).tobytes("jpg", 75)
            out.append("data:image/jpeg;base64," + base64.b64encode(jpg).decode())
        return {"total": d.page_count, "pages": out}


def arrange(p, o):
    """order: [[номер страницы с нуля, поворот], …] в нужном порядке."""
    order = o.get("order") or []
    with open_pdf(p) as d:
        if not order or any(not 0 <= i < d.page_count for i, _ in order):
            raise Problem("нужна хотя бы одна страница")
        d.select([i for i, _ in order])
        for n, (_, turn) in enumerate(order):
            if turn % 360:
                d[n].set_rotation((d[n].rotation + turn) % 360)
        dst = free(p.parent, f"{p.stem} (изменённый).pdf")
        d.save(dst, garbage=3, deflate=True)
    return [dst]


# ---------- Видео и звук ----------

def ffmpeg(src, dst, args, before=()):
    import imageio_ffmpeg
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-nostdin", "-n", *before, "-i", str(src), *args,
           "-progress", "pipe:1", "-nostats", str(dst)]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8",
                            errors="replace", creationflags=subprocess.CREATE_NO_WINDOW)
    STATE["proc"] = proc
    total, log = 0, []
    try:
        for line in proc.stdout:
            if STATE["cancel"]:
                proc.terminate()
            if not total and (m := re.search(r"Duration: (\d+):(\d+):([\d.]+)", line)):
                total = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
            elif total and (m := re.match(r"out_time_us=(\d+)", line)):
                STATE["note"] = f"{min(99, int(int(m[1]) / 1e4 / total))}%"
            elif "=" not in line:
                log.append(line)
        code = proc.wait()
    finally:
        STATE["proc"] = None
    if code or not dst.exists() or not dst.stat().st_size:
        dst.unlink(missing_ok=True)
        check_cancel()
        tail = "".join(log[-12:])
        if "does not contain any stream" in tail or "matches no streams" in tail:
            raise Problem("в файле нет нужной дорожки")
        raise Problem("FFmpeg не смог обработать файл")
    return dst


H264 = ["-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"]
EVEN = "scale=trunc(iw/2)*2:trunc(ih/2)*2"
SOUND = {"mp3": ["-c:a", "libmp3lame", "-q:a", "2"], "m4a": ["-c:a", "aac", "-b:a", "192k"],
         "wav": ["-c:a", "pcm_s16le"], "ogg": ["-c:a", "libopus", "-b:a", "128k"]}


def need_video(p):
    if p.suffix.lower() not in VIDEO:
        raise Problem("это не видео")


def video(p, o):
    need_video(p)
    f = o.get("format", "mp4")
    args = {"mp4": ["-vf", EVEN, "-crf", "21", *H264],
            "webm": ["-c:v", "libvpx-vp9", "-crf", "32", "-b:v", "0", "-row-mt", "1", "-cpu-used", "4", "-c:a", "libopus"],
            "gif": ["-an", "-vf", "fps=12,scale='min(480,iw)':-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse"]}[f]
    return [ffmpeg(p, free(p.parent, f"{p.stem}.{f}"), args)]


def shrink(p, o):
    need_video(p)
    h = int(o.get("height", 720))
    dst = ffmpeg(p, free(p.parent, f"{p.stem} (сжатое).mp4"), ["-vf", f"scale=-2:'trunc(min({h},ih)/2)*2'", "-crf", "28", *H264])
    if dst.stat().st_size >= p.stat().st_size:
        dst.unlink()
        raise Problem("видео уже сжато, меньше не получится")
    return [dst]


def sound(p, o):
    f = o.get("format", "mp3")
    return [ffmpeg(p, free(p.parent, f"{p.stem}.{f}"), ["-vn", *SOUND[f]])]


def seconds(text):
    if not re.fullmatch(r"\d+(:[0-5]?\d){0,2}", text.strip()):
        raise Problem("время пиши так: 1:30 или 0:01:30")
    out = 0
    for part in text.strip().split(":"):
        out = out * 60 + int(part)
    return out


def trim(p, o):
    a = seconds(o.get("start") or "0")
    before = ["-ss", str(a)]
    if o.get("end", "").strip():
        b = seconds(o["end"])
        if b <= a:
            raise Problem("конец должен быть позже начала")
        before += ["-to", str(b)]
    if p.suffix.lower() in VIDEO:
        ext, args = "mp4", ["-vf", EVEN, "-crf", "20", *H264]
    else:
        ext = p.suffix.lower()[1:]
        ext = ext if ext in SOUND else "mp3"
        args = ["-vn", *SOUND[ext]]
    return [ffmpeg(p, free(p.parent, f"{p.stem} (фрагмент).{ext}"), args, before)]


# ---------- Фото ----------

def preview(path):
    import base64
    with Image.open(path) as im:
        im = flat(ImageOps.exif_transpose(im))
        size = im.size
        im.thumbnail((1000, 1000))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=80)
    return {"w": size[0], "h": size[1], "src": "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()}


def photo_ext(p):
    return p.suffix.lower() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") else ".jpg"


def crop(p, o):
    box = o.get("box")
    if not box:
        raise Problem("выдели мышкой область на картинке")
    with Image.open(p) as im:
        out = ImageOps.exif_transpose(im)
        w, h = out.size
        px = [round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)]
        if px[2] - px[0] < 1 or px[3] - px[1] < 1:
            raise Problem("область слишком маленькая")
        dst = free(p.parent, f"{p.stem} (обрезка){photo_ext(p)}")
        save_img(out.crop(px), dst, 95)
    return [dst]


@lru_cache(1)
def bg_model():
    import onnxruntime
    return onnxruntime.InferenceSession(str(HERE / "models" / "silueta.onnx"), providers=["CPUExecutionProvider"])


def nobg(p, o):
    import numpy as np
    with Image.open(p) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
    x = np.asarray(flat(im).resize((320, 320), Image.Resampling.LANCZOS), dtype=np.float32)
    x = (x / max(x.max(), 1) - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    net = bg_model()
    y = net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    y = (y - y.min()) / max(float(y.max() - y.min()), 1e-6)
    mask = Image.fromarray((y * 255).astype("uint8")).resize(im.size, Image.Resampling.LANCZOS)
    im.putalpha(ImageChops.multiply(mask, im.getchannel("A")))
    if o.get("back") == "white":
        im = flat(im)
    dst = free(p.parent, f"{p.stem} (без фона).png")
    im.save(dst)
    return [dst]


def clean(p, o):
    with Image.open(p) as im:
        out = ImageOps.exif_transpose(im)
        out = out.convert("RGBA" if "A" in out.mode or "transparency" in out.info else "RGB")
        icc = im.info.get("icc_profile")
        bare = Image.new(out.mode, out.size)
        bare.paste(out)
        if icc:  # цветовой профиль нужен для верных цветов, личных данных в нём нет
            bare.info["icc_profile"] = icc
        dst = free(p.parent, f"{p.stem} (без данных){photo_ext(p)}")
        save_img(bare, dst, 95)
    return [dst]


# ---------- Файлы ----------

LAST_RENAME = []


def rename(paths, o):
    names = o.get("names") or []
    if len(names) != len(paths):
        raise Problem("список имён не совпадает со списком файлов")
    targets = []
    for p, n in zip(paths, names):
        if not n.strip(" .") or n != n.strip(" ") or re.search(r'[<>:"/\\|?*\x00-\x1f]', n):
            raise Problem(f"такое имя не подходит: «{n}»")
        targets.append(p.with_name(n + p.suffix))
    low = [str(t).lower() for t in targets]
    if len(set(low)) < len(low):
        raise Problem("имена повторяются, добавь {n}")
    own = {str(p).lower() for p in paths}
    for t in targets:
        if t.exists() and str(t).lower() not in own:
            raise Problem(f"файл «{t.name}» уже есть")
    move(list(zip(paths, targets)))
    LAST_RENAME[:] = [(b, a) for a, b in zip(paths, targets)]
    return targets


def move(pairs):
    """Через временные имена, чтобы файлы могли поменяться именами. При ошибке всё возвращается."""
    steps = [(a, a.with_name(f"{uuid.uuid4().hex}.tmp")) for a, _ in pairs]
    steps += [(tmp, b) for (_, tmp), (_, b) in zip(steps, pairs)]
    made = []
    try:
        for a, b in steps:
            if b.exists():
                raise FileExistsError(b)
            a.rename(b)
            made.append((a, b))
    except OSError:
        for a, b in reversed(made):
            b.rename(a)
        raise Problem("файл занят другой программой, имена не изменены")


def undo_rename():
    if not LAST_RENAME:
        return False
    try:
        move(LAST_RENAME)
    except (Problem, OSError):
        return False
    LAST_RENAME.clear()
    return True


def digest(path, limit=None):
    h = hashlib.blake2b()
    with open(path, "rb") as f:
        if limit:
            h.update(f.read(limit))
        else:
            while chunk := f.read(1 << 20):
                check_cancel()
                h.update(chunk)
    return h.digest()


def split(paths, key):
    groups = {}
    for p in paths:
        try:
            groups.setdefault(key(p), []).append(p)
        except OSError:
            pass
    return [g for g in groups.values() if len(g) > 1]


def dupes(paths, o):
    root = o.get("folder")
    if not root or not os.path.isdir(root):
        raise Problem("выбери папку")
    sizes = {}
    n = 0
    for base, _, names in os.walk(root):
        check_cancel()
        for name in names:
            p = os.path.join(base, name)
            try:
                st = os.lstat(p)
            except OSError:
                continue
            # файлы OneDrive «только в облаке» не читаем, иначе они начнут скачиваться
            if st.st_size and not st.st_file_attributes & (0x400000 | 0x1000 | 0x400):
                sizes.setdefault(st.st_size, []).append(p)
                n += 1
        STATE["note"] = f"файлов: {n}"
    out = []
    for size, same in sizes.items():
        if len(same) > 1:
            check_cancel()
            for part in split(same, lambda p: digest(p, 65536)):
                out += [{"group": g, "size": size} for g in (split(part, digest) if size > 65536 else [part])]
    out.sort(key=lambda g: -g["size"] * (len(g["group"]) - 1))
    if not out:
        raise Problem("одинаковых файлов нет")
    waste = sum(g["size"] * (len(g["group"]) - 1) for g in out)
    return [{"waste": waste, "count": len(out)}] + out[:200]


def pack(paths, o):
    first = paths[0]
    name = o.get("name", "").strip() or first.stem
    if re.search(r'[<>:"/\\|?*]', name):
        raise Problem("в имени архива есть недопустимые символы")
    dst = free(first.parent, f"{name}.zip")
    used = set()
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as z:
        for p in paths:
            n, k = p.name, 2
            while n.lower() in used:
                n, k = f"{p.stem} ({k}){p.suffix}", k + 1
            used.add(n.lower())
            z.write(p, n)
    return [dst]


def unpack(p, o):
    try:
        z = zipfile.ZipFile(p, metadata_encoding="cp866")  # русские имена в старых архивах
    except zipfile.BadZipFile:
        raise Problem("архив повреждён")
    with z:
        if any(i.flag_bits & 1 for i in z.infolist()):
            raise Problem("архив с паролем не поддерживается")
        if sum(i.file_size for i in z.infolist()) > shutil.disk_usage(p.parent).free * 0.9:
            raise Problem("на диске не хватит места")
        dst = free(p.parent, p.stem)
        dst.mkdir()
        z.extractall(dst)
    return [dst]


# ---------- QR ----------

def qrmake(paths, o):
    import segno
    text = o.get("text", "").strip()
    if not text:
        raise Problem("напиши текст или ссылку")
    try:
        code = segno.make(text, error="m", micro=False)
    except segno.DataOverflowError:
        raise Problem("слишком длинный текст")
    folder = Path.home() / "Downloads"
    folder.mkdir(exist_ok=True)
    dst = free(folder, f"QR {datetime.now():%Y-%m-%d %H-%M-%S}.{o.get('format', 'png')}")
    code.save(str(dst), scale=12, border=4)
    return [{"path": str(dst), "name": dst.name, "size": dst.stat().st_size, "folder": False,
             "pic": code.png_data_uri(scale=6, border=4)}]


def qrread(p, o):
    import zxingcpp
    with Image.open(p) as im:
        found = zxingcpp.read_barcodes(flat(ImageOps.exif_transpose(im)))
    if not found:
        raise Problem("код не найден")
    return [{"text": r.text, "name": p.name} for r in found]


TOOLS = {
    "ocr": (ocr, "scan", False), "sign": (sign, "pdf", False), "stamp": (stamp, "pdf", False),
    "number": (number, "pdf", False), "watermark": (watermark, "pdf", False), "arrange": (arrange, "pdf", False),
    "video": (video, "media", False), "shrink": (shrink, "media", False), "sound": (sound, "media", False),
    "trim": (trim, "media", False), "crop": (crop, "img", False), "nobg": (nobg, "img", False),
    "clean": (clean, "img", False), "rename": (rename, "any", True), "dupes": (dupes, None, True),
    "pack": (pack, "any", True), "unpack": (unpack, "zip", False), "qrmake": (qrmake, None, True),
    "qrread": (qrread, "img", False),
}
