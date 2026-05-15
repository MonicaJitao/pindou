import os
import uuid
import base64
import time
from io import BytesIO
from pathlib import Path
from PIL import Image

TEMP_DIR = Path(os.getenv("TEMP_DIR", "./temp"))
IMAGES_DIR = TEMP_DIR / "images"
PATTERNS_DIR = TEMP_DIR / "patterns"

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


def _ensure_dirs():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    PATTERNS_DIR.mkdir(parents=True, exist_ok=True)


def save_temp_image(file_bytes: bytes, ext: str) -> str:
    """保存上传图片到 temp/images/{uuid}.{ext}，返回 image_id（不含扩展名）。"""
    _ensure_dirs()
    ext = ext.lower().lstrip(".")
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"不支持的图片格式：{ext}，仅支持 jpg/png/webp")
    image_id = str(uuid.uuid4())
    file_path = IMAGES_DIR / f"{image_id}.{ext}"
    file_path.write_bytes(file_bytes)
    return image_id


def _find_image_path(image_id: str) -> Path:
    """按 image_id 查找实际文件（扩展名未知）。"""
    for ext in ALLOWED_EXTENSIONS:
        p = IMAGES_DIR / f"{image_id}.{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(f"image_id 不存在：{image_id}")


def load_temp_image(image_id: str) -> Image.Image:
    """加载临时图片，返回 PIL Image（RGB 模式）。"""
    path = _find_image_path(image_id)
    img = Image.open(path)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    return img


def image_to_base64(img: Image.Image, fmt: str = "PNG") -> str:
    """将 PIL Image 转为 base64 data URI 字符串。"""
    buf = BytesIO()
    save_img = img.convert("RGB") if fmt == "JPEG" and img.mode == "RGBA" else img
    save_img.save(buf, format=fmt)
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    mime = "image/png" if fmt == "PNG" else "image/jpeg"
    return f"data:{mime};base64,{b64}"


def save_preview_image(img: Image.Image, name: str) -> str:
    """将预览图保存到 temp/images/{name}.png，返回静态访问路径。"""
    _ensure_dirs()
    path = IMAGES_DIR / f"{name}.png"
    img.save(path, format="PNG")
    return f"/temp/images/{name}.png"


def cleanup_old_temps(max_age_hours: int = 24):
    """清理超过 max_age_hours 的临时文件。"""
    cutoff = time.time() - max_age_hours * 3600
    for directory in (IMAGES_DIR, PATTERNS_DIR):
        if not directory.exists():
            continue
        for f in directory.iterdir():
            if f.is_file() and f.stat().st_mtime < cutoff:
                f.unlink(missing_ok=True)
