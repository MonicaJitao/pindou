from fastapi import APIRouter, HTTPException

from app.models.image_models import ColorStat, PatternDetail
from app.services import pattern_store

router = APIRouter(prefix="/api/patterns", tags=["patterns"])


@router.get("/{pattern_id}", response_model=PatternDetail)
def get_pattern(pattern_id: str):
    try:
        data = pattern_store.load_pattern(pattern_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"pattern_id 不存在：{pattern_id}")

    return PatternDetail(
        pattern_id=data["pattern_id"],
        source_image_id=data["source_image_id"],
        board_w=data["board_w"],
        board_h=data["board_h"],
        palette_id=data["palette_id"],
        pixel_grid=data["pixel_grid"],
        color_stats=[ColorStat(**s) for s in data["color_stats"]],
    )

# Agent 6: POST /api/patterns/{pattern_id}/export/png 在此文件补充
