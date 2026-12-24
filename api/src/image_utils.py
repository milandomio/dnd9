"""
图像处理工具模块

重要：api/src/img/ 中的 .webp 文件是已交付的静态资产。
- 禁止删除 api/src/img/ 目录下的任何 .webp 文件。
- 构建阶段不再扫描游戏解包目录或转换 PNG。
- 测试服可从 api/src/img-test/ 覆盖同名 WebP。

包含：
- sync_webp_images(): 校验已交付的 WebP 静态资源
- compress_and_save_image(): 单个 PNG → WebP 转换（Pillow）
"""

from functools import lru_cache
from pathlib import Path

from config import IMG_SRC, PROFILE

TEST_IMG_SRC = IMG_SRC.with_name("img-test")


@lru_cache(maxsize=1)
def module_image_sources() -> dict[str, Path]:
    """Return the flat image inventory used for matching and delivery."""
    sources = {path.name: path for path in sorted(IMG_SRC.glob("*.webp")) if path.is_file()}
    if PROFILE == "test":
        live_names = {name.casefold(): name for name in sources}
        for path in sorted(TEST_IMG_SRC.glob("*.webp")):
            if path.is_file():
                sources[live_names.get(path.name.casefold(), path.name)] = path
    return sources


def compress_and_save_image(src_path: Path, dest_path: Path, quality: int = 85) -> bool:
    try:
        from PIL import Image
    except ImportError:
        return False
    try:
        img = Image.open(src_path)
        if img.mode == "P":
            img = img.convert("RGBA")
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(dest_path, "WEBP", quality=quality, method=6)
        return True
    except Exception:
        return False


def sync_webp_images(log_fn=print):
    delivered = len(module_image_sources())
    log_fn(f"[IMG] using {delivered} delivered WebP assets")
