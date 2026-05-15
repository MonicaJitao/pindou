from pydantic import BaseModel


# ── 上传响应 ──────────────────────────────────────────────────────────────────

class UploadResponse(BaseModel):
    image_id: str
    width: int
    height: int
    preview_url: str


# ── 像素化请求 ─────────────────────────────────────────────────────────────────

class PixelateRequest(BaseModel):
    board_w: int = 29
    board_h: int = 29
    palette_id: str = "sunmence"
    max_colors: int = 30
    dither: bool = False


# ── 颜色统计条目 ───────────────────────────────────────────────────────────────

class ColorStat(BaseModel):
    code: str
    name: str
    hex: str
    count: int


# ── 像素化响应（同时也是 pattern 查询响应）────────────────────────────────────

class PatternResponse(BaseModel):
    pattern_id: str
    source_image_id: str
    board_w: int
    board_h: int
    palette_id: str
    preview_url: str
    pixel_grid: list[list[str]]
    color_stats: list[ColorStat]


# ── GET /api/patterns/{pattern_id} 响应（不含 preview_url，从文件读取）────────

class PatternDetail(BaseModel):
    pattern_id: str
    source_image_id: str
    board_w: int
    board_h: int
    palette_id: str
    pixel_grid: list[list[str]]
    color_stats: list[ColorStat]
