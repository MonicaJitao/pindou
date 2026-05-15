# 拼豆图像生成 Web 应用 — MVP 优先实现方案

## Context

Monica 想构建一个拼豆（Perler Beads）图案生成 Web 应用，从零开始。
完整目标：上传图片 → 抠图 → 主题识别 → 像素化 + 调色板映射 → 预览（网格线）→ 导出。
首版目标：先跑通上传图片 → 像素化 → 调色板映射 → 网格预览 → PNG 导出，之后再加入抠图、AI 主题识别、PDF、多品牌调色板等增强能力。
技术栈已确认：React + TypeScript + Vite + Tailwind + Konva.js（前端），FastAPI + Python（后端），rembg birefnet（本地抠图，第二阶段），Qwen3.6-Plus DashScope API（主题识别，第二阶段）。

## 修订原则

- 先做垂直 MVP，避免一开始同时处理 AI、GPU、PDF、三套调色板和复杂画布编辑。
- 后端不要只用 `image_id` 串联所有流程。上传图片生成 `image_id`，像素化结果生成 `pattern_id`，导出基于 `pattern_id`。
- Docker 暂不作为第一启动方式。Windows 本机 Python + Node 开发环境优先，Docker/GPU 容器化放到后续。
- rembg/birefnet 的模型名、安装方式、CUDA provider、Windows 支持要先做技术验证，不在第一阶段阻塞主流程。
- 第一版调色板只实现一个可靠品牌数据源，确认量化效果后再扩展 Perler/Hama 等品牌。

---

## 项目目录结构

```
c:\Users\Monica\Desktop\拼豆图像生成\
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Upload/          # 上传区域
│   │   │   ├── Editor/          # Konva 画布编辑器
│   │   │   ├── Controls/        # 控制面板（豆板尺寸、调色板等）
│   │   │   └── Export/          # 导出面板
│   │   ├── hooks/               # 自定义 React hooks
│   │   ├── api/                 # TanStack Query + axios 封装
│   │   ├── types/               # TypeScript 类型定义
│   │   └── stores/              # Zustand 全局状态
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 入口，CORS 配置
│   │   ├── routers/
│   │   │   ├── image.py         # 上传、像素化
│   │   │   ├── pattern.py       # pattern 查询、导出
│   │   │   ├── ai.py            # 抠图、主题识别
│   │   │   └── palette.py       # 调色板数据
│   │   ├── services/
│   │   │   ├── rembg_service.py     # rembg birefnet 抠图
│   │   │   ├── qwen_service.py      # Qwen3.6-Plus 主题识别
│   │   │   ├── pixelate_service.py  # 像素化 + 颜色量化
│   │   │   ├── pattern_store.py      # pattern_id 结果存储
│   │   │   └── export_service.py    # PNG/PDF 导出
│   │   ├── models/              # Pydantic 请求/响应模型
│   │   ├── data/
│   │   │   └── palettes/        # 各品牌色号 JSON 数据
│   │   └── utils/
│   │       └── image_utils.py   # 图片 base64/文件工具
│   ├── temp/                    # 临时图片存储（UUID 命名）
│   │   ├── images/              # 原图/抠图结果
│   │   └── patterns/            # 像素化结果 JSON
│   ├── requirements.txt
│   └── .env.example
└── docker-compose.yml
```

---

## 后端 API 契约（所有 Agent 共享）

```
POST /api/images/upload
  Body: multipart/form-data { file }
  Response: { image_id: str, width: int, height: int, preview_url: str }

POST /api/images/{image_id}/pixelate
  Body: { board_w: int, board_h: int, palette_id: str, max_colors: int, dither: bool }
  Response: {
    pattern_id: str,
    source_image_id: str,
    board_w: int,
    board_h: int,
    palette_id: str,
    preview_url: str,
    pixel_grid: [[color_code]],
    color_stats: [{ code, name, hex, count }]
  }

GET /api/patterns/{pattern_id}
  Response: {
    pattern_id: str,
    source_image_id: str,
    board_w: int,
    board_h: int,
    palette_id: str,
    pixel_grid: [[color_code]],
    color_stats: [{ code, name, hex, count }]
  }

POST /api/images/{image_id}/remove-bg
  Response: { image_id: str, preview_url: str }

POST /api/images/{image_id}/analyze
  Response: { subject: str, style: str, suggested_size: {w,h}, suggested_colors: int, description: str }

GET  /api/palettes
  Response: [{ id, name, brand, color_count }]

GET  /api/palettes/{id}/colors
  Response: [{ code, name, hex, r, g, b }]

POST /api/patterns/{pattern_id}/export/png
  Body: { show_grid: bool, grid_color: str, scale: int }
  Response: binary PNG

POST /api/patterns/{pattern_id}/export/pdf  # 增强阶段
  Body: { include_legend: bool, include_count: bool }
  Response: binary PDF
```

说明：

- `image_id` 表示上传图片或抠图后的图片文件。
- `pattern_id` 表示一次像素化结果，包含尺寸、调色板、像素网格、颜色统计等导出所需信息。
- PNG/PDF 导出必须基于 `pattern_id`，否则后端无法稳定复现用户当前看到的图案。

---

## Agent 拆分与实现顺序

实施策略：先完成一个可用 MVP，再逐步扩展。不要让 AI 抠图、DashScope、GPU、PDF、多品牌调色板同时成为第一版阻塞项。

### Phase 1（必须最先完成）

#### Agent 1 — 项目脚手架 + 基础配置
**职责：** 搭建前后端骨架，确保开发环境可运行。
**输出：** 可访问的前端页面 + 后端健康检查接口。

**后端任务：**
- 创建 `requirements.txt`（fastapi, uvicorn, python-multipart, pillow, numpy, python-dotenv）
- `main.py`：FastAPI 实例，CORS 允许 localhost:7001，挂载 `/temp` 静态文件目录
- `GET /health` 接口返回 `{ status: "ok" }`
- `.env.example`：`TEMP_DIR=./temp`
- 创建 `temp/images` 和 `temp/patterns` 目录，后续分别存图片和像素化结果
- `docker-compose.yml` 暂不作为 MVP 必需项，可在本机启动流程稳定后补充

**前端任务：**
- `npm create vite@latest frontend -- --template react-ts`
- 安装：`tailwindcss`, `@tanstack/react-query`, `axios`, `konva`, `react-konva`, `zustand`, `react-dropzone`, `lucide-react`
- 配置 Tailwind，设置 Vite proxy（`/api` → `http://localhost:7000`）
- 创建基础布局：顶部 Header + 左侧控制面板 + 中央画布区 + 右侧信息面板
- `GET /health` 连通性测试

---

### Phase 2（MVP 核心：Agent 1 完成后，Agent 2 和 Agent 3 可并行）

#### Agent 2 — 单品牌调色板 + 颜色量化服务
**职责：** 先准备一个可靠调色板，实现核心颜色量化算法。
**依赖：** Agent 1 完成。

**后端任务：**
- 创建 `data/palettes/sunmence.json`（三益品牌，优先保证色号和 RGB 准确，含 code/name/hex/r/g/b）
- 暂不实现 Perler/Hama，等 MVP 量化效果确认后再扩展
- `services/pixelate_service.py`：
  - `load_palette(palette_id)` → 加载色号数据
  - `rgb_to_lab(r,g,b)` → 转换到 CIE LAB 色彩空间（感知均匀，比 RGB 距离更准确）
  - `find_nearest_color(pixel_lab, palette_lab)` → 最近邻颜色匹配
  - `quantize_image(img, board_w, board_h, palette, max_colors, dither)` → 主量化函数：resize → LAB 映射 → 可选 Floyd-Steinberg 抖动
  - `get_color_stats(pixel_grid)` → 统计各色号用量
- `routers/palette.py`：实现 `GET /api/palettes` 和 `GET /api/palettes/{id}/colors`

**前端任务：**
- `api/palette.ts`：封装调色板 API 请求
- `components/Controls/PaletteSelector.tsx`：品牌/调色板下拉选择
- `components/Controls/ColorStats.tsx`：色号用量统计列表

---

#### Agent 3 — 图像上传 + 像素化核心流程
**职责：** 实现图片上传、存储、像素化处理的完整后端流程。
**依赖：** Agent 1 完成（Agent 2 的量化服务需同步完成或提供 mock）。

**后端任务：**
- `utils/image_utils.py`：
  - `save_temp_image(file_bytes, ext)` → 保存到 `temp/images/{uuid}.{ext}`，返回 image_id
  - `load_temp_image(image_id)` → 加载 PIL Image
  - `image_to_base64(img)` → 转 base64 用于预览
  - `cleanup_old_temps(max_age_hours=24)` → 清理过期临时文件
- `services/pattern_store.py`：
  - `save_pattern(result)` → 保存到 `temp/patterns/{pattern_id}.json`
  - `load_pattern(pattern_id)` → 加载像素化结果
  - pattern 内容必须包含 `source_image_id`、`board_w`、`board_h`、`palette_id`、`pixel_grid`、`color_stats`
- `routers/image.py`：
  - `POST /api/images/upload`：接收文件，验证格式（jpg/png/webp），保存，返回 image_id + 尺寸
  - `POST /api/images/{image_id}/pixelate`：调用 pixelate_service，保存 pattern，返回 pattern_id + pixel_grid + 预览图 + 色号统计
- `routers/pattern.py`：
  - `GET /api/patterns/{pattern_id}`：返回已保存的像素化结果
- `models/image_models.py`：Pydantic 模型定义

**前端任务：**
- `components/Upload/DropZone.tsx`：拖拽上传区域（react-dropzone），支持预览缩略图
- `api/image.ts`：封装上传、像素化 API
- `hooks/useImageProcess.ts`：TanStack Query mutation，管理上传→像素化流程状态
- `components/Controls/BoardSizeControl.tsx`：豆板尺寸输入（预设：29×29, 48×48, 58×58, 自定义）
- `components/Controls/PixelateOptions.tsx`：颜色数量滑块、抖动开关

---

### Backlog（MVP 后增强；可提前技术验证）

#### Agent 4 — AI 服务技术验证
**职责：** 验证并集成 rembg 本地抠图和 Qwen3.6-Plus 主题识别。
**依赖：** MVP 主流程完成后再正式接入；技术验证可提前做，但不能阻塞上传、像素化、预览、PNG 导出。

**后端任务：**
- 先查阅并验证当前 `rembg` 版本文档，确认 birefnet 模型名、安装方式、Windows 支持、CUDA provider 配置
- 新增依赖时再加入 `openai`、`onnxruntime-gpu`、`rembg`，不要在 Phase 1 提前引入
- `services/rembg_service.py`：
  - 使用 `rembg` 库，模型名以实际文档和本机验证结果为准
  - 优先支持 CPU 可用路径；CUDA provider 作为加速选项
  - `remove_background(image_id)` → 处理图片，保存为新 image_id，返回结果
  - 首次调用可能下载模型，需在 UI 和日志中提示
- `services/qwen_service.py`：
  - 使用 `openai` SDK，`base_url="https://dashscope.aliyuncs.com/compatible-mode/v1"`
  - `analyze_image(image_id)` → 读取图片转 base64，发送给 Qwen3.6-Plus
  - Prompt 设计：返回 JSON 格式 `{ subject, style, suggested_board_size, suggested_max_colors, description_zh }`
  - 错误处理：API Key 未配置时返回友好提示
- `routers/ai.py`：
  - `POST /api/images/{image_id}/remove-bg`
  - `POST /api/images/{image_id}/analyze`

**前端任务：**
- `api/ai.ts`：封装抠图、分析 API
- `components/Controls/RemoveBgButton.tsx`：抠图按钮，含加载状态（预计 0.5-1s）
- `components/Controls/AnalyzeButton.tsx`：主题识别按钮，显示识别结果和建议
- `hooks/useAI.ts`：管理 AI 操作状态

---

### Phase 3（MVP 画布预览：Agent 2、Agent 3 完成后）

#### Agent 5 — 前端画布编辑器（核心 UI）
**职责：** 实现 Konva.js 像素预览画布，这是用户体验的核心。
**依赖：** Agent 2、3 完成（需要真实 `pattern_id`、`pixel_grid`、`color_stats` 数据）。Agent 4 不作为前置依赖。

**前端任务：**
- `components/Editor/PixelCanvas.tsx`（核心组件）：
  - Konva Stage + 两个 Layer：像素层 + 网格层
  - 每个像素渲染为 `Rect`，颜色来自 pixel_grid
  - 网格线作为独立 Layer，可切换显示/隐藏
  - 支持鼠标滚轮缩放（0.5x ~ 8x）、拖拽平移
  - Hover 显示色号 tooltip
- `components/Editor/GridToggle.tsx`：网格线显示开关 + 颜色选择
- `components/Editor/ZoomControl.tsx`：缩放控制条
- `stores/editorStore.ts`（Zustand）：管理 `pixel_grid`、当前 `image_id`、当前 `pattern_id`、缩放级别、网格设置
- 整体布局整合：将 Upload → Pixelate → Canvas 串联为 MVP 工作流；AI 操作后续作为可选步骤插入 Upload 和 Pixelate 之间

---

### Phase 4（MVP 导出：Phase 3 完成后）

#### Agent 6 — PNG 导出功能
**职责：** 先实现 PNG 导出，PDF 放到增强阶段。
**依赖：** Agent 5 完成。

**后端任务：**
- `services/export_service.py`：
  - `export_png(pattern_id, show_grid, grid_color, scale)` → 读取 pattern JSON，用 Pillow 绘制像素图 + 可选网格线
- `routers/pattern.py` 补充：
  - `POST /api/patterns/{pattern_id}/export/png`

**前端任务：**
- `components/Export/ExportPanel.tsx`：
  - PNG 导出选项（网格线、缩放倍数）
  - 下载按钮，触发 blob 下载

---

### Phase 5（MVP 完成后：增强能力 + 集成测试）

#### Agent 7 — 集成测试 + 错误处理 + AI/PDF/多品牌增强
**职责：** 端到端联调，补全错误处理，加入非 MVP 增强能力。
**依赖：** Phase 1-4 完成。

**任务：**
- 后端：统一错误响应格式 `{ error: str, detail: str }`，添加请求日志
- 前端：全局错误 Toast 通知，加载骨架屏，空状态提示
- 性能：大图（>4K）自动降采样后再处理，避免内存溢出
- 测试：用 pytest 测试颜色量化、抠图、导出核心逻辑
- AI：在 rembg 和 Qwen 技术验证通过后，将抠图、主题识别插入主流程
- PDF：新增 `reportlab`，实现 `POST /api/patterns/{pattern_id}/export/pdf`
- 多品牌：补充 Perler/Hama 等调色板，建立色号数据校验脚本
- Docker：在本机启动流程稳定后，再补充 backend Dockerfile / docker-compose；GPU 容器化单独验证
- 文档：更新 README，记录本地启动步骤和环境变量配置

---

## 关键技术决策说明

| 决策点 | 选择 | 原因 |
|--------|------|------|
| 颜色距离计算 | CIE LAB 色彩空间 | 感知均匀，比 RGB 欧氏距离更符合人眼感受 |
| 抖动算法 | Floyd-Steinberg | 减少色阶断层，让像素图更自然，可选关闭 |
| 图片存储 | 本地 `temp/images` + UUID | 简单，无需数据库，24h 自动清理 |
| 图案结果存储 | 本地 `temp/patterns/{pattern_id}.json` | 导出需要稳定复现像素网格、调色板、尺寸和颜色统计 |
| Canvas 渲染 | Konva.js | 支持图层分离（像素层/网格层），内置缩放/拖拽 |
| 状态管理 | Zustand（轻量）+ TanStack Query（服务端状态） | 分离 UI 状态和服务端缓存，避免过度设计 |
| AI 抠图 | rembg/birefnet 作为第二阶段增强 | 先验证当前文档、模型名、Windows/CUDA 支持，不阻塞 MVP |
| GPU 加速 | onnxruntime-gpu CUDA provider（可选） | 作为性能优化项，CPU 路径必须可用 |
| Docker | MVP 后补充 | Windows + GPU 容器化复杂度较高，先保证本机开发流程稳定 |

---

## 验证方式

每个 Agent 完成后的验收标准：

- **Agent 1**：`curl http://localhost:7000/health` 返回 200；前端 `localhost:7001` 可访问
- **Agent 2**：`GET /api/palettes` 返回首个品牌；量化一张测试图片颜色正确；色号统计数量等于 `board_w * board_h`
- **Agent 3**：上传一张 JPG，返回 `image_id`；调用 pixelate 返回 `pattern_id`、`pixel_grid`、`color_stats`；`GET /api/patterns/{pattern_id}` 可复现同一结果
- **Agent 4**：完成 rembg/birefnet 技术验证；上传人物图片，抠图后背景透明；analyze 返回主题建议 JSON；失败时不影响 MVP 主流程
- **Agent 5**：像素图在画布上正确渲染；网格线可切换；缩放流畅；前端状态中保留当前 `pattern_id`
- **Agent 6**：基于 `pattern_id` 下载 PNG，文件可正常打开，内容与画布预览一致
- **Agent 7**：MVP 流程上传 → 像素化 → 预览 → PNG 导出无报错；增强流程抠图 → 识别 → 像素化 → 预览 → PDF 导出单独验收
