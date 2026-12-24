"""Standalone Design Studio AI Background Removal Server (Port 8200)."""
import asyncio
from contextlib import asynccontextmanager
import io
import logging
import os
import threading
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from scipy import ndimage
import uvicorn

try:
    from pillow_heif import register_heif_opener

    register_heif_opener()
except ImportError:
    pass

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("design_studio.server")

MODEL_PRESETS: dict[str, str] = {
    "fast": "u2net",
    "high": "isnet-general-use",
    "ultra": "birefnet-general-lite",
    "portrait": "birefnet-portrait",
    "isnet": "isnet-general-use",
    "u2net": "u2net",
}

_SESSION_CACHE: dict[str, Any] = {}
_SESSION_LOCK = threading.Lock()


def _resolve_model_name(model_key: str) -> str:
    normalized = (model_key or "high").strip().lower()
    return MODEL_PRESETS.get(normalized, MODEL_PRESETS["high"])


def _get_rembg_session(model_name: str):
    with _SESSION_LOCK:
        if model_name not in _SESSION_CACHE:
            from rembg import new_session

            logger.info("Loading rembg ONNX session for model '%s'...", model_name)
            _SESSION_CACHE[model_name] = new_session(model_name)
            logger.info("rembg session '%s' ready and cached.", model_name)
        return _SESSION_CACHE[model_name]


def _warmup_bg_model() -> None:
    try:
        _get_rembg_session(MODEL_PRESETS["high"])
    except Exception as exc:
        logger.debug("Optional rembg warmup skipped: %s", exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    threading.Thread(target=_warmup_bg_model, daemon=True).start()
    yield


app = FastAPI(title="DESIGN STUDIO — AI Background Removal API", version="2.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _auto_trim_rgba(pil_img: Image.Image, padding_ratio: float = 0.02) -> Image.Image:
    """Crop away outer transparent borders while preserving a small breathing margin."""
    rgba = pil_img.convert("RGBA")
    alpha = rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a > 8 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return rgba

    left, top, right, bottom = bbox
    crop_w = right - left
    crop_h = bottom - top
    pad = max(4, int(max(crop_w, crop_h) * padding_ratio))
    return rgba.crop((
        max(0, left - pad),
        max(0, top - pad),
        min(rgba.width, right + pad),
        min(rgba.height, bottom + pad),
    ))


def _prepare_input_image(image_bytes: bytes, max_dim_limit: int) -> Image.Image:
    """Decode image, apply EXIF orientation, and downscale oversized photos cleanly."""
    pil_img = Image.open(io.BytesIO(image_bytes))
    pil_img = ImageOps.exif_transpose(pil_img)

    if pil_img.mode not in ("RGB", "RGBA"):
        pil_img = pil_img.convert("RGBA" if "A" in pil_img.getbands() else "RGB")

    max_dim = max(pil_img.size)
    if max_dim > max_dim_limit:
        scale = max_dim_limit / max_dim
        new_size = (max(1, int(pil_img.width * scale)), max(1, int(pil_img.height * scale)))
        pil_img = pil_img.resize(new_size, Image.Resampling.LANCZOS)

    return pil_img


def _build_contrast_mask_input(rgb_img: Image.Image, pad_px: int = 24) -> tuple[bytes, int]:
    """Create a highlight-preserving gamma-darkened + padded PNG so white-on-white seams stand out."""
    arr_f = np.asarray(rgb_img, dtype=np.float32) / 255.0
    # Gamma > 1 darkens near-white fabric shadows without clipping highlights to 255
    gamma_arr = np.clip(np.power(arr_f, 1.75) * 255.0, 0, 255).astype(np.uint8)
    boosted = Image.fromarray(gamma_arr, mode="RGB")
    boosted = boosted.filter(ImageFilter.UnsharpMask(radius=1.3, percent=70, threshold=2))

    # Pad borders using median outer rim color so sleeves/hems near frame edges aren't cut off
    arr = np.asarray(boosted)
    rim = np.concatenate([arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]], axis=0)
    border_color = tuple(int(v) for v in np.median(rim, axis=0)[:3])
    padded = ImageOps.expand(boosted, border=pad_px, fill=border_color)

    buf = io.BytesIO()
    padded.save(buf, format="PNG")
    return buf.getvalue(), pad_px


def _fill_enclosed_semitransparent_holes(alpha: np.ndarray) -> np.ndarray:
    """Restore semi-transparent interior pockets (e.g. white collar flaps) enclosed by garment edges."""
    # Bridge small 2-4px gaps along thin colored collar stripes before filling enclosed holes
    solid_seed = alpha >= 95
    if not np.any(solid_seed):
        return alpha

    bridged = ndimage.binary_closing(solid_seed, structure=np.ones((5, 5), dtype=bool))
    filled = ndimage.binary_fill_holes(bridged)
    holes = filled & (~solid_seed)
    if not np.any(holes):
        return alpha

    labeled, num_features = ndimage.label(holes)
    if num_features == 0:
        return alpha

    fg_area = int(np.count_nonzero(solid_seed))
    out = alpha.copy()
    slices = ndimage.find_objects(labeled)

    for idx, sl in enumerate(slices, start=1):
        if sl is None:
            continue
        sub_mask = labeled[sl] == idx
        area = int(np.count_nonzero(sub_mask))
        sub_alpha = out[sl][sub_mask]
        mean_a = float(sub_alpha.mean())
        max_a = int(sub_alpha.max())

        # Fill enclosed pocket if AI left partial confidence OR if it is a small interior dropout;
        # keep large pure-zero background gaps (e.g. between arm and torso) transparent.
        is_semitransparent_pocket = mean_a >= 10.0 or max_a >= 35
        is_small_interior_pocket = area <= max(96, int(fg_area * 0.015))
        if is_semitransparent_pocket or is_small_interior_pocket:
            sub_view = out[sl]
            sub_view[sub_mask] = 255

    return out


def _refine_white_garment_rgba(orig_rgba: Image.Image, alpha_mask: Image.Image) -> Image.Image:
    """Fill enclosed pockets, keep garment interiors solid, sharpen outer edge, and remove grey halos."""
    rgb = np.asarray(orig_rgba.convert("RGB"), dtype=np.float32)
    alpha = np.asarray(alpha_mask, dtype=np.uint8)

    # 1. Fill enclosed semi-transparent pockets (e.g. white polo collar separated by a colored stripe)
    alpha = _fill_enclosed_semitransparent_holes(alpha)

    # 2. Distinguish outer silhouette band (<= 5px from exterior background) from garment interior
    exterior_bg = alpha <= 20
    dist_from_bg = ndimage.distance_transform_edt(~exterior_bg)
    is_interior = dist_from_bg > 5.0

    # Boost interior weak pixels rather than crushing them; apply crisp S-curve only on outer 5px edge
    alpha_f = alpha.astype(np.float32)
    norm_edge = np.clip((alpha_f - 22.0) / (198.0 - 22.0), 0.0, 1.0)
    smooth_edge = norm_edge * norm_edge * (3.0 - 2.0 * norm_edge)
    refined_alpha = np.round(smooth_edge * 255.0).astype(np.uint8)

    interior_boost = is_interior & (alpha >= 38)
    refined_alpha[interior_boost] = np.maximum(refined_alpha[interior_boost], 255)

    # 3. Color decontamination: replace contaminated grey/shadow RGB on semi-transparent border pixels
    # with the nearest pure foreground pixel color so white shirts don't show a dark grey outline.
    pure_fg = refined_alpha >= 235
    edge_fringe = (refined_alpha > 0) & (refined_alpha < 235)

    if np.any(pure_fg) and np.any(edge_fringe):
        distances, indices = ndimage.distance_transform_edt(~pure_fg, return_indices=True)
        nearest_rgb = rgb[indices[0], indices[1]]
        within_reach = edge_fringe & (distances <= 6.0)

        if np.any(within_reach):
            blend = np.clip((refined_alpha[within_reach].astype(np.float32) - 140.0) / 95.0, 0.0, 1.0)[:, None]
            rgb[within_reach] = (1.0 - blend) * nearest_rgb[within_reach] + blend * rgb[within_reach]

    out_rgba = np.dstack([np.clip(np.round(rgb), 0, 255).astype(np.uint8), refined_alpha])
    return Image.fromarray(out_rgba, mode="RGBA")


def _run_segmentation(mask_png_bytes: bytes, resolved_model: str, alpha_matting: bool) -> tuple[bytes, str]:
    try:
        from rembg import remove

        session = _get_rembg_session(resolved_model)
        if alpha_matting:
            try:
                out = remove(
                    mask_png_bytes,
                    session=session,
                    alpha_matting=True,
                    alpha_matting_foreground_threshold=240,
                    alpha_matting_background_threshold=10,
                    alpha_matting_erode_size=8,
                )
                return out, f"rembg:{resolved_model}"
            except ValueError as matting_exc:
                logger.warning("Alpha matting skipped (%s), retrying standard mask.", matting_exc)
        out = remove(mask_png_bytes, session=session)
        return out, f"rembg:{resolved_model}"
    except Exception as rembg_exc:
        logger.warning("rembg failed (%s), falling back to backgroundremover u2net.", rembg_exc)
        from backgroundremover import bg

        return bg.remove(mask_png_bytes, model_name="u2net"), "backgroundremover:u2net"


def _process_remove_bg(
    image_bytes: bytes,
    model_key: str = "high",
    alpha_matting: bool = False,
    auto_trim: bool = True,
    white_garment_fix: bool = True,
) -> tuple[bytes, str]:
    resolved_model = _resolve_model_name(model_key)
    max_dim_limit = 2048 if resolved_model != "u2net" else 1600

    orig_img = _prepare_input_image(image_bytes, max_dim_limit=max_dim_limit)
    orig_rgba = orig_img.convert("RGBA")
    orig_rgb = orig_img.convert("RGB")

    pad_px = 0
    if white_garment_fix:
        mask_input_bytes, pad_px = _build_contrast_mask_input(orig_rgb, pad_px=24)
    else:
        buf = io.BytesIO()
        orig_rgba.save(buf, format="PNG")
        mask_input_bytes = buf.getvalue()

    raw_output_bytes, used_engine = _run_segmentation(mask_input_bytes, resolved_model, alpha_matting)
    mask_result = Image.open(io.BytesIO(raw_output_bytes)).convert("RGBA")

    if pad_px > 0:
        mask_result = mask_result.crop((
            pad_px,
            pad_px,
            mask_result.width - pad_px,
            mask_result.height - pad_px,
        ))

    if mask_result.size != orig_rgba.size:
        mask_result = mask_result.resize(orig_rgba.size, Image.Resampling.LANCZOS)

    alpha_channel = mask_result.getchannel("A")

    if white_garment_fix:
        final_img = _refine_white_garment_rgba(orig_rgba, alpha_channel)
    else:
        final_img = orig_rgba.copy()
        final_img.putalpha(alpha_channel)

    if auto_trim:
        final_img = _auto_trim_rgba(final_img)

    out_buf = io.BytesIO()
    final_img.save(out_buf, format="PNG")
    return out_buf.getvalue(), used_engine


def _process_upscale(
    image_bytes: bytes,
    scale: int = 2,
    sharpen: float = 1.25,
) -> tuple[bytes, int, int, int, int]:
    """Upscale ảnh 2x kèm tăng nét thông minh (chống viền đen cho ảnh nền trong suốt)."""
    pil_img = Image.open(io.BytesIO(image_bytes))
    pil_img = ImageOps.exif_transpose(pil_img)

    has_alpha = "A" in pil_img.getbands()
    if has_alpha:
        pil_img = pil_img.convert("RGBA")
    else:
        pil_img = pil_img.convert("RGB")

    orig_w, orig_h = pil_img.size
    safe_scale = max(2, min(3, int(scale)))
    max_output_dim = 2800
    target_w = orig_w * safe_scale
    target_h = orig_h * safe_scale
    if max(target_w, target_h) > max_output_dim:
        fit = max_output_dim / max(target_w, target_h)
        target_w = max(orig_w, int(round(target_w * fit)))
        target_h = max(orig_h, int(round(target_h * fit)))

    safe_sharpen = max(1.0, min(2.0, float(sharpen)))

    if has_alpha:
        rgba_arr = np.asarray(pil_img, dtype=np.uint8).copy()
        alpha_arr = rgba_arr[:, :, 3]
        rgb_arr = rgba_arr[:, :, :3]

        # Fill completely transparent background pixels with nearest visible RGB before resizing
        # so Lanczos resampling & UnsharpMask never pull black RGB (0,0,0) into logo edges.
        visible = alpha_arr >= 20
        transparent = ~visible
        if np.any(visible) and np.any(transparent):
            _, indices = ndimage.distance_transform_edt(transparent, return_indices=True)
            rgb_arr[transparent] = rgb_arr[indices[0][transparent], indices[1][transparent]]

        rgb_img = Image.fromarray(rgb_arr, mode="RGB").resize(
            (target_w, target_h), Image.Resampling.LANCZOS
        )
        rgb_img = ImageEnhance.Sharpness(rgb_img).enhance(safe_sharpen)
        rgb_img = rgb_img.filter(ImageFilter.UnsharpMask(radius=1.1, percent=60, threshold=2))

        alpha_up = Image.fromarray(alpha_arr, mode="L").resize(
            (target_w, target_h), Image.Resampling.BICUBIC
        )
        out_img = rgb_img.convert("RGBA")
        out_img.putalpha(alpha_up)
    else:
        out_img = pil_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        out_img = ImageEnhance.Sharpness(out_img).enhance(safe_sharpen)
        out_img = out_img.filter(ImageFilter.UnsharpMask(radius=1.1, percent=55, threshold=2))

    out_buf = io.BytesIO()
    out_img.save(out_buf, format="PNG")
    return out_buf.getvalue(), orig_w, orig_h, target_w, target_h


@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "design-studio-remove-bg",
        "engine": "rembg",
        "models": list(MODEL_PRESETS.keys()),
        "cached_models": list(_SESSION_CACHE.keys()),
        "white_garment_fix": True,
        "upscale": True,
    }


@app.post("/api/poster/upscale")
async def upscale_image_file(
    file: UploadFile = File(...),
    scale: int = Form(2),
    sharpen: float = Form(1.25),
):
    """Tăng độ phân giải 2x & làm nét ảnh mờ (hỗ trợ cả ảnh RGBA nền trong suốt)."""
    try:
        raw_bytes = await file.read()
        if not raw_bytes:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        output_png, orig_w, orig_h, out_w, out_h = await asyncio.to_thread(
            _process_upscale,
            raw_bytes,
            scale,
            sharpen,
        )
        return Response(
            content=output_png,
            media_type="image/png",
            headers={
                "X-Upscale-Engine": "pillow:lanczos-sharp",
                "X-Original-Size": f"{orig_w}x{orig_h}",
                "X-Output-Size": f"{out_w}x{out_h}",
            },
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Failed to upscale image: %s", exc)
        raise HTTPException(status_code=500, detail=f"Image upscale failed: {str(exc)}")


@app.post("/api/poster/remove-bg")
async def remove_background_file(
    file: UploadFile = File(...),
    model: str = Form("high"),
    alpha_matting: bool = Form(False),
    auto_trim: bool = Form(True),
    white_garment_fix: bool = Form(True),
):
    """Bóc tách nền AI dùng rembg (session-cached) kèm tối ưu áo trắng / nền sáng & auto-trim."""
    try:
        raw_bytes = await file.read()
        if not raw_bytes:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        output_png, used_engine = await asyncio.to_thread(
            _process_remove_bg,
            raw_bytes,
            model,
            alpha_matting,
            auto_trim,
            white_garment_fix,
        )
        return Response(
            content=output_png,
            media_type="image/png",
            headers={"X-Bg-Engine": used_engine},
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Failed to remove background: %s", exc)
        raise HTTPException(status_code=500, detail=f"Background removal failed: {str(exc)}")


if __name__ == "__main__":
    port = int(os.environ.get("DESIGN_STUDIO_API_PORT", "8200"))
    uvicorn.run(app, host="127.0.0.1", port=port)
