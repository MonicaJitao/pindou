import os
import logging
from app.utils.image_utils import _find_image_path, save_temp_image

logger = logging.getLogger(__name__)

# 可通过环境变量切换模型；birefnet-general 质量最好，u2net 更轻量
REMBG_MODEL = os.getenv("REMBG_MODEL", "birefnet-general")

_session = None


def _get_session():
    """懒加载 rembg session，首次调用会下载模型（~170MB）。"""
    global _session
    if _session is None:
        from rembg import new_session  # 延迟导入，避免未安装时影响启动
        logger.info(f"正在加载 rembg 模型: {REMBG_MODEL}（首次运行会下载模型文件）")
        _session = new_session(REMBG_MODEL)
        logger.info("rembg 模型加载完成")
    return _session


def remove_background(image_id: str) -> str:
    """
    对指定 image_id 的图片执行抠图，返回新的 image_id（PNG 格式，含透明通道）。

    首次调用会从 HuggingFace 下载模型到 ~/.u2net/，需要网络连接。
    CPU 路径默认可用；如需 GPU 加速，安装 onnxruntime-gpu 并设置 REMBG_MODEL 环境变量。
    """
    from rembg import remove  # 延迟导入

    path = _find_image_path(image_id)
    input_bytes = path.read_bytes()

    session = _get_session()
    logger.info(f"开始抠图: image_id={image_id}, model={REMBG_MODEL}")
    output_bytes = remove(input_bytes, session=session)
    logger.info(f"抠图完成: image_id={image_id}")

    # 保存为 PNG（保留透明通道）
    new_image_id = save_temp_image(output_bytes, "png")
    return new_image_id
