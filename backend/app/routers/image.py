from fastapi import APIRouter, File, HTTPException, UploadFile

from app.models.image_models import ColorStat, PatternResponse, PixelateRequest, UploadResponse
from app.services import pattern_store, pixelate_service
from app.utils.image_utils import (
    image_to_base64,
    load_temp_image,
    save_preview_image,
    save_temp_image,
)

router = APIRouter(prefix="/api/images", tags=["images"])

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}


@router.post("/upload", response_model=UploadResponse)
async def upload_image(file: UploadFile = File(...)):
    # 验证 content-type
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的文件类型：{file.content_type}，仅支持 jpg/png/webp",
        )

    # 验证扩展名
    filename = file.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        ext = file.content_type.split("/")[-1]  # 从 content-type 推断
        if ext == "jpeg":
            ext = "jpg"

    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="上传文件为空")

    try:
        image_id = save_temp_image(file_bytes, ext)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    img = load_temp_image(image_id)
    width, height = img.size
    preview_url = image_to_base64(img)

    return UploadResponse(
        image_id=image_id,
        width=width,
        height=height,
        preview_url=preview_url,
    )


@router.post("/{image_id}/pixelate", response_model=PatternResponse)
def pixelate_image(image_id: str, req: PixelateRequest):
    # 加载原图
    try:
        img = load_temp_image(image_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"image_id 不存在：{image_id}")

    # 加载调色板
    try:
        palette = pixelate_service.load_palette(req.palette_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"palette_id 不存在：{req.palette_id}")

    # 参数校验
    if req.board_w < 1 or req.board_h < 1:
        raise HTTPException(status_code=400, detail="board_w 和 board_h 必须大于 0")
    if req.max_colors < 1:
        raise HTTPException(status_code=400, detail="max_colors 必须大于 0")

    # 执行像素化
    pixel_grid, color_stats_raw = pixelate_service.quantize_image(
        img=img,
        board_w=req.board_w,
        board_h=req.board_h,
        palette=palette,
        max_colors=req.max_colors,
        dither=req.dither,
    )

    # 生成预览图（将 pixel_grid 渲染为小图存入 temp）
    preview_img = _render_preview(pixel_grid, palette, req.board_w, req.board_h)
    preview_name = f"preview_{image_id}_{req.board_w}x{req.board_h}"
    preview_url = save_preview_image(preview_img, preview_name)

    # 保存 pattern
    color_stats = [ColorStat(**s) for s in color_stats_raw]
    pattern_data = {
        "source_image_id": image_id,
        "board_w": req.board_w,
        "board_h": req.board_h,
        "palette_id": req.palette_id,
        "pixel_grid": pixel_grid,
        "color_stats": [s.model_dump() for s in color_stats],
    }
    pattern_id = pattern_store.save_pattern(pattern_data)

    return PatternResponse(
        pattern_id=pattern_id,
        source_image_id=image_id,
        board_w=req.board_w,
        board_h=req.board_h,
        palette_id=req.palette_id,
        preview_url=preview_url,
        pixel_grid=pixel_grid,
        color_stats=color_stats,
    )


def _render_preview(
    pixel_grid: list[list[str]],
    palette: list[dict],
    board_w: int,
    board_h: int,
    cell_size: int = 8,
):
    """将 pixel_grid 渲染为 PIL Image，每格 cell_size 像素。"""
    from PIL import Image as PILImage

    code_to_rgb = {c["code"]: (c["r"], c["g"], c["b"]) for c in palette}
    img = PILImage.new("RGB", (board_w * cell_size, board_h * cell_size), (255, 255, 255))
    pixels = img.load()
    for row_idx, row in enumerate(pixel_grid):
        for col_idx, code in enumerate(row):
            rgb = code_to_rgb.get(code, (200, 200, 200))
            for dy in range(cell_size):
                for dx in range(cell_size):
                    pixels[col_idx * cell_size + dx, row_idx * cell_size + dy] = rgb
    return img
