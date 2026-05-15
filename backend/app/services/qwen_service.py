import os
import base64
import json
import re
import logging
from app.utils.image_utils import _find_image_path

logger = logging.getLogger(__name__)

DASHSCOPE_API_KEY = os.getenv("DASHSCOPE_API_KEY", "")
# 计划文档中称为 Qwen3.6-Plus；DashScope API 中对应的多模态模型 ID
QWEN_MODEL = os.getenv("QWEN_MODEL", "qwen-vl-plus")
DASHSCOPE_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1"

_ANALYZE_PROMPT = """你是一位拼豆（Perler Beads）图案设计专家。请分析这张图片，为将其转换为拼豆像素图案提供参数建议。

## 拼豆尺寸知识
- 标准单板 = 29×29 颗豆
- 可多板拼接，常见尺寸范围 20~100
- 尺寸决定细节程度：尺寸越大，能表现的细节越多

## 尺寸判断标准
- 简单图形（emoji、图标、文字、几何图案）：20~35
- 中等复杂度（卡通角色、简笔画动物、Logo）：36~58
- 较复杂（动漫人物全身、简单风景）：50~70
- 高复杂度（真人肖像、细节丰富的风景、多人场景）：70~100

## 颜色判断标准
- 单色/双色图案：5~10
- 简单卡通（扁平色块）：10~20
- 中等复杂度：20~35
- 写实照片/渐变丰富：35~60

## 要求
1. 根据图片内容复杂度和细节量选择合适尺寸
2. 考虑图片宽高比：竖版图 h > w，横版图 w > h，方形图 w ≈ h
3. 宽高比应大致保持原图比例（允许适当调整）
4. 严格以 JSON 格式返回，不要输出其他文字：

{
  "subject": "主体描述",
  "style": "风格（写实/卡通/简约/像素风等）",
  "suggested_board_size": {"w": 宽, "h": 高},
  "suggested_max_colors": 颜色数,
  "description_zh": "一句话中文描述"
}"""

_MIME_MAP = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def analyze_image(image_id: str) -> dict:
    """
    调用 Qwen VL 模型分析图片，返回主题识别结果。

    需要在 .env 中配置 DASHSCOPE_API_KEY。
    使用 OpenAI 兼容模式，base_url 指向 DashScope。
    """
    if not DASHSCOPE_API_KEY:
        raise ValueError("DASHSCOPE_API_KEY 未配置，请在 .env 文件中设置后重启服务")

    from openai import OpenAI  # 延迟导入

    path = _find_image_path(image_id)
    image_bytes = path.read_bytes()
    mime = _MIME_MAP.get(path.suffix.lower(), "image/jpeg")
    b64 = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{mime};base64,{b64}"

    client = OpenAI(api_key=DASHSCOPE_API_KEY, base_url=DASHSCOPE_BASE_URL)

    logger.info(f"调用 Qwen 分析图片: image_id={image_id}, model={QWEN_MODEL}")
    response = client.chat.completions.create(
        model=QWEN_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "image_url", "image_url": {"url": data_url}},
                    {"type": "text", "text": _ANALYZE_PROMPT},
                ],
            }
        ],
    )

    content = response.choices[0].message.content or ""
    logger.info(f"Qwen 返回内容: {content[:200]}")

    # 尝试直接解析，再尝试从文本中提取 JSON 块
    try:
        result = json.loads(content)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", content, re.DOTALL)
        if not match:
            raise ValueError(f"无法从 Qwen 响应中解析 JSON，原始内容：{content[:300]}")
        result = json.loads(match.group())

    return _normalize_result(result)


def _normalize_result(raw: dict) -> dict:
    """确保返回结构完整，缺失字段填充默认值，范围校验。"""
    board_size = raw.get("suggested_board_size", {})
    if not isinstance(board_size, dict):
        board_size = {"w": 58, "h": 58}

    w = max(20, min(100, int(board_size.get("w", 58))))
    h = max(20, min(100, int(board_size.get("h", 58))))
    max_colors = max(5, min(60, int(raw.get("suggested_max_colors", 30))))

    return {
        "subject": str(raw.get("subject", "未知主体")),
        "style": str(raw.get("style", "未知风格")),
        "suggested_board_size": {"w": w, "h": h},
        "suggested_max_colors": max_colors,
        "description_zh": str(raw.get("description_zh", "")),
    }
