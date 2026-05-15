import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

load_dotenv()

TEMP_DIR = Path(os.getenv("TEMP_DIR", "./temp"))
TEMP_DIR.mkdir(parents=True, exist_ok=True)
(TEMP_DIR / "images").mkdir(exist_ok=True)
(TEMP_DIR / "patterns").mkdir(exist_ok=True)

app = FastAPI(title="拼豆图像生成 API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:7001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/temp", StaticFiles(directory=str(TEMP_DIR)), name="temp")

from app.routers import image, palette, pattern, ai  # noqa: E402
app.include_router(palette.router)
app.include_router(image.router)
app.include_router(pattern.router)
app.include_router(ai.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
