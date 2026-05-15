from fastapi import APIRouter, HTTPException
from app.services.pixelate_service import list_palettes, load_palette

router = APIRouter(prefix="/api/palettes", tags=["palettes"])


@router.get("")
def get_palettes():
    """List all available palettes with summary info."""
    return list_palettes()


@router.get("/{palette_id}/colors")
def get_palette_colors(palette_id: str):
    """Return full color list for a palette."""
    try:
        colors = load_palette(palette_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"Palette '{palette_id}' not found")
    return colors
