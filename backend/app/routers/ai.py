from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.utils.image_utils import image_to_base64, load_temp_image

router = APIRouter(prefix="/api/images", tags=["ai"])


class RemoveBgResponse(BaseModel):
    image_id: str
    preview_url: str


class BoardSize(BaseModel):
    w: int
    h: int


class AnalyzeResponse(BaseModel):
    subject: str
    style: str
    suggested_board_size: BoardSize
    suggested_max_colors: int
    description_zh: str


@router.post("/{image_id}/remove-bg", response_model=RemoveBgResponse)
async def remove_bg(image_id: str):
    """
    对指定图片执行 AI 抠图（rembg birefnet-general）。
    首次调用会下载模型文件（~170MB），请耐心等待。
    """
    try:
        from app.services.rembg_service import remove_background
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail="rembg 未安装。请运行：pip install rembg",
        )

    try:
        new_image_id = remove_background(image_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"image_id 不存在：{image_id}")
    except SystemExit:
        # rembg 在 onnxruntime 缺失时调用 sys.exit(1)，SystemExit 不是 Exception 子类
        raise HTTPException(
            status_code=503,
            detail="onnxruntime 未安装。请运行：pip install \"rembg[cpu]\"",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"抠图失败：{e}")

    img = load_temp_image(new_image_id)
    preview_url = image_to_base64(img)
    return RemoveBgResponse(image_id=new_image_id, preview_url=preview_url)


@router.post("/{image_id}/analyze", response_model=AnalyzeResponse)
async def analyze(image_id: str):
    """
    调用 Qwen VL 模型识别图片主题，返回拼豆参数建议。
    需要在 .env 中配置 DASHSCOPE_API_KEY。
    """
    try:
        from app.services.qwen_service import analyze_image
    except ImportError:
        raise HTTPException(
            status_code=503,
            detail="openai 未安装。请运行：pip install openai",
        )

    try:
        result = analyze_image(image_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"image_id 不存在：{image_id}")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"分析失败：{e}")

    return AnalyzeResponse(**result)
