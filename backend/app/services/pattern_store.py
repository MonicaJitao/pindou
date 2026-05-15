import json
import os
import uuid
from pathlib import Path

TEMP_DIR = Path(os.getenv("TEMP_DIR", "./temp"))
PATTERNS_DIR = TEMP_DIR / "patterns"


def _ensure_dir():
    PATTERNS_DIR.mkdir(parents=True, exist_ok=True)


def save_pattern(result: dict) -> str:
    """
    保存像素化结果到 temp/patterns/{pattern_id}.json。
    result 必须包含 source_image_id, board_w, board_h, palette_id, pixel_grid, color_stats。
    自动生成 pattern_id 并写入 result，返回 pattern_id。
    """
    _ensure_dir()
    pattern_id = str(uuid.uuid4())
    result["pattern_id"] = pattern_id
    path = PATTERNS_DIR / f"{pattern_id}.json"
    path.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    return pattern_id


def load_pattern(pattern_id: str) -> dict:
    """加载已保存的 pattern JSON，pattern_id 不存在时抛出 FileNotFoundError。"""
    path = PATTERNS_DIR / f"{pattern_id}.json"
    if not path.exists():
        raise FileNotFoundError(f"pattern_id 不存在：{pattern_id}")
    return json.loads(path.read_text(encoding="utf-8"))
