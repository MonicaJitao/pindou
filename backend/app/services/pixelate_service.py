import json
import math
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image

PALETTES_DIR = Path(__file__).parent.parent / "data" / "palettes"


def load_palette(palette_id: str) -> list[dict]:
    """Load palette colors from JSON file. Returns list of color dicts."""
    palette_file = PALETTES_DIR / f"{palette_id}.json"
    if not palette_file.exists():
        raise FileNotFoundError(f"Palette '{palette_id}' not found")
    with open(palette_file, encoding="utf-8") as f:
        data = json.load(f)
    return data["colors"]


def list_palettes() -> list[dict]:
    """Return summary info for all available palettes."""
    result = []
    for path in sorted(PALETTES_DIR.glob("*.json")):
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        result.append({
            "id": data["id"],
            "name": data["name"],
            "brand": data["brand"],
            "color_count": len(data["colors"]),
        })
    return result


# ── CIE LAB conversion ────────────────────────────────────────────────────────

def _linearize(c: float) -> float:
    """sRGB channel [0,1] → linear light."""
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _f(t: float) -> float:
    """CIE XYZ → LAB helper."""
    return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116


# D65 white point
_WX, _WY, _WZ = 0.95047, 1.00000, 1.08883


def rgb_to_lab(r: int, g: int, b: int) -> tuple[float, float, float]:
    """Convert sRGB (0-255) to CIE LAB."""
    rl = _linearize(r / 255)
    gl = _linearize(g / 255)
    bl = _linearize(b / 255)

    # sRGB → XYZ (D65)
    x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / _WX
    y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / _WY
    z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / _WZ

    fx, fy, fz = _f(x), _f(y), _f(z)
    L = 116 * fy - 16
    a = 500 * (fx - fy)
    b_val = 200 * (fy - fz)
    return L, a, b_val


def _build_palette_lab(palette: list[dict]) -> np.ndarray:
    """Pre-compute LAB array for all palette colors. Shape: (N, 3)."""
    lab_list = [rgb_to_lab(c["r"], c["g"], c["b"]) for c in palette]
    return np.array(lab_list, dtype=np.float32)


def find_nearest_color(pixel_lab: tuple[float, float, float],
                       palette_lab: np.ndarray) -> int:
    """Return index of closest palette color using CIE76 distance."""
    diff = palette_lab - np.array(pixel_lab, dtype=np.float32)
    distances = np.sum(diff ** 2, axis=1)
    return int(np.argmin(distances))


# ── Quantization ──────────────────────────────────────────────────────────────

def quantize_image(
    img: Image.Image,
    board_w: int,
    board_h: int,
    palette: list[dict],
    max_colors: int,
) -> tuple[list[list[str]], list[dict]]:
    """
    Resize image to board dimensions, map each pixel to nearest palette color.
    Transparent pixels (alpha < 128) are marked as "" (no bead).

    Uses a two-pass strategy: first pass maps with full palette to find the
    most-used colors, second pass re-maps using only the top max_colors.

    Returns:
        pixel_grid: 2-D list [row][col] of color codes, shape (board_h, board_w)
        color_stats: list of {code, name, hex, count} sorted by count desc
    """
    max_colors = max(1, max_colors)

    # ── 等比缩放：计算保持宽高比的目标尺寸 ──
    src_w, src_h = img.size
    scale = min(board_w / src_w, board_h / src_h)
    fit_w = min(max(1, round(src_w * scale)), board_w)
    fit_h = min(max(1, round(src_h * scale)), board_h)

    # ── 缩放图像到 fit 尺寸 ──
    alpha_mask: Optional[np.ndarray] = None
    if "A" in img.getbands():
        rgba = img.convert("RGBA").resize((fit_w, fit_h), Image.LANCZOS)
        alpha_mask = np.array(rgba)[:, :, 3]
        resized = rgba.convert("RGB")
    else:
        resized = img.convert("RGB").resize((fit_w, fit_h), Image.LANCZOS)

    pixels = np.array(resized, dtype=np.float32)

    # ── 居中放置，填充空白区域 ──
    offset_x = (board_w - fit_w) // 2
    offset_y = (board_h - fit_h) // 2

    # ── 第一遍：用完整调色板映射，统计频次 ──
    full_palette_lab = _build_palette_lab(palette)
    first_pass: list[list[int]] = []
    color_counts: dict[int, int] = {}

    for row in range(board_h):
        row_indices: list[int] = []
        for col in range(board_w):
            img_row = row - offset_y
            img_col = col - offset_x
            if img_row < 0 or img_row >= fit_h or img_col < 0 or img_col >= fit_w:
                row_indices.append(-1)
                continue
            if alpha_mask is not None and alpha_mask[img_row, img_col] < 128:
                row_indices.append(-1)
                continue
            r, g, b = pixels[img_row, img_col]
            lab = rgb_to_lab(int(r), int(g), int(b))
            idx = find_nearest_color(lab, full_palette_lab)
            row_indices.append(idx)
            color_counts[idx] = color_counts.get(idx, 0) + 1
        first_pass.append(row_indices)

    # ── 筛选：取频次最高的前 max_colors 种 ──
    if len(color_counts) <= max_colors:
        final_palette = palette
        final_palette_lab = full_palette_lab
    else:
        top_indices = sorted(
            color_counts.keys(),
            key=lambda idx: (-color_counts[idx], idx),
        )[:max_colors]
        final_palette = [palette[i] for i in top_indices]
        final_palette_lab = _build_palette_lab(final_palette)

    # ── 最终映射 ──
    grid: list[list[str]] = []
    for row in range(board_h):
        grid_row: list[str] = []
        for col in range(board_w):
            img_row = row - offset_y
            img_col = col - offset_x
            if img_row < 0 or img_row >= fit_h or img_col < 0 or img_col >= fit_w:
                grid_row.append("")
                continue
            if alpha_mask is not None and alpha_mask[img_row, img_col] < 128:
                grid_row.append("")
                continue
            r, g, b = pixels[img_row, img_col]
            lab = rgb_to_lab(int(r), int(g), int(b))
            idx = find_nearest_color(lab, final_palette_lab)
            grid_row.append(final_palette[idx]["code"])
        grid.append(grid_row)

    color_stats = get_color_stats(grid, palette)
    return grid, color_stats


def get_color_stats(
    pixel_grid: list[list[str]],
    palette: list[dict],
) -> list[dict]:
    """
    Count occurrences of each color code in pixel_grid.
    Empty cells ("") are skipped.
    Returns list of {code, name, hex, count} sorted by count descending.
    """
    code_to_info = {c["code"]: c for c in palette}
    counts: dict[str, int] = {}
    for row in pixel_grid:
        for code in row:
            if code == "":
                continue
            counts[code] = counts.get(code, 0) + 1

    stats = []
    for code, count in counts.items():
        info = code_to_info.get(code, {})
        stats.append({
            "code": code,
            "name": info.get("name", code),
            "hex": info.get("hex", "#000000"),
            "count": count,
        })
    stats.sort(key=lambda x: x["count"], reverse=True)
    return stats
