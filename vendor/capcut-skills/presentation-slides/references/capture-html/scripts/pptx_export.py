"""pptx_export.py - 把 export 的每一页按 DOM 的绘制顺序拆成 PPTX 里一层层的对象。

capture.py 在 `export --deliver --format pptx` 时引入本模块，每页走 capture_layers：
  1. pptx_layers_probe.js 按 CSS 绘制顺序遍历页面，产出一串图层（自下而上）：
     - shape：纯色/线性渐变背景、边框、圆角、外阴影 → PPTX 形状
     - picture：<img> 和单张 url() 背景 → 原图裁好放进去，可替换
     - text：能原样排版的文字 → 可编辑文本框
     - iso：SVG、canvas、带滤镜/遮罩/旋转的子树、伪元素、表达不了的文字
       → 把它单独渲染（其余元素全部隐藏）截透明图，保住层级和可拖动
     - snap：毛玻璃、混合模式、复杂边框等依赖下层内容的效果
       → 在它所在的层级截不透明图，下层画面一起进图
  2. 从最上层往下逐层隐藏，依次截 snap；全部藏完后截到的是底图，作幻灯片背景
  3. 无论成败都恢复页面，免得影响同一标签页后面的页

拿不准的一律退回截图：最坏的结果是某些东西不能编辑，画面本身不会因为转换而出错。

PPTX 按 OOXML 手写，只用标准库 zipfile：沙箱里不保证有 python-pptx。
"""

from __future__ import annotations

import base64
import copy
import hashlib
import io
import math
import re
import shutil
import struct
import subprocess
import tempfile
import zipfile
import zlib
from pathlib import Path
from urllib.parse import unquote_to_bytes, urljoin, urlsplit, urlunsplit
from xml.sax.saxutils import escape

# 长边对齐到标准 16:9 幻灯片的 13.333 英寸，字号因此落在 PowerPoint 用户熟悉的区间：
# 1152 宽的页面上 64px 的标题会是 53pt，而不是按 96dpi 直译出来的 48pt 配一张 12 英寸的页。
SLIDE_LONG_EDGE_EMU = 12192000
EMU_PER_PT = 12700

PROBE = Path(__file__).with_name("pptx_layers_probe.js").read_text(encoding="utf-8")
RESTORE = "() => { if (window.__ccPptx) window.__ccPptx.restore(); }"

# 一页里单独截图的上限：每张几十到上百毫秒，页面再花也不该让一页拖上半分钟。
# 超出的留在底图里，画面不变，只是不能单独选中。
MAX_SHOTS_PER_SLIDE = 80
# 超额对象合并快照：相距这么近的归一簇；簇太多时干脆整体一张。
CLUSTER_GAP_PX = 24
MAX_OVERFLOW_CLUSTERS = 10
# 图片按显示尺寸的这个倍数封顶：放大投影时仍清晰，又不至于把 4K 原图原样塞进去。
PICTURE_MAX_SCALE = 2.5
FETCH_TIMEOUT_MS = 10000
EPS = 0.75
DISPLAY_FONT_MIN_PX = 24
MAX_FONT_BYTES = 20 * 1024 * 1024
FONT_SLOTS = ("regular", "bold", "italic", "boldItalic")
TEXT_ISO_REASONS = frozenset({
    "vertical", "gradientText", "strokeText", "fillText", "displayFont", "clippedText",
    "columns", "firstLetter", "inlineObject", "splitText", "textDecoration", "textCoverage",
})
FETCH_IN_PAGE = r"""async (src) => {
  const blob = await (await fetch(src)).blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}"""


async def capture_layers(page, selector, workdir, base_shot, timeout_ms):
    """一页的完整流程。返回 (layers, 底图截图列表)；探针失败时 layers 带 error，底图照截。"""
    try:
        layers = await page.evaluate(PROBE, selector)
    except Exception as exc:  # noqa: BLE001
        layers = {"error": str(exc).splitlines()[0][:300]}
    if layers.get("error"):
        await page.evaluate(RESTORE)
        return layers, await base_shot(False)
    workdir.mkdir(parents=True, exist_ok=True)
    items = layers["items"]
    frame = await page.evaluate("() => window.__ccPptx.frame()")
    visual_reference = None
    if frame and needs_compositing_reference(items, layers):
        visual_reference = workdir / f"composite-reference-{id(items)}.png"
        await shoot(page, frame, visual_reference, timeout_ms, transparent=False)
    try:
        await resolve_web_fonts(page, layers, workdir)
        await resolve_pictures(page, items, workdir)
        overflow = budget_shots(items)
        await capture_isolated(page, items, workdir, timeout_ms, overflow)
        await merge_overflow(page, items, overflow)
        keep = set()
        await capture_snaps(page, items, workdir, timeout_ms, keep)
        if visual_reference and apply_compositing_guard(
                items, visual_reference, frame, layers["width"], layers["height"]):
            keep.clear()
        if keep:
            await page.evaluate("(list) => window.__ccPptx.keep(list)", sorted(keep))
        await page.evaluate("() => window.__ccPptx.hideFrom(0)")
        # 到这里每个可见图片都已经转换为图片对象或占位图，并从浏览器底图中隐藏；
        # 再扫描原始 DOM 会把已处理的坏链接误判成整页失败。
        shots = await base_shot(True)
    finally:
        await page.evaluate(RESTORE)
    layers["items"] = [item for item in items if item.get("kind") != "drop"]
    layers["stats"] = layer_stats(layers["items"], layers.get("counts") or {})
    layers["stats"].update(layers.get("fontStats") or {})
    return layers, shots


def needs_compositing_reference(items, layers):
    page_area = max(1, float(layers.get("width") or 0) * float(layers.get("height") or 0))
    fragile_text = any(item.get("kind") == "iso"
                       and item.get("reason") in {"gradientText", "displayFont"}
                       for item in items)
    return fragile_text and any(
        item.get("kind") == "snap"
        and item.get("reason") in {"gradient", "filter", "backdrop"}
        and float(item.get("w") or 0) * float(item.get("h") or 0) >= page_area * 0.8
        for item in items)


def image_luma(path):
    from PIL import Image, ImageStat

    with Image.open(path) as image:
        return float(ImageStat.Stat(image.convert("L")).mean[0])


def reference_region_luma(path, place, width, height):
    from PIL import Image, ImageStat

    with Image.open(path) as image:
        sx, sy = image.width / max(1, width), image.height / max(1, height)
        box = (
            max(0, round(place["x"] * sx)),
            max(0, round(place["y"] * sy)),
            min(image.width, round((place["x"] + place["w"]) * sx)),
            min(image.height, round((place["y"] + place["h"]) * sy)),
        )
        if box[2] <= box[0] or box[3] <= box[1]:
            return image_luma(path)
        return float(ImageStat.Stat(image.convert("L").crop(box)).mean[0])


def apply_compositing_guard(items, reference, frame, width, height):
    """全幅合成层若从暗色页面突变为白底，退回整页快照，禁止灾难性背景反转。"""
    candidates = [
        item for item in items
        if item.get("kind") == "snap" and item.get("media") and item.get("place")
    ]
    bad = []
    for item in candidates:
        rendered_luma = image_luma(item["media"])
        source_luma = reference_region_luma(
            reference, item["place"], width, height)
        if rendered_luma - source_luma > 80 and rendered_luma > 190:
            bad.append(item)
    if not bad:
        return False
    for item in items:
        item["kind"] = "drop"
    items.append({
        "kind": "iso", "reason": "compositeGuard", "media": str(reference),
        "place": to_slide(frame, 0, 0, frame["w"], frame["h"]),
        "captureBounds": capture_bounds(reference, frame),
        "w": width, "h": height,
    })
    return True


def budget_shots(items):
    """超出截图上限的 iso/snap 不单独截，记下来稍后合并成几张快照。"""
    overflow = []
    shots = 0
    for index, item in enumerate(items):
        if item["kind"] not in ("iso", "snap"):
            continue
        shots += 1
        if shots > MAX_SHOTS_PER_SLIDE:
            overflow.append(index)
            item["kind"] = "drop"
    return overflow


async def merge_overflow(page, items, overflow):
    """没单独截到的对象不能简单留在底图里：上层的形状会把它盖住。把相邻的归成一簇，
    每簇在簇内最上层的位置截一张不透明快照，簇内其余成员和下层画面都进这张图。"""
    if not overflow:
        return
    rects = {}
    for index in overflow:
        clip = await page.evaluate("(i) => window.__ccPptx.rect(i)", index)
        if clip and clip["w"] >= 1 and clip["h"] >= 1:
            rects[index] = clip
    clusters = cluster_rects(rects)
    if len(clusters) > MAX_OVERFLOW_CLUSTERS:
        clusters = [sorted(rects)]
    for members in clusters:
        level = max(members)
        clip = dict(rects[members[0]])
        for index in members[1:]:
            clip = union_clip(clip, rects[index])
        items[level].update(kind="snap", reason="merged", shot_clip=clip, tight=False)


def cluster_rects(rects):
    clusters = []  # [(合并后的范围, 成员)]
    for index in sorted(rects):
        grown = expand_clip(rects[index], CLUSTER_GAP_PX)
        hit = [c for c in clusters if clips_touch(c[0], grown)]
        bound, members = grown, [index]
        for c in hit:
            bound, members = union_clip(bound, c[0]), members + c[1]
            clusters.remove(c)
        clusters.append((bound, members))
    return [sorted(members) for _, members in clusters]


def expand_clip(clip, pad):
    return dict(clip, x=clip["x"] - pad, y=clip["y"] - pad, w=clip["w"] + pad * 2, h=clip["h"] + pad * 2)


def clips_touch(a, b):
    return a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"] and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]


def union_clip(a, b):
    x, y = min(a["x"], b["x"]), min(a["y"], b["y"])
    return dict(a, x=x, y=y, w=max(a["x"] + a["w"], b["x"] + b["w"]) - x, h=max(a["y"] + a["h"], b["y"] + b["h"]) - y)


def restore_fallback_text(item, error=None):
    backup = item.get("fallbackText")
    if not backup:
        return False
    item.clear()
    item.update(backup)
    item["fontFallback"] = "editable"
    if error:
        item["error"] = error
    return True


async def capture_isolated(page, items, workdir, timeout_ms, overflow):
    """iso：页面其余部分全部隐藏，只渲染这一个对象，截透明图再按不透明像素收边。"""
    for index, item in enumerate(items):
        if item["kind"] != "iso":
            continue
        path = workdir / f"iso-{id(items)}-{index}.png"
        try:
            clip = await page.evaluate("(i) => window.__ccPptx.rect(i)", index)
            if not clip or clip["w"] < 1 or clip["h"] < 1:
                if not restore_fallback_text(item):
                    item["kind"] = "drop"
                continue
            if not await page.evaluate("(i) => window.__ccPptx.isoBegin(i)", index):
                raise RuntimeError("item cannot be isolated")
            try:
                await shoot(page, clip, path, timeout_ms, transparent=True)
            finally:
                await page.evaluate("() => window.__ccPptx.isoEnd()")
            placed = trim_transparent(path, clip, preserve_clip=item.get("reason") == "filter")
            item["captureBounds"] = capture_bounds(path, clip)
        except Exception as exc:  # noqa: BLE001 - 单独截不到就并进快照
            error = str(exc).splitlines()[0][:200]
            if not restore_fallback_text(item, error):
                item.update(kind="drop", error=error)
                overflow.append(index)
            continue
        if placed is None:
            # 复杂文字可能依赖祖先背景或 background-clip。隔离后全透明不代表原页面
            # 没有字；并回原层级做不透明快照，避免整段标题静默消失。
            reason = item.get("reason")
            if not restore_fallback_text(item):
                item["kind"] = "drop"
                if reason in TEXT_ISO_REASONS:
                    overflow.append(index)
            continue
        item.update(media=str(path), place=placed)


async def capture_snaps(page, items, workdir, timeout_ms, keep):
    """snap：从上往下藏，藏到它上面一层时截它的区域，下层画面随它一起进图。"""
    frame = await page.evaluate("() => window.__ccPptx.frame()")
    for index in range(len(items) - 1, -1, -1):
        item = items[index]
        if item["kind"] != "snap":
            continue
        path = workdir / f"snap-{id(items)}-{index}.png"
        try:
            await page.evaluate("(i) => window.__ccPptx.hideFrom(i)", index + 1)
            clip = item.get("shot_clip") or await page.evaluate("(i) => window.__ccPptx.rect(i)", index)
            clip = validated_snap_clip(item, clip, frame)
            if not clip or clip["w"] < 1 or clip["h"] < 1:
                item["kind"] = "drop"
                continue
            await shoot(page, clip, path, timeout_ms, transparent=False)
        except Exception as exc:  # noqa: BLE001
            item.update(kind="drop", error=str(exc).splitlines()[0][:200])
            keep.add(index)
            continue
        item.update(media=str(path), place=to_slide(clip, 0, 0, clip["w"], clip["h"]),
                    captureBounds=capture_bounds(path, clip))


def validated_snap_clip(item, clip, frame):
    """把截图限制在 frame 内；接近全幅的合成效果统一截完整背景，消除边缘白缝。"""
    if not clip or not frame:
        return None
    left = max(clip["x"], frame["x"])
    top = max(clip["y"], frame["y"])
    right = min(clip["x"] + clip["w"], frame["x"] + frame["w"])
    bottom = min(clip["y"] + clip["h"], frame["y"] + frame["h"])
    if right <= left or bottom <= top:
        return None
    clipped = dict(clip, x=left, y=top, w=right - left, h=bottom - top)
    coverage = clipped["w"] * clipped["h"] / max(1, frame["w"] * frame["h"])
    reason = item.get("reason")
    # 大面积 scrim/blur 的边界即使只漏一条缝也会暴露浏览器默认白底。把下层背景并入
    # 完整 frame；小卡片 backdrop 保持局部范围，避免无谓烘焙整页。
    # blur 会向盒子外扩，覆盖四分之一页面时仍需要整页底图消除接缝；渐变没有这种
    # 外扩，把 35% 高的底部装饰渐变扩成整页反而会烘焙照片、卡片和文字。
    threshold = 0.25 if reason == "filter" else 0.8
    if coverage >= threshold and reason in {
            "gradient", "filter", "backdrop", "backdropGroup", "merged"}:
        item["backgroundBundle"] = True
        return dict(frame)
    return clipped


async def shoot(page, clip, path, timeout_ms, transparent):
    # full_page 下 clip 用文档坐标，且不改滚动位置；不开的话 clip 是相对视口的，
    # 纵向排成一长串的导出页在视口外的部分会直接报错。
    await page.screenshot(path=str(path), type="png", full_page=True, omit_background=transparent,
                          clip={"x": clip["x"], "y": clip["y"], "width": clip["w"], "height": clip["h"]},
                          timeout=timeout_ms, animations="disabled")


def trim_transparent(path, clip, preserve_clip=False):
    """按 alpha 收边，返回页面坐标下的放置矩形；全透明返回 None。

    filter 图层保留完整截图，不按低 alpha 收边：PowerPoint 会把浏览器里几乎看不见的
    模糊尾部显示出来，提前裁掉仍会形成接缝。其它图层收边后补一圈真正透明的像素。
    PowerPoint 编辑画布会把 PNG 最外圈参与缩放插值；
    如果最外圈仍是 alpha=4 这种几乎透明但非零的模糊像素，大面积氛围光的截图边界
    会显成一条硬接缝。透明边框放到原截图范围之外，不改变内容的位置。
    """
    from PIL import Image

    with Image.open(path) as image:
        image = image.convert("RGBA")
        bbox = ((0, 0, image.width, image.height) if preserve_clip else
                image.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox())
        if not bbox:
            return None
        ratio = image.width / clip["w"]
        pad = max(2, round(ratio * 4))
        cropped = image.crop(bbox)
        padded = Image.new("RGBA", (cropped.width + pad * 2, cropped.height + pad * 2))
        padded.alpha_composite(cropped, (pad, pad))
        padded.save(path)
    return to_slide(clip, (bbox[0] - pad) / ratio, (bbox[1] - pad) / ratio,
                    (bbox[2] - bbox[0] + pad * 2) / ratio,
                    (bbox[3] - bbox[1] + pad * 2) / ratio)


def capture_bounds(path, clip):
    """记录截图像素的 alpha 边界和目标范围，供回归报告定位裁边/越界，不改变渲染。"""
    from PIL import Image

    with Image.open(path) as image:
        alpha = image.convert("RGBA").getchannel("A")
        bbox = alpha.point(lambda value: 255 if value > 3 else 0).getbbox()
        return {
            "clip": {key: round(float(clip.get(key, 0)), 3)
                     for key in ("x", "y", "w", "h", "frameX", "frameY", "scale")},
            "pixels": {"w": image.width, "h": image.height},
            "alpha": list(bbox) if bbox else None,
        }


def to_slide(clip, dx, dy, w, h):
    """截图用的是文档坐标（CSS 像素），幻灯片用的是页面自身坐标：减去页面位置，再除掉整页缩放。"""
    scale = clip.get("scale") or 1
    return {"x": (clip["x"] + dx - clip["frameX"]) / scale, "y": (clip["y"] + dy - clip["frameY"]) / scale,
            "w": w / scale, "h": h / scale}


def layer_stats(items, counts):
    kinds = {}
    for item in items:
        kinds[item["kind"]] = kinds.get(item["kind"], 0) + 1
    reasons = {}
    for item in items:
        if item["kind"] in ("iso", "snap"):
            reasons[item["reason"]] = reasons.get(item["reason"], 0) + 1
    errors = sorted({item["error"] for item in items if item.get("error")})[:5]
    missing = [item["missingMedia"] for item in items if item.get("missingMedia")]
    stats = {"shapes": kinds.get("shape", 0), "pictures": kinds.get("picture", 0),
             "texts": kinds.get("text", 0), "isolated": kinds.get("iso", 0), "snapshots": kinds.get("snap", 0),
             "reasons": reasons, "skipped": {k: v for k, v in counts.items() if k == "budget"},
             "placeholderCount": len(missing)}
    diagnostics = {key: value for key, value in counts.items()
                   if key in ("visibleTextUncovered", "suppressedCoveredWhite",
                              "filterTextLifted")}
    if diagnostics:
        stats["probeDiagnostics"] = diagnostics
    if counts.get("brokenImage"):
        stats["brokenImageCount"] = counts["brokenImage"]
    if missing:
        stats["degraded"] = True
        stats["missingMedia"] = missing[:20]
    captures = [
        {"kind": item["kind"], "reason": item.get("reason"),
         "bounds": item["captureBounds"]}
        for item in items if item.get("captureBounds")
    ]
    if captures:
        stats["captureDiagnostics"] = captures[:40]
    bundled = sum(1 for item in items if item.get("backgroundBundle"))
    if bundled:
        stats["backgroundBundles"] = bundled
    if errors:
        stats["errors"] = errors
    return stats


# ── 图片：取原图字节，按 object-fit / background-size 算出可见部分裁好 ──────────

async def resolve_pictures(page, items, workdir):
    """原图拿不到、裁不出来（圆角裁剪、平铺、SVG 等）时退回截图：<img> 单独渲染，背景图原位快照。"""
    cache = {}
    for index, item in enumerate(items):
        if item["kind"] != "picture":
            continue
        stem = workdir / f"pic-{id(items)}-{index}"
        if item["source"] == "placeholder":
            item.update(place_missing_picture(item, stem, "image did not load"))
            continue
        try:
            data = cache.get(item["src"])
            if data is None:
                data = cache[item["src"]] = await fetch_bytes(page, item["src"])
        except Exception as exc:  # noqa: BLE001
            error = str(exc).splitlines()[0][:200]
            # naturalWidth 已证明 <img> 在浏览器里可见时，二次下载失败（鉴权、防盗链等）
            # 不代表源资源缺失；继续走原有 DOM 截图回退，避免把正常图片误换成占位图。
            if item["source"] == "img":
                placed, item["error"] = None, error
            else:
                item.update(place_missing_picture(item, stem, error))
                continue
        if item.get("error"):
            item["reason"] = "picture"
            item["kind"] = "iso"
            continue
        try:
            placed = place_picture(item, data, stem)
        except Exception as exc:  # noqa: BLE001
            placed, item["error"] = None, str(exc).splitlines()[0][:200]
        if placed:
            item.update(placed)
            continue
        item["reason"] = "picture"
        item["kind"] = "iso" if item["source"] == "img" else "snap"


def place_missing_picture(item, stem, error):
    """生成中性占位图；仍写成 p:pic，用户可在 PowerPoint 中直接“更改图片”。"""
    from PIL import Image, ImageDraw

    visible = intersect(item["box"], item["paint"])
    if visible and item.get("clip"):
        visible = intersect(visible, item["clip"])
    if not visible:
        return {"kind": "drop"}
    geom, radius, paths = picture_geometry(item, visible)
    geometry_fallback = geom is None
    if geometry_fallback:
        geom, radius, paths = "rect", 0, None
    width = max(48, min(1600, round(visible["w"] * 2)))
    height = max(48, min(1600, round(visible["h"] * 2)))
    image = Image.new("RGB", (width, height), "#F1F3F5")
    draw = ImageDraw.Draw(image)
    scale = min(width, height)
    margin = max(4, round(scale * 0.14))
    stroke = max(2, round(scale * 0.025))
    color = "#94A3B8"
    draw.rectangle((margin, margin, width - margin, height - margin), outline=color, width=stroke)
    draw.ellipse((width * 0.62, height * 0.24, width * 0.75, height * 0.37), fill=color)
    draw.line((
        margin + stroke, height - margin - stroke,
        width * 0.42, height * 0.50,
        width * 0.58, height * 0.66,
        width - margin - stroke, height * 0.40,
    ), fill=color, width=stroke, joint="curve")
    if width >= 180 and height >= 90:
        label = "IMAGE UNAVAILABLE"
        bounds = draw.textbbox((0, 0), label)
        draw.text(((width - bounds[2]) / 2, height - margin - bounds[3] - max(2, margin * 0.1)),
                  label, fill="#64748B")
    record = {
        "url": safe_media_url(item.get("src") or ""),
        "source": "image" if item["source"] in ("img", "placeholder") else "background",
        "error": error,
    }
    if item.get("alt"):
        record["alt"] = str(item["alt"])[:160]
    return {
        "kind": "picture",
        "media": save_picture(image, stem),
        "place": visible,
        "geom": geom,
        "radius": radius,
        "paths": paths,
        "placeholder": True,
        "geometryFallback": geometry_fallback,
        "missingMedia": record,
    }


def safe_media_url(value):
    """诊断保留定位所需的 host/path，但不把查询参数里的临时令牌带出去。"""
    if value.startswith("data:"):
        return "data:"
    if value.startswith("blob:"):
        return "blob:"
    try:
        parsed = urlsplit(value)
        return urlunsplit((parsed.scheme, parsed.netloc, parsed.path, "", ""))
    except ValueError:
        return str(value).split("?", 1)[0][:300]


async def fetch_bytes(page, src):
    if src.startswith("data:"):
        head, _, body = src.partition(",")
        return base64.b64decode(body) if head.endswith(";base64") else unquote_to_bytes(body)
    if src.startswith(("http:", "https:")):
        response = await page.context.request.get(src, timeout=FETCH_TIMEOUT_MS)
        if not response.ok:
            raise RuntimeError(f"HTTP {response.status}")
        return await response.body()
    # blob: 只在创建它的页面里有效，只能回页面里读。
    encoded = await page.evaluate(FETCH_IN_PAGE, src)
    return base64.b64decode(encoded)


async def resolve_web_fonts(page, layers, workdir):
    """把页面实际使用的 @font-face 变成可嵌入字体；大标题只有失败时才回退截图。"""
    faces = layers.pop("fontFaces", [])
    faces.extend(await fetch_stylesheet_fonts(page, layers.pop("fontStyleSheets", [])))
    requirements, item_fonts = web_font_requirements(layers.get("items") or [])
    by_family = {}
    for face in faces:
        by_family.setdefault(face["family"].lower(), []).append(face)
    embedded, errors = {}, []
    for key, requirement in requirements.items():
        try:
            embedded[key] = await resolve_font_face(
                page, by_family.get(key[0], []), requirement, workdir)
        except Exception as exc:  # noqa: BLE001 - 单个字体失败只降级相关大标题
            errors.append(f"{requirement['family']}/{key[1]}: {str(exc).splitlines()[0][:160]}")
    apply_embedded_font_aliases(layers.get("items") or [], embedded)
    for item, keys, max_size in item_fonts:
        if max_size >= DISPLAY_FONT_MIN_PX and any(key not in embedded for key in keys):
            item["fallbackText"] = copy.deepcopy(item)
            item.update(kind="iso", reason="displayFont")
    layers["fonts"] = [
        {"family": value["family"], "slot": key[1], "path": value["path"]}
        for key, value in embedded.items()
    ]
    layers["fontStats"] = {
        "fontsEmbedded": len(embedded),
        "fontFallbacks": sum(1 for item, _, _ in item_fonts if item["kind"] == "iso"
                             and item.get("reason") == "displayFont"),
    }
    if errors:
        layers["fontStats"]["fontErrors"] = errors[:5]


async def fetch_stylesheet_fonts(page, urls):
    faces, seen = [], set()
    pending = list(dict.fromkeys(urls))
    while pending and len(seen) < 20:
        url = pending.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            css = (await fetch_bytes(page, url)).decode("utf-8", "replace")
        except Exception:  # noqa: BLE001 - 不可读的业务样式表不应阻断整页
            continue
        parsed, imports = parse_font_stylesheet(css, url)
        faces.extend(parsed)
        pending.extend(imports)
    return faces


def parse_font_stylesheet(css, base):
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    imports = [
        urljoin(base, match.group(1) or match.group(2))
        for match in re.finditer(
            r"@import\s+(?:url\(\s*)?(?:\"([^\"]+)\"|'([^']+)')\s*\)?[^;]*;", css, re.I)
    ]
    faces = []
    for match in re.finditer(r"@font-face\s*\{([^{}]*)\}", css, re.I):
        body = match.group(1)
        declarations = {
            key.lower(): value.strip()
            for key, value in re.findall(r"([\w-]+)\s*:\s*([^;]+)", body)
        }
        family = declarations.get("font-family", "").strip("\"'")
        if not family:
            continue
        faces.append({
            "family": family,
            "weight": declarations.get("font-weight", "normal"),
            "style": declarations.get("font-style", "normal"),
            "stretch": declarations.get("font-stretch", "normal"),
            "unicodeRange": declarations.get("unicode-range", "U+0-10FFFF"),
            "sources": parse_font_sources(declarations.get("src", ""), base),
        })
    return faces, imports


def parse_font_sources(value, base):
    sources = []
    pattern = re.compile(
        r"url\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^)]*?))\s*\)"
        r"(?:\s*format\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^)]*?))\s*\))?", re.I)
    for match in pattern.finditer(value):
        raw = next((part for part in match.group(1, 2, 3) if part), "").strip()
        fmt = next((part for part in match.group(4, 5, 6) if part), "").strip().lower()
        if raw:
            sources.append({"url": urljoin(base, raw), "format": fmt})
    return sources


def web_font_requirements(items):
    requirements, item_fonts = {}, []
    for item in items:
        if item.get("kind") != "text":
            continue
        keys, max_size = set(), 0
        for line in item.get("lines") or []:
            for run in line:
                max_size = max(max_size, float(run.get("size") or 0))
                slot = font_slot(run)
                weight = int(run.get("weight") or (700 if run.get("bold") else 400))
                latin = "".join(ch for ch in run.get("text", "") if not is_cjk(ch))
                east_asian = "".join(ch for ch in run.get("text", "") if is_cjk(ch))
                for family, text, web in (
                    (run.get("font"), latin, run.get("fontWeb")),
                    (run.get("ea"), east_asian, run.get("eaWeb")),
                ):
                    if not family or not text or not web:
                        continue
                    key = (family.lower(), slot, weight)
                    req = requirements.setdefault(key, {
                        "family": family, "slot": slot, "chars": set(),
                        "weight": weight,
                    })
                    req["chars"].update(text)
                    keys.add(key)
        if keys:
            item_fonts.append((item, keys, max_size))
    return requirements, item_fonts


def apply_embedded_font_aliases(items, embedded):
    """按实际 cmap 拆主字体/fallback run，并给精确 weight 的嵌入字体起别名。"""
    for item in items:
        if item.get("kind") not in ("text", "iso"):
            continue
        for line_index, line in enumerate(item.get("lines") or []):
            rebuilt = []
            for run in line:
                slot = font_slot(run)
                weight = int(run.get("weight") or (700 if run.get("bold") else 400))
                latin_family, ea_family = run.get("font"), run.get("ea")
                latin_key = ((latin_family.lower(), slot, weight)
                             if latin_family and run.get("fontWeb") else None)
                ea_key = ((ea_family.lower(), slot, weight)
                          if ea_family and run.get("eaWeb") else None)
                latin, east = embedded.get(latin_key), embedded.get(ea_key)
                if not latin and not east:
                    rebuilt.append(run)
                    continue
                run_rebuilt = []
                for char in run.get("text", ""):
                    current = dict(run, text=char)
                    if latin:
                        current["font"] = latin["family"]
                        if (not char.isspace() and not is_cjk(char)
                                and ord(char) not in latin["coverage"]):
                            current["font"] = run.get("fontFallback") or "Arial"
                            current["fontWeb"] = False
                    if east:
                        current["ea"] = east["family"]
                        if (not char.isspace() and is_cjk(char)
                                and ord(char) not in east["coverage"]):
                            current["ea"] = run.get("eaFallback") or "Microsoft YaHei"
                            current["eaWeb"] = False
                    if run_rebuilt and run_styles_equal(run_rebuilt[-1], current):
                        run_rebuilt[-1]["text"] += char
                    else:
                        run_rebuilt.append(current)
                rebuilt.extend(run_rebuilt)
            item["lines"][line_index] = rebuilt


def run_styles_equal(left, right):
    return {key: value for key, value in left.items() if key != "text"} == {
        key: value for key, value in right.items() if key != "text"}


def is_cjk(char):
    code = ord(char)
    return (0x3000 <= code <= 0x30FF or 0x3400 <= code <= 0x9FFF
            or 0xAC00 <= code <= 0xD7AF or 0xFF00 <= code <= 0xFFEF)


def font_slot(run):
    if run.get("bold") and run.get("italic"):
        return "boldItalic"
    if run.get("bold"):
        return "bold"
    if run.get("italic"):
        return "italic"
    return "regular"


async def resolve_font_face(page, faces, requirement, workdir):
    candidates = matching_font_faces(faces, requirement)
    needed = {ord(ch) for ch in requirement["chars"] if not ch.isspace()}
    chosen = [face for face in candidates if not needed or unicode_hits(face["unicodeRange"], needed)]
    if not chosen:
        raise RuntimeError("no @font-face source covers the title")
    decoded = []
    for index, face in enumerate(chosen):
        data = await fetch_convertible_font(
            page, face.get("sources") or [], workdir, index, requirement["weight"])
        ensure_editable_font(data)
        decoded.append(data)
    try:
        data = merge_font_data(decoded, workdir)
    except Exception:
        # Emoji、Thai 等字符通常由系统 fallback 提供；不能因为主字体少一个字符就让整段
        # 标题截图。合并失败时保留覆盖主文本最多的字体，其余字符交给 PPT fallback。
        data = max(zip(chosen, decoded),
                   key=lambda pair: len(unicode_points(pair[0]["unicodeRange"], needed)))[1]
    coverage = font_codepoints(data)
    if needed and not coverage.intersection(needed):
        raise RuntimeError("resolved font covers none of the requested characters")
    family = f"{requirement['family']} CCW{requirement['weight']}"
    data = rewrite_font_identity(
        data, family, requirement["slot"], requirement["weight"])
    ensure_editable_font(data)
    digest = hashlib.sha1(data).hexdigest()[:16]
    path = workdir / f"font-{safe_name(requirement['family'])}-{requirement['slot']}-{digest}.ttf"
    path.write_bytes(data)
    return {"family": family, "path": str(path), "coverage": coverage}


def font_codepoints(data):
    try:
        from fontTools.ttLib import TTFont

        return frozenset((TTFont(io.BytesIO(data)).getBestCmap() or {}).keys())
    except Exception:
        return frozenset()


def matching_font_faces(faces, requirement):
    italic = requirement["slot"] in ("italic", "boldItalic")
    styled = [face for face in faces
              if ("italic" in face.get("style", "").lower()
                  or "oblique" in face.get("style", "").lower()) == italic]
    if not styled:
        raise RuntimeError("matching font style not declared")
    scored = [(weight_distance(face.get("weight"), requirement["weight"]), face)
              for face in styled if face.get("sources")]
    if not scored:
        raise RuntimeError("font has no fetchable URL source")
    best = min(score for score, _ in scored)
    return [face for score, face in scored if score == best]


def weight_distance(descriptor, target):
    values = [int(value) for value in re.findall(r"\d+", descriptor or "")]
    if not values:
        values = [700 if (descriptor or "").strip().lower() == "bold" else 400]
    low, high = min(values), max(values)
    return low - target if target < low else target - high if target > high else 0


def unicode_points(descriptor, wanted):
    ranges = []
    for token in (descriptor or "U+0-10FFFF").split(","):
        match = re.search(r"U\+([0-9A-F?]+)(?:-([0-9A-F]+))?", token, re.I)
        if not match:
            continue
        low = int(match.group(1).replace("?", "0"), 16)
        high = int(match.group(2), 16) if match.group(2) else int(match.group(1).replace("?", "F"), 16)
        ranges.append((low, high))
    return {point for point in wanted if any(low <= point <= high for low, high in ranges)}


def unicode_hits(descriptor, wanted):
    return bool(unicode_points(descriptor, wanted))


async def fetch_convertible_font(page, sources, workdir, index, weight):
    errors = []
    preferred = sorted(sources, key=lambda source: font_source_rank(source))
    for source in preferred:
        try:
            raw = await fetch_bytes(page, source["url"])
            return normalize_font_data(raw, workdir, index, weight)
        except Exception as exc:  # noqa: BLE001 - src 可声明多种格式，逐个尝试
            errors.append(str(exc).splitlines()[0])
    raise RuntimeError(errors[-1] if errors else "font has no URL source")


def font_source_rank(source):
    text = f"{source.get('format', '')} {source.get('url', '')}".lower()
    if "truetype" in text or ".ttf" in text:
        return 0
    if "opentype" in text or ".otf" in text:
        return 1
    if "woff2" in text:
        return 3
    return 2


def normalize_font_data(data, workdir, index, weight=400):
    if len(data) > MAX_FONT_BYTES:
        raise RuntimeError("font exceeds 20 MB")
    if data[:4] in (b"\x00\x01\x00\x00", b"OTTO", b"true", b"typ1"):
        return instantiate_font(data, weight)
    if data[:4] == b"wOFF":
        return instantiate_font(unpack_woff(data), weight)
    if data[:4] == b"wOF2":
        return unpack_woff2(data, workdir, index, weight)
    raise RuntimeError(f"unsupported font signature {data[:4]!r}")


def unpack_woff(data):
    if len(data) < 44:
        raise RuntimeError("truncated WOFF font")
    _, flavor, _, count = struct.unpack_from(">4sI I H", data, 0)
    entries, offset = [], 44
    for _ in range(count):
        tag, source, packed, length, checksum = struct.unpack_from(">4sIIII", data, offset)
        offset += 20
        chunk = data[source:source + packed]
        raw = zlib.decompress(chunk) if packed < length else chunk
        if len(raw) != length:
            raise RuntimeError("invalid WOFF table length")
        entries.append((tag, checksum, raw))
    power = 1 << (count.bit_length() - 1)
    header = struct.pack(">IHHHH", flavor, count, power * 16, power.bit_length() - 1,
                         count * 16 - power * 16)
    table_offset = 12 + count * 16
    directory, body = bytearray(), bytearray()
    for tag, checksum, raw in entries:
        directory.extend(struct.pack(">4sIII", tag, checksum, table_offset + len(body), len(raw)))
        body.extend(raw)
        body.extend(b"\0" * (-len(raw) % 4))
    return header + directory + body


def unpack_woff2(data, workdir, index, weight):
    try:
        from fontTools.ttLib import TTFont

        font = TTFont(io.BytesIO(data))
        font = instantiate_ttfont(font, weight)
        font.flavor = None
        output = io.BytesIO()
        require_harfbuzz_repack(font)
        font.save(output)
        return output.getvalue()
    except ImportError:
        pass
    executable = shutil.which("fonttools")
    if not executable:
        raise RuntimeError("WOFF2 needs fonttools[woff]")
    source = workdir / f"source-{index}.woff2"
    target = workdir / f"source-{index}.ttf"
    source.write_bytes(data)
    completed = subprocess.run(
        [executable, "ttLib.woff2", "decompress", "-q", "-o", str(target), str(source)],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=30)
    if completed.returncode or not target.exists():
        raise RuntimeError("WOFF2 conversion failed")
    return target.read_bytes()


def instantiate_font(data, weight):
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        return data
    font = TTFont(io.BytesIO(data))
    if "fvar" not in font:
        return data
    font = instantiate_ttfont(font, weight)
    output = io.BytesIO()
    require_harfbuzz_repack(font)
    font.save(output)
    return output.getvalue()


def instantiate_ttfont(font, weight):
    if "fvar" not in font:
        return font
    from fontTools.varLib.instancer import instantiateVariableFont

    location = {
        axis.axisTag: weight if axis.axisTag == "wght" else axis.defaultValue
        for axis in font["fvar"].axes
    }
    return instantiateVariableFont(font, location, inplace=False)


def require_harfbuzz_repack(font):
    """失败时立即降级该字体，避免 FontTools 纯 Python 溢出修复无限重试。"""
    from fontTools.ttLib.tables.otBase import USE_HARFBUZZ_REPACKER

    font.cfg[USE_HARFBUZZ_REPACKER] = True


def rewrite_font_identity(data, family, slot, weight):
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        return data
    font = TTFont(io.BytesIO(data))
    bold = slot in ("bold", "boldItalic")
    italic = slot in ("italic", "boldItalic")
    subfamily = ("Bold " if bold else "") + ("Italic" if italic else "")
    subfamily = subfamily.strip() or "Regular"
    full = family if subfamily == "Regular" else f"{family} {subfamily}"
    postscript = re.sub(r"[^A-Za-z0-9-]", "", family.replace(" ", "-"))
    if subfamily != "Regular":
        postscript += "-" + subfamily.replace(" ", "")
    names = {1: family, 2: subfamily, 3: f"{family};{subfamily};capture.py",
             4: full, 6: postscript, 16: family, 17: subfamily}
    table = font["name"]
    table.names = [record for record in table.names if record.nameID not in names]
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)
    if "OS/2" in font:
        os2 = font["OS/2"]
        os2.usWeightClass = max(1, min(1000, weight))
        os2.fsSelection &= ~((1 << 0) | (1 << 5) | (1 << 6))
        os2.fsSelection |= (1 << 0 if italic else 0) | (1 << 5 if bold else 0)
        if not bold and not italic:
            os2.fsSelection |= 1 << 6
    if "head" in font:
        font["head"].macStyle = (font["head"].macStyle & ~3) | (1 if bold else 0) | (2 if italic else 0)
    if "post" in font:
        font["post"].italicAngle = -12 if italic else 0
    if "STAT" in font:
        del font["STAT"]
    output = io.BytesIO()
    require_harfbuzz_repack(font)
    font.save(output)
    return output.getvalue()


def merge_font_data(fonts, workdir):
    unique = {hashlib.sha1(data).hexdigest(): data for data in fonts}
    if len(unique) == 1:
        return next(iter(unique.values()))
    inputs = []
    for index, data in enumerate(unique.values()):
        path = workdir / f"merge-{index}.ttf"
        path.write_bytes(data)
        inputs.append(str(path))
    target = workdir / "merged.ttf"
    try:
        from fontTools.merge import Merger

        merged = Merger().merge(inputs)
        require_harfbuzz_repack(merged)
        merged.save(target)
    except ImportError:
        executable = shutil.which("pyftmerge")
        if not executable:
            raise RuntimeError("font subsets need fonttools to merge")
        completed = subprocess.run(
            [executable, f"--output-file={target}", *inputs],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60)
        if completed.returncode:
            raise RuntimeError("font subset merge failed")
    return target.read_bytes()


def ensure_editable_font(data):
    os2 = sfnt_table(data, b"OS/2")
    if os2 is None or len(os2) < 10:
        raise RuntimeError("font has no OS/2 embedding permissions")
    fs_type = struct.unpack_from(">H", os2, 8)[0]
    if fs_type & 0x0002:
        raise RuntimeError("font license forbids embedding")
    if fs_type & 0x0200:
        raise RuntimeError("font only permits bitmap embedding")
    if fs_type & 0x0004 and not fs_type & 0x0008:
        raise RuntimeError("font permits preview/print but not editable embedding")


def sfnt_table(data, wanted):
    if len(data) < 12 or data[:4] not in (b"\x00\x01\x00\x00", b"OTTO", b"true", b"typ1"):
        return None
    count = struct.unpack_from(">H", data, 4)[0]
    for index in range(count):
        pos = 12 + index * 16
        if pos + 16 > len(data):
            return None
        tag, _, offset, length = struct.unpack_from(">4sIII", data, pos)
        if tag == wanted and offset + length <= len(data):
            return data[offset:offset + length]
    return None


def safe_name(value):
    return re.sub(r"[^A-Za-z0-9_.-]+", "-", value).strip("-")[:48] or "font"


def place_picture(item, data, stem):
    """返回 {media, place, geom, radius}；表达不了时抛出原因。"""
    from PIL import Image

    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except Exception as exc:  # noqa: BLE001 - SVG、AVIF 等 Pillow 读不了的
        raise RuntimeError(f"not a raster image ({data[:5]!r})") from exc
    nat_w, nat_h = image.size
    box = item["box"]
    drawn = drawn_rect(item, box, nat_w, nat_h)
    if drawn is None:
        raise RuntimeError(f"unsupported fit {item.get('fit')}")
    visible = intersect(drawn, item["paint"])
    if visible and item.get("clip"):
        visible = intersect(visible, item["clip"])
    if not visible:
        return {"kind": "drop"}
    geom, radius, paths = picture_geometry(item, visible)
    if geom is None:
        raise RuntimeError("rounded or partial clip")
    sx, sy = nat_w / drawn["w"], nat_h / drawn["h"]
    crop = (round((visible["x"] - drawn["x"]) * sx), round((visible["y"] - drawn["y"]) * sy),
            round((visible["x"] + visible["w"] - drawn["x"]) * sx), round((visible["y"] + visible["h"] - drawn["y"]) * sy))
    image = image.crop(crop)
    limit = (visible["w"] * PICTURE_MAX_SCALE, visible["h"] * PICTURE_MAX_SCALE)
    if image.width > limit[0] * 1.05 or image.height > limit[1] * 1.05:
        image = image.resize((max(1, round(limit[0])), max(1, round(limit[1]))), Image.LANCZOS)
    return {"media": save_picture(image, stem), "place": visible, "geom": geom,
            "radius": radius, "paths": paths}


def save_picture(image, stem):
    has_alpha = image.mode in ("RGBA", "LA", "PA") or (image.mode == "P" and "transparency" in image.info)
    if has_alpha:
        path = f"{stem}.png"
        image.convert("RGBA").save(path, optimize=True)
    else:
        path = f"{stem}.jpg"
        image.convert("RGB").save(path, quality=90)
    return path


def drawn_rect(item, box, nat_w, nat_h):
    """整张原图在页面上画出来的矩形（可能比可见区域大，超出部分被裁掉）。"""
    fit = item.get("fit") or {}
    if item["source"] == "img":
        w, h = object_fit_size(fit.get("objectFit") or "fill", box, nat_w, nat_h)
        pos = fit.get("position") or "50% 50%"
    else:
        if (fit.get("repeat") or "").split()[0] not in ("no-repeat",) and not covers(fit, box, nat_w, nat_h):
            return None
        w, h = background_size(fit.get("size") or "auto", box, nat_w, nat_h)
        pos = fit.get("position") or "0% 0%"
    if w <= 0 or h <= 0:
        return None
    px, py = position_offset(pos, box["w"] - w, box["h"] - h)
    if px is None:
        return None
    return {"x": box["x"] + px, "y": box["y"] + py, "w": w, "h": h}


def object_fit_size(mode, box, nat_w, nat_h):
    if mode == "fill":
        return box["w"], box["h"]
    cover = max(box["w"] / nat_w, box["h"] / nat_h)
    contain = min(box["w"] / nat_w, box["h"] / nat_h)
    scale = {"cover": cover, "contain": contain, "none": 1.0, "scale-down": min(1.0, contain)}.get(mode, 1.0)
    return nat_w * scale, nat_h * scale


def background_size(size, box, nat_w, nat_h):
    if size == "cover" or size == "contain":
        return object_fit_size(size, box, nat_w, nat_h)
    parts = (size.split() + ["auto"])[:2]
    w = length(parts[0], box["w"])
    h = length(parts[1], box["h"])
    if w is None and h is None:
        return nat_w, nat_h
    if w is None:
        return nat_w * h / nat_h, h
    if h is None:
        return w, nat_h * w / nat_w
    return w, h


def covers(fit, box, nat_w, nat_h):
    """平铺的背景只有一张就铺满时才等价于单张图。"""
    w, h = background_size(fit.get("size") or "auto", box, nat_w, nat_h)
    px, py = position_offset(fit.get("position") or "0% 0%", box["w"] - w, box["h"] - h)
    return px is not None and px <= EPS and py <= EPS and px + w >= box["w"] - EPS and py + h >= box["h"] - EPS


def length(text, base):
    if text == "auto":
        return None
    if text.endswith("%"):
        return float(text[:-1]) / 100 * base
    if text.endswith("px"):
        return float(text[:-2])
    return None


def position_offset(text, free_x, free_y):
    """计算值总是「x y」两段，每段是百分比、px 或 calc(% + px)；看不懂的返回 (None, None)。"""
    parts = re.findall(r"calc\([^)]*\)|\S+", text.split(",")[0])
    if len(parts) != 2:
        return None, None
    return offset_part(parts[0], free_x), offset_part(parts[1], free_y)


def offset_part(text, free):
    keyword = {"left": 0, "top": 0, "center": 50, "right": 100, "bottom": 100}
    if text in keyword:
        return keyword[text] / 100 * free
    total = 0.0
    for sign, number, unit in re.findall(r"([+-]?)\s*([\d.]+)(%|px)", text):
        value = float(number) / 100 * free if unit == "%" else float(number)
        total += -value if sign == "-" else value
    if not re.search(r"[\d.]+(%|px)", text):
        return None
    return total


def rounded_rect_path(width, height, corners):
    if not corners or len(corners) != 4 or width <= 0 or height <= 0:
        return None
    tl, tr, br, bl = normalize_corner_radii(width, height, corners)
    # 每个四分之一椭圆用一段标准三次贝塞尔表示。直线采样在大拱门上会露出明显折角，
    # 而继续增加采样点只会让 PPTX 更大，仍不能得到真正平滑的可编辑轮廓。
    kappa = 4 * (math.sqrt(2) - 1) / 3

    def point(x, y):
        return {"x": round(x / width * 100000), "y": round(y / height * 100000)}

    commands = [{"type": "move", "points": [point(tl[0], 0)]}]

    def line(x, y):
        commands.append({"type": "line", "points": [point(x, y)]})

    def corner(start, controls, end, radius):
        line(*start)
        if min(radius) <= 0.001:
            if math.dist(start, end) > 0.001:
                line(*end)
            return
        commands.append({
            "type": "cubic",
            "points": [point(*controls[0]), point(*controls[1]), point(*end)],
        })

    corner(
        (width - tr[0], 0),
        ((width - tr[0] + kappa * tr[0], 0), (width, tr[1] - kappa * tr[1])),
        (width, tr[1]), tr,
    )
    corner(
        (width, height - br[1]),
        ((width, height - br[1] + kappa * br[1]), (width - br[0] + kappa * br[0], height)),
        (width - br[0], height), br,
    )
    corner(
        (bl[0], height),
        ((bl[0] - kappa * bl[0], height), (0, height - bl[1] + kappa * bl[1])),
        (0, height - bl[1]), bl,
    )
    corner(
        (0, tl[1]),
        ((0, tl[1] - kappa * tl[1]), (tl[0] - kappa * tl[0], 0)),
        (tl[0], 0), tl,
    )
    return [{"closed": True, "commands": commands}]


def normalize_corner_radii(width, height, corners):
    radii = []
    for corner in corners:
        rx = max(0.0, min(width, float(corner[0])))
        ry = max(0.0, min(height, float(corner[1])))
        # CSS 规定任一轴半径为零时整个角都是直角，不能保留另一轴形成退化曲线。
        radii.append([rx, ry] if min(rx, ry) > 0.001 else [0.0, 0.0])
    tl, tr, br, bl = radii
    ratios = [
        width / total for total in (
            tl[0] + tr[0], bl[0] + br[0],
        ) if total > width
    ]
    ratios.extend(
        height / total for total in (
            tl[1] + bl[1], tr[1] + br[1],
        ) if total > height
    )
    scale = min([1.0, *ratios])
    return [[rx * scale, ry * scale] for rx, ry in radii]


def picture_geometry(item, visible):
    """图片自身或祖先的圆角必须能由一个预设/自定义几何表达，否则继续回退截图。"""
    radius = item.get("radius") or 0
    clip_radius = item.get("clipRadius") or 0
    clip_rect = item.get("clipRadiusRect")
    whole = same_rect(visible, item["paint"])
    if radius == -1:
        paths = rounded_rect_path(visible["w"], visible["h"], item.get("radiusCorners")) if whole and not clip_radius else None
        return ("custom", 0, paths) if paths else (None, None, None)
    if clip_radius == -1:
        paths = rounded_rect_path(
            visible["w"], visible["h"], item.get("clipCorners")
        ) if clip_rect and same_rect(visible, clip_rect) and not radius else None
        return ("custom", 0, paths) if paths else (None, None, None)
    if clip_radius and clip_rect and touches_corners(visible, clip_rect, clip_radius):
        if not same_rect(visible, clip_rect) or (radius and radius != clip_radius and radius != "ellipse"):
            return None, None, None
        return "roundRect", clip_radius, None
    if radius == "ellipse":
        return ("ellipse", 0, None) if whole else (None, None, None)
    if radius:
        return ("roundRect", radius, None) if whole else (None, None, None)
    return "rect", 0, None


def touches_corners(r, rr, rad):
    hit_x = r["x"] < rr["x"] + rad or r["x"] + r["w"] > rr["x"] + rr["w"] - rad
    hit_y = r["y"] < rr["y"] + rad or r["y"] + r["h"] > rr["y"] + rr["h"] - rad
    return hit_x and hit_y


def same_rect(a, b):
    return all(abs(a[k] - b[k]) <= EPS for k in ("x", "y", "w", "h"))


def intersect(a, b):
    x, y = max(a["x"], b["x"]), max(a["y"], b["y"])
    right, bottom = min(a["x"] + a["w"], b["x"] + b["w"]), min(a["y"] + a["h"], b["y"] + b["h"])
    if right - x < 0.5 or bottom - y < 0.5:
        return None
    return {"x": x, "y": y, "w": right - x, "h": bottom - y}


# ── 写 PPTX ─────────────────────────────────────────────────────────────────

NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_REL = "http://schemas.openxmlformats.org/package/2006/relationships"
REL_BASE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
CT_BASE = "application/vnd.openxmlformats-officedocument.presentationml"
XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
PNS = f'xmlns:a="{NS_A}" xmlns:r="{NS_R}" xmlns:p="{NS_P}"'
CJK = re.compile(r"[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]")
XML_ILLEGAL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
EMPTY_GROUP = ('<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
               '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/>'
               '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>')
# 文本框在墨迹宽度之外多留的余量：用户机器上没有原字体时，替代字体往往更宽，
# 不留余量就会在不该换行的地方多折一行。
BOX_SLACK_RATIO = 0.08
BOX_SLACK_MIN_PX = 6
DASH = {"dashed": "dash", "dotted": "sysDot"}
ISO_NAMES = {"iso": "Layer", "snap": "Snapshot"}


class Media:
    """整个包共用一份媒体表，内容相同的图只存一次（同一张底纹、同一个图标常在多页出现）。"""

    def __init__(self, archive):
        self.archive = archive
        self.names = {}

    def add(self, path):
        data = Path(path).read_bytes()
        digest = hashlib.sha1(data).hexdigest()
        if digest not in self.names:
            name = f"image{len(self.names) + 1}.{media_ext(path)}"
            self.archive.writestr(f"ppt/media/{name}", data)
            self.names[digest] = name
        return self.names[digest]

    def exts(self):
        return {name.rsplit(".", 1)[1] for name in self.names.values()}


def write_pptx(slides, target, title="", speaker_notes=None):
    """slides: [(底图路径, capture_layers 的结果或 None)]；speaker_notes 与页序一一对应。"""
    if not slides:
        raise ValueError("no slides to write")
    notes = normalize_speaker_notes(speaker_notes, len(slides))
    notes_by_slide = {
        slide_index: (note_index, text)
        for note_index, (slide_index, text) in enumerate(
            ((index, text) for index, text in enumerate(notes, start=1) if text),
            start=1,
        )
    }
    width, height = slide_size_px(slides)
    scale = SLIDE_LONG_EDGE_EMU / max(width, height)
    size = (round(width * scale), round(height * scale))
    fonts = collect_package_fonts(slides)
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        media = Media(archive)
        for index, (image, layers) in enumerate(slides, start=1):
            rels = [media.add(image)]
            xml = slide_xml(layers, size, width, height, media, rels)
            archive.writestr(f"ppt/slides/slide{index}.xml", xml)
            note = notes_by_slide.get(index)
            archive.writestr(
                f"ppt/slides/_rels/slide{index}.xml.rels",
                slide_rels(rels, note[0] if note else None),
            )
        write_notes_parts(archive, notes_by_slide)
        for face in flatten_package_fonts(fonts):
            archive.writestr(f"ppt/fonts/font{face['part']}.fntdata", face["data"])
        write_package_parts(
            archive, len(slides), size, media.exts(), title, fonts, len(notes_by_slide))


def normalize_speaker_notes(speaker_notes, count):
    if speaker_notes is None:
        return [""] * count
    notes = list(speaker_notes)
    if len(notes) != count:
        raise ValueError(f"speaker_notes has {len(notes)} item(s), expected {count}")
    return [str(note or "").strip() for note in notes]


def collect_package_fonts(slides):
    grouped = {}
    for _, layers in slides:
        for font in (layers or {}).get("fonts") or []:
            key = (font["family"].lower(), font["slot"])
            data = Path(font["path"]).read_bytes()
            grouped.setdefault(key, (font["family"], {}))[1][hashlib.sha1(data).hexdigest()] = data
    families = {}
    with tempfile.TemporaryDirectory(prefix="capture-fonts-") as temp:
        for index, ((key, slot), (family, variants)) in enumerate(grouped.items()):
            values = dedupe_font_variants(list(variants.values()))
            font_dir = Path(temp) / str(index)
            font_dir.mkdir()
            try:
                data = merge_font_data(values, font_dir)
            except Exception:  # noqa: BLE001 - 每页子集不能合并时保留覆盖字符最多的版本
                data = max(values, key=len)
            entry = families.setdefault(key, {"family": family, "faces": {}})
            entry["faces"][slot] = data
    return list(families.values())


def dedupe_font_variants(values):
    """只去掉真正等价的跨页字体；相同 cmap 不代表相同字重或字面度量。"""
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        return values
    by_identity = {}
    for data in values:
        try:
            font = TTFont(io.BytesIO(data))
            cmap = tuple(sorted((font.getBestCmap() or {}).items()))
            os2 = font["OS/2"] if "OS/2" in font else None
            post = font["post"] if "post" in font else None
            metrics = font["hmtx"].metrics if "hmtx" in font else {}
            used_metrics = tuple((glyph, metrics.get(glyph)) for _, glyph in cmap)
            names = ()
            if "name" in font:
                names = tuple(sorted({
                    record.toUnicode() for record in font["name"].names
                    if record.nameID in (2, 6, 17)
                }))
            identity = (
                cmap,
                getattr(os2, "usWeightClass", None),
                getattr(os2, "usWidthClass", None),
                getattr(os2, "fsSelection", None),
                getattr(post, "italicAngle", None),
                names,
                used_metrics,
            )
        except Exception:  # noqa: BLE001 - 解析失败留给后续合并逻辑处理
            identity = ("bytes", hashlib.sha1(data).hexdigest())
        previous = by_identity.get(identity)
        if previous is None or len(data) > len(previous):
            by_identity[identity] = data
    return list(by_identity.values())


def flatten_package_fonts(fonts):
    faces, part = [], 0
    for font in fonts:
        for slot in FONT_SLOTS:
            data = font["faces"].get(slot)
            if data is None:
                continue
            part += 1
            faces.append({"family": font["family"], "slot": slot,
                          "data": sfnt_to_eot(data, font["family"], slot),
                          "part": part, "rid": 5 + part})
    return faces


def sfnt_to_eot(data, family, slot):
    os2, head = sfnt_table(data, b"OS/2"), sfnt_table(data, b"head")
    if os2 is None or len(os2) < 78 or head is None or len(head) < 12:
        raise RuntimeError("font cannot be wrapped as Embedded OpenType")
    bold, italic = slot in ("bold", "boldItalic"), slot in ("italic", "boldItalic")
    weight = struct.unpack_from(">H", os2, 4)[0]
    fs_type = struct.unpack_from(">H", os2, 8)[0]
    panose = os2[32:42]
    unicode_ranges = struct.unpack_from(">4I", os2, 42)
    code_pages = struct.unpack_from(">2I", os2, 78) if len(os2) >= 86 else (0, 0)
    checksum = struct.unpack_from(">I", head, 8)[0]
    subfamily = ("Bold " if bold else "") + ("Italic" if italic else "")
    subfamily = subfamily.strip() or "Regular"
    full = family if subfamily == "Regular" else f"{family} {subfamily}"
    family, subfamily, version, full = eot_names(
        data, family, subfamily, full)
    names = b"".join(eot_string(value) for value in (
        family, subfamily, version, full)) + b"\0\0"
    prefix_format = "<IIII10sBBIHH4I2II4IH"
    values = (0, len(data), 0x00020001, 0, panose, 1, int(italic), weight,
              fs_type, 0x504C, *unicode_ranges, *code_pages, checksum, 0, 0, 0, 0, 0)
    prefix = struct.pack(prefix_format, *values)
    size = len(prefix) + len(names) + len(data)
    prefix = struct.pack(prefix_format, size, *values[1:])
    return prefix + names + data


def eot_string(value):
    encoded = value.encode("utf-16le")
    return struct.pack("<H", len(encoded)) + encoded + b"\0\0"


def eot_names(data, family, subfamily, full):
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        return family, subfamily, "Version 1.0", full
    table = TTFont(io.BytesIO(data))["name"]

    def value(name_id, fallback):
        record = table.getName(name_id, 3, 1, 0x409)
        return record.toUnicode() if record is not None else fallback

    return value(1, family), value(2, subfamily), value(5, "Version 1.0"), value(4, full)


def slide_size_px(slides):
    """幻灯片尺寸只有一个，取第一页；探针失败时退回图片尺寸（已含 dsf，比例仍对）。"""
    for _, layers in slides:
        if layers and layers.get("width") and layers.get("height"):
            return float(layers["width"]), float(layers["height"])
    from PIL import Image  # 只有所有页都没有探针结果时才会走到这里

    with Image.open(slides[0][0]) as image:
        return float(image.width), float(image.height)


def media_ext(path):
    suffix = Path(path).suffix.lower().lstrip(".")
    if suffix in ("jpg", "jpeg"):
        return "jpg"
    if suffix == "png":
        return "png"
    raise ValueError(f"PPTX cannot embed .{suffix} images, capture with --image-format png or jpeg")


def slide_xml(layers, size, width, height, media, rels):
    """rels[0] 是底图（rId2），其余媒体依次往后排；图层按探针给的自下而上顺序写。"""
    layers = layers or {}
    # 各页尺寸不一时按比例塞进同一张幻灯片；通常所有页一样大，这里就是 1。
    page_w = float(layers.get("width") or width)
    page_h = float(layers.get("height") or height)
    emu = min(size[0] / page_w, size[1] / page_h)
    parts = []
    next_shape_id = 2
    for item in layers.get("items") or []:
        kind = item["kind"]
        if kind == "shape":
            parts.append(shape_xml(item, emu, next_shape_id))
            next_shape_id += 1
        elif kind == "text":
            text_parts = text_box_xmls(item, emu, next_shape_id)
            parts.extend(text_parts)
            next_shape_id += len(text_parts)
        elif item.get("media"):
            rels.append(media.add(item["media"]))
            parts.append(picture_xml(item, emu, next_shape_id, f"rId{len(rels) + 1}"))
            next_shape_id += 1
    return (f'{XML_HEAD}<p:sld {PNS}><p:cSld>'
            '<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId2"/>'
            '<a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>'
            f'<p:spTree>{EMPTY_GROUP}{"".join(parts)}</p:spTree></p:cSld>'
            '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>')


def xfrm(x, y, w, h, emu):
    return (f'<a:xfrm><a:off x="{round(x * emu)}" y="{round(y * emu)}"/>'
            f'<a:ext cx="{max(1, round(w * emu))}" cy="{max(1, round(h * emu))}"/></a:xfrm>')


def custom_geometry(paths, filled, stroked):
    body = []
    for path in paths or []:
        commands = custom_path_commands(path)
        if not commands:
            continue
        if path.get("closed"):
            commands.append("<a:close/>")
        body.append(
            f'<a:path w="100000" h="100000" fill="{"norm" if filled else "none"}" '
            f'stroke="{1 if stroked else 0}">{"".join(commands)}</a:path>'
        )
    return ('<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/>'
            f'<a:rect l="l" t="t" r="r" b="b"/><a:pathLst>{"".join(body)}</a:pathLst></a:custGeom>')


def custom_path_commands(path):
    commands = path.get("commands") or []
    if commands:
        return [custom_path_command(command) for command in commands]
    points = path.get("points") or []
    if len(points) < 2:
        return []
    out = [f"<a:moveTo>{drawing_point(points[0])}</a:moveTo>"]
    out.extend(f"<a:lnTo>{drawing_point(point)}</a:lnTo>" for point in points[1:])
    return out


def custom_path_command(command):
    points = command.get("points") or []
    kind = command.get("type")
    if kind == "move" and len(points) == 1:
        return f"<a:moveTo>{drawing_point(points[0])}</a:moveTo>"
    if kind == "line" and len(points) == 1:
        return f"<a:lnTo>{drawing_point(points[0])}</a:lnTo>"
    if kind == "cubic" and len(points) == 3:
        return f'<a:cubicBezTo>{"".join(drawing_point(point) for point in points)}</a:cubicBezTo>'
    raise ValueError(f"unsupported custom path command: {kind} with {len(points)} point(s)")


def drawing_point(point):
    return f'<a:pt x="{point["x"]}" y="{point["y"]}"/>'


def geometry(geom, radius, w, h, paths=None, corners=None, filled=False, stroked=False):
    if geom == "custom":
        return custom_geometry(paths, filled, stroked)
    if geom == "customRoundRect":
        return custom_geometry(rounded_rect_path(w, h, corners), filled, stroked)
    if geom == "roundRect" and radius > 0:
        adj = min(50000, round(radius / max(0.01, min(w, h)) * 100000))
        return f'<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val {adj}"/></a:avLst></a:prstGeom>'
    if geom == "ellipse":
        return '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>'
    return '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'


def color_xml(color, alpha):
    alpha = max(0.0, min(1.0, float(alpha)))
    inner = f'<a:alpha val="{round(alpha * 100000)}"/>' if alpha < 0.999 else ""
    return f'<a:srgbClr val="{color}">{inner}</a:srgbClr>'


def fill_xml(fill, alpha):
    if not fill:
        return "<a:noFill/>"
    if fill["type"] == "solid":
        return f'<a:solidFill>{color_xml(fill["color"], fill["alpha"] * alpha)}</a:solidFill>'
    stops = gradient_stops(fill["stops"])
    gs = "".join(f'<a:gs pos="{round(s["pos"] * 100000)}">{color_xml(s["color"], s["alpha"] * alpha)}</a:gs>'
                 for s in stops)
    # CSS 的角度 0 朝上、顺时针；DrawingML 的 lin 0 朝右、顺时针。
    angle = round(((fill["angle"] - 90) % 360) * 60000)
    return f'<a:gradFill rotWithShape="1"><a:gsLst>{gs}</a:gsLst><a:lin ang="{angle}" scaled="0"/></a:gradFill>'


def gradient_stops(stops):
    """全透明的色标借相邻不透明色标的颜色：浏览器按预乘 alpha 插值，淡出不会发灰；
    PowerPoint 直接插 RGB，transparent（透明黑）会把中段染暗。"""
    out = [dict(s) for s in stops]
    for index, stop in enumerate(out):
        if stop["alpha"] > 0.001:
            continue
        near = [s for s in out[index + 1:] if s["alpha"] > 0.001][:1] or \
               [s for s in reversed(out[:index]) if s["alpha"] > 0.001][:1]
        if near:
            stop["color"] = near[0]["color"]
    return out


def shadow_xml(shadow, emu, alpha=1.0):
    """CSS 的 x/y 偏移换成 PPTX 的距离 + 方向角（六万分之一度，0 度朝右、顺时针）。"""
    if not shadow:
        return ""
    dist = math.hypot(shadow["x"], shadow["y"])
    angle = math.degrees(math.atan2(shadow["y"], shadow["x"])) % 360
    return (f'<a:effectLst><a:outerShdw blurRad="{round(shadow["blur"] * emu)}" '
            f'dist="{round(dist * emu)}" dir="{round(angle * 60000)}" algn="ctr" rotWithShape="0">'
            f'{color_xml(shadow["color"], shadow["alpha"] * alpha)}</a:outerShdw></a:effectLst>')


def shape_xml(item, emu, shape_id):
    x, y, w, h = item["x"], item["y"], item["w"], item["h"]
    radius = item.get("radius") or 0
    alpha = float(item.get("alpha", 1))
    line = item.get("line")
    custom = item.get("geom") in ("custom", "customRoundRect")
    line_xml = "<a:ln><a:noFill/></a:ln>"
    if line:
        # CSS 边框画在盒子内侧，PPTX 的线压在几何轮廓正中：轮廓往里收半个线宽。
        if not custom:
            half = line["w"] / 2
            x, y, w, h = x + half, y + half, max(0.01, w - line["w"]), max(0.01, h - line["w"])
            radius = max(0, radius - half)
        dash = f'<a:prstDash val="{DASH[line["dash"]]}"/>' if line["dash"] in DASH else ""
        cap = {"round": "rnd", "square": "sq", "butt": "flat"}.get(line.get("cap"))
        cap_attr = f' cap="{cap}"' if cap else ""
        join = {"round": "<a:round/>", "bevel": "<a:bevel/>",
                "miter": "<a:miter lim=\"800000\"/>"}.get(line.get("join"), "")
        line_xml = (f'<a:ln w="{round(line["w"] * emu)}"{cap_attr}>'
                    f'<a:solidFill>{color_xml(line["color"], line["alpha"] * alpha)}</a:solidFill>'
                    f'{dash}{join}</a:ln>')
    return (f'<p:sp><p:nvSpPr><p:cNvPr id="{shape_id}" name="Shape {shape_id - 1}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr>{xfrm(x, y, w, h, emu)}'
            f'{geometry(item.get("geom"), radius, w, h, item.get("paths"), item.get("corners"), bool(item.get("fill")), bool(line))}'
            f'{fill_xml(item.get("fill"), alpha)}{line_xml}{shadow_xml(item.get("shadow"), emu, alpha)}</p:spPr>'
            '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>')


def picture_xml(item, emu, shape_id, rel_id):
    place = item["place"]
    kind = item["kind"]
    alpha = float(item.get("alpha", 1)) if kind == "picture" else 1.0
    amt = f'<a:alphaModFix amt="{round(alpha * 100000)}"/>' if alpha < 0.999 else ""
    base_name = "Missing image" if item.get("placeholder") else ISO_NAMES.get(kind, "Picture")
    name = f'{base_name} {shape_id - 1}'
    if kind != "picture":
        name += f' ({item.get("reason", "")})'
    description = item.get("alt") or ""
    if item.get("placeholder"):
        source = (item.get("missingMedia") or {}).get("url") or ""
        description = f"Missing image: {source}" + (f"; {description}" if description else "")
    descr = xml_attr(description)
    shaped = kind == "picture" or item.get("tight")
    geom = geometry(item.get("geom") if shaped else "rect", item.get("radius") or 0,
                    place["w"], place["h"], item.get("paths"), filled=True)
    shadow = shadow_xml(item.get("shadow"), emu) if item.get("tight") else ""
    return (f'<p:pic><p:nvPicPr><p:cNvPr id="{shape_id}" name="{xml_attr(name)}" descr="{descr}"/>'
            '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>'
            f'<p:blipFill><a:blip r:embed="{rel_id}">{amt}</a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill>'
            f'<p:spPr>{xfrm(place["x"], place["y"], place["w"], place["h"], emu)}{geom}{shadow}</p:spPr></p:pic>')


def text_box_xmls(box, emu, shape_id):
    """长文逐行落框，消除 PowerPoint 行距误差的逐行累积；短标题仍保持一个文本框。"""
    line_boxes = box.get("lineBoxes") or []
    lines = box.get("lines") or []
    if len(lines) <= 4 or len(line_boxes) != len(lines):
        return [text_box_xml(box, emu, shape_id)]
    parts = []
    for line, line_box in zip(lines, line_boxes):
        if not line:
            continue
        current = dict(box, x=line_box["x"], y=line_box["y"],
                       w=line_box["w"], h=line_box["h"],
                       firstLineHeight=line_box["h"], lineHeight=line_box["h"],
                       lines=[line])
        parts.append(text_box_xml(current, emu, shape_id + len(parts)))
    return parts or [text_box_xml(box, emu, shape_id)]


def text_box_xml(box, emu, shape_id):
    x, width = widen(box)
    # 浏览器把行高多出来的部分上下平分（half-leading），墨迹顶部之上还有半份余量；
    # PowerPoint 的固定行距从行框顶部开始排，所以文本框要往上提这半份。行高比字形还
    # 紧的标题这半份是负的，文本框反而下移，同样成立，所以不能拿字形高度去兜底。
    pitch = box["lineHeight"]
    y = box["y"] - (pitch - box["firstLineHeight"]) / 2
    height = pitch * len(box["lines"])
    paragraphs = paragraph_xml(box, emu, pt100(pitch, emu))
    return (f'<p:sp><p:nvSpPr><p:cNvPr id="{shape_id}" name="Text {shape_id - 1}"/>'
            '<p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr>{xfrm(x, y, width, height, emu)}'
            '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>'
            # 行已经由浏览器逐字测量并用软换行固定；让 PowerPoint 再按替代字体宽度
            # 自动折行，会凭空多出一行并与下面内容碰撞。关闭折行后仍允许整体缩小，
            # 避免目标字体字面更宽时越过文本框并侵入相邻标题。
            '<p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t">'
            f'<a:normAutofit/></a:bodyPr><a:lstStyle/>{paragraphs}</p:txBody></p:sp>')


def widen(box):
    slack = max(BOX_SLACK_MIN_PX, box["w"] * BOX_SLACK_RATIO)
    if box["align"] == "r":
        return box["x"] - slack, box["w"] + slack
    if box["align"] == "ctr":
        return box["x"] - slack / 2, box["w"] + slack
    if box["align"] == "just":
        return box["x"], box["w"]  # 两端对齐要贴着原宽，放宽了右边就对不齐
    return box["x"], box["w"] + slack


def paragraph_xml(box, emu, line_spacing):
    """一个块是一段；浏览器里折出来的每一行用软换行保住，换字体后行数也不变。
    空行（<br><br> 留下的）是一个没有 run 的行，只占一个换行。"""
    parts = []
    first_run = next(run for line in box["lines"] for run in line)
    last_props = run_props(first_run, emu, "a:rPr")
    for index, line in enumerate(box["lines"]):
        if index:
            props = run_props(line[0], emu, "a:rPr") if line else last_props
            parts.append(f"<a:br>{props}</a:br>")
        for run in line:
            last_props = run_props(run, emu, "a:rPr")
            parts.append(f"<a:r>{last_props}<a:t>{xml_text(run['text'])}</a:t></a:r>")
    end = last_props.replace("<a:rPr", "<a:endParaRPr", 1).replace("</a:rPr>", "</a:endParaRPr>")
    return (f'<a:p><a:pPr algn="{box["align"]}"><a:lnSpc><a:spcPts val="{line_spacing}"/></a:lnSpc>'
            f'<a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft></a:pPr>'
            f'{"".join(parts)}{end}</a:p>')


def run_props(run, emu, tag):
    attrs = [f'lang="{"zh-CN" if CJK.search(run.get("text", "")) else "en-US"}"',
             f'sz="{min(400000, max(100, pt100(run["size"], emu)))}"',
             f'b="{1 if run.get("bold") else 0}"', f'i="{1 if run.get("italic") else 0}"']
    if run.get("underline"):
        attrs.append('u="sng"')
    if run.get("strike"):
        attrs.append('strike="sngStrike"')
    if run.get("caps"):
        attrs.append(f'cap="{run["caps"]}"')
    if run.get("spacing"):
        attrs.append(f'spc="{pt100(run["spacing"], emu)}"')
    font = xml_attr(run.get("font") or "Arial")
    ea = xml_attr(run.get("ea") or run.get("font") or "Arial")
    return (f'<{tag} {" ".join(attrs)} dirty="0"><a:solidFill>{color_xml(run.get("color", "000000"), run.get("alpha", 1))}'
            f'</a:solidFill>{shadow_xml(run.get("shadow"), emu)}'
            f'<a:latin typeface="{font}"/><a:ea typeface="{ea}"/><a:cs typeface="{font}"/></{tag}>')


def pt100(px, emu):
    """CSS 像素换成 PPTX 的百分之一磅。"""
    return round(px * emu / EMU_PER_PT * 100)


def xml_text(text):
    return escape(XML_ILLEGAL.sub("", text.replace("\t", " ")))


def xml_attr(text):
    return escape(XML_ILLEGAL.sub("", text), {'"': "&quot;"})


def slide_rels(media_names, note_index=None):
    images = "".join(f'<Relationship Id="rId{index + 2}" Type="{REL_BASE}/image" Target="../media/{name}"/>'
                     for index, name in enumerate(media_names))
    notes = ""
    if note_index is not None:
        notes = (
            f'<Relationship Id="rId{len(media_names) + 2}" Type="{REL_BASE}/notesSlide" '
            f'Target="../notesSlides/notesSlide{note_index}.xml"/>'
        )
    return (f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
            f'<Relationship Id="rId1" Type="{REL_BASE}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
            f'{images}{notes}</Relationships>')


def write_notes_parts(archive, notes_by_slide):
    if not notes_by_slide:
        return
    archive.writestr("ppt/notesMasters/notesMaster1.xml", NOTES_MASTER_XML)
    archive.writestr(
        "ppt/notesMasters/_rels/notesMaster1.xml.rels",
        notes_master_rels(),
    )
    for slide_index, (note_index, text) in notes_by_slide.items():
        archive.writestr(
            f"ppt/notesSlides/notesSlide{note_index}.xml",
            notes_slide_xml(text),
        )
        archive.writestr(
            f"ppt/notesSlides/_rels/notesSlide{note_index}.xml.rels",
            notes_slide_rels(slide_index),
        )


def write_package_parts(archive, count, size, exts, title, fonts, note_count=0):
    archive.writestr(
        "[Content_Types].xml",
        content_types(count, exts, bool(fonts), note_count),
    )
    archive.writestr("_rels/.rels", (
        f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
        f'<Relationship Id="rId1" Type="{REL_BASE}/officeDocument" Target="ppt/presentation.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/'
        'metadata/core-properties" Target="docProps/core.xml"/>'
        f'<Relationship Id="rId3" Type="{REL_BASE}/extended-properties" Target="docProps/app.xml"/>'
        '</Relationships>'))
    archive.writestr("docProps/core.xml", (
        f'{XML_HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/'
        'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">'
        f'<dc:title>{xml_text(title)}</dc:title></cp:coreProperties>'))
    archive.writestr("docProps/app.xml", app_properties_xml(count, fonts))
    archive.writestr(
        "ppt/presentation.xml",
        presentation_xml(count, size, fonts, note_count > 0),
    )
    archive.writestr(
        "ppt/_rels/presentation.xml.rels",
        presentation_rels(count, fonts, note_count > 0),
    )
    archive.writestr("ppt/presProps.xml", f"{XML_HEAD}<p:presentationPr {PNS}/>")
    archive.writestr("ppt/viewProps.xml", f"{XML_HEAD}<p:viewPr {PNS}/>")
    archive.writestr("ppt/tableStyles.xml", (
        f'{XML_HEAD}<a:tblStyleLst xmlns:a="{NS_A}" def="{{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}}"/>'))
    archive.writestr("ppt/slideMasters/slideMaster1.xml", MASTER_XML)
    archive.writestr("ppt/slideMasters/_rels/slideMaster1.xml.rels", (
        f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
        f'<Relationship Id="rId1" Type="{REL_BASE}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        f'<Relationship Id="rId2" Type="{REL_BASE}/theme" Target="../theme/theme1.xml"/>'
        '</Relationships>'))
    archive.writestr("ppt/slideLayouts/slideLayout1.xml", LAYOUT_XML)
    archive.writestr("ppt/slideLayouts/_rels/slideLayout1.xml.rels", (
        f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
        f'<Relationship Id="rId1" Type="{REL_BASE}/slideMaster" Target="../slideMasters/slideMaster1.xml"/>'
        '</Relationships>'))
    archive.writestr("ppt/theme/theme1.xml", THEME_XML)
    if note_count:
        # PowerPoint 要求备注母版拥有独立主题部件；与幻灯片母版复用 theme1 会触发文件修复。
        archive.writestr("ppt/theme/theme2.xml", THEME_XML)


def content_types(count, exts, has_fonts=False, note_count=0):
    mime = {"png": "image/png", "jpg": "image/jpeg"}
    defaults = "".join(f'<Default Extension="{ext}" ContentType="{mime[ext]}"/>' for ext in sorted(exts))
    if has_fonts:
        defaults += '<Default Extension="fntdata" ContentType="application/x-fontdata"/>'
    slides = "".join(f'<Override PartName="/ppt/slides/slide{i}.xml" ContentType="{CT_BASE}.slide+xml"/>'
                     for i in range(1, count + 1))
    notes = ""
    if note_count:
        notes = (
            f'<Override PartName="/ppt/notesMasters/notesMaster1.xml" '
            f'ContentType="{CT_BASE}.notesMaster+xml"/>'
            '<Override PartName="/ppt/theme/theme2.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
            + "".join(
                f'<Override PartName="/ppt/notesSlides/notesSlide{i}.xml" '
                f'ContentType="{CT_BASE}.notesSlide+xml"/>'
                for i in range(1, note_count + 1)
            )
        )
    return (f'{XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            f'<Default Extension="xml" ContentType="application/xml"/>{defaults}'
            f'<Override PartName="/ppt/presentation.xml" ContentType="{CT_BASE}.presentation.main+xml"/>'
            f'<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="{CT_BASE}.slideMaster+xml"/>'
            f'<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="{CT_BASE}.slideLayout+xml"/>'
            f'<Override PartName="/ppt/presProps.xml" ContentType="{CT_BASE}.presProps+xml"/>'
            f'<Override PartName="/ppt/viewProps.xml" ContentType="{CT_BASE}.viewProps+xml"/>'
            f'<Override PartName="/ppt/tableStyles.xml" ContentType="{CT_BASE}.tableStyles+xml"/>'
            '<Override PartName="/ppt/theme/theme1.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
            '<Override PartName="/docProps/core.xml" '
            'ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
            '<Override PartName="/docProps/app.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
            f'{slides}{notes}</Types>')


def app_properties_xml(count, fonts):
    names = [font["family"] for font in fonts]
    used = ""
    if names:
        values = "".join(f"<vt:lpstr>{xml_text(name)}</vt:lpstr>" for name in names)
        used = (
            '<HeadingPairs><vt:vector size="2" baseType="variant">'
            '<vt:variant><vt:lpstr>Fonts Used</vt:lpstr></vt:variant>'
            f'<vt:variant><vt:i4>{len(names)}</vt:i4></vt:variant>'
            '</vt:vector></HeadingPairs>'
            f'<TitlesOfParts><vt:vector size="{len(names)}" baseType="lpstr">'
            f'{values}</vt:vector></TitlesOfParts>')
    return (f'{XML_HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/'
            'extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'
            f'<Application>capture.py</Application><Slides>{count}</Slides>{used}</Properties>')


def presentation_xml(count, size, fonts=None, has_notes=False):
    slide_rid = 6 + len(flatten_package_fonts(fonts or []))
    ids = "".join(f'<p:sldId id="{256 + i}" r:id="rId{slide_rid + i}"/>' for i in range(count))
    notes = ""
    if has_notes:
        notes_rid = slide_rid + count
        notes = f'<p:notesMasterIdLst><p:notesMasterId r:id="rId{notes_rid}"/></p:notesMasterIdLst>'
    attrs = ' embedTrueTypeFonts="1"' if fonts else ""
    return (f'{XML_HEAD}<p:presentation {PNS}{attrs}>'
            '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
            f'{notes}<p:sldIdLst>{ids}</p:sldIdLst><p:sldSz cx="{size[0]}" cy="{size[1]}"/>'
            f'<p:notesSz cx="6858000" cy="9144000"/>{embedded_fonts_xml(fonts or [])}</p:presentation>')


def embedded_fonts_xml(fonts):
    if not fonts:
        return ""
    rels = {(face["family"].lower(), face["slot"]): face["rid"]
            for face in flatten_package_fonts(fonts)}
    entries = []
    for font in fonts:
        slots = "".join(
            f'<p:{slot} r:id="rId{rels[(font["family"].lower(), slot)]}"/>'
            for slot in FONT_SLOTS if slot in font["faces"])
        entries.append(f'<p:embeddedFont><p:font typeface="{xml_attr(font["family"])}"/>'
                       f'{slots}</p:embeddedFont>')
    return f'<p:embeddedFontLst>{"".join(entries)}</p:embeddedFontLst>'


def presentation_rels(count, fonts=None, has_notes=False):
    slide_rid = 6 + len(flatten_package_fonts(fonts or []))
    slides = "".join(f'<Relationship Id="rId{slide_rid + i}" Type="{REL_BASE}/slide" '
                     f'Target="slides/slide{i + 1}.xml"/>' for i in range(count))
    notes = ""
    if has_notes:
        notes = (
            f'<Relationship Id="rId{slide_rid + count}" Type="{REL_BASE}/notesMaster" '
            'Target="notesMasters/notesMaster1.xml"/>'
        )
    font_rels = "".join(
        f'<Relationship Id="rId{face["rid"]}" Type="{REL_BASE}/font" '
        f'Target="fonts/font{face["part"]}.fntdata"/>' for face in flatten_package_fonts(fonts or []))
    return (f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
            f'<Relationship Id="rId1" Type="{REL_BASE}/slideMaster" Target="slideMasters/slideMaster1.xml"/>'
            f'<Relationship Id="rId2" Type="{REL_BASE}/theme" Target="theme/theme1.xml"/>'
            f'<Relationship Id="rId3" Type="{REL_BASE}/presProps" Target="presProps.xml"/>'
            f'<Relationship Id="rId4" Type="{REL_BASE}/viewProps" Target="viewProps.xml"/>'
            f'<Relationship Id="rId5" Type="{REL_BASE}/tableStyles" Target="tableStyles.xml"/>'
            f'{slides}{notes}{font_rels}</Relationships>')


def notes_slide_xml(text):
    paragraphs = "".join(note_paragraph_xml(line) for line in split_note_lines(text))
    return (
        f'{XML_HEAD}<p:notes {PNS}><p:cSld><p:spTree>{EMPTY_GROUP}'
        '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/>'
        '<p:cNvSpPr/><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr>'
        '<p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>'
        '<a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>'
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/>'
        '<p:cNvSpPr txBox="1"/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>'
        f'<p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>{paragraphs}</p:txBody></p:sp>'
        '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>'
    )


def split_note_lines(text):
    return XML_ILLEGAL.sub("", str(text)).replace("\r\n", "\n").replace("\r", "\n").split("\n")


def note_paragraph_xml(text):
    lang = "zh-CN" if CJK.search(text) else "en-US"
    run = ""
    if text:
        run = (
            f'<a:r><a:rPr lang="{lang}" dirty="0"/>'
            f'<a:t xml:space="preserve">{xml_text(text)}</a:t></a:r>'
        )
    return f'<a:p>{run}<a:endParaRPr lang="{lang}" dirty="0"/></a:p>'


def notes_slide_rels(slide_index):
    return (
        f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
        f'<Relationship Id="rId1" Type="{REL_BASE}/notesMaster" '
        'Target="../notesMasters/notesMaster1.xml"/>'
        f'<Relationship Id="rId2" Type="{REL_BASE}/slide" '
        f'Target="../slides/slide{slide_index}.xml"/>'
        '</Relationships>'
    )


def notes_master_rels():
    return (
        f'{XML_HEAD}<Relationships xmlns="{NS_REL}">'
        f'<Relationship Id="rId1" Type="{REL_BASE}/theme" Target="../theme/theme2.xml"/>'
        '</Relationships>'
    )


NOTES_MASTER_XML = (
    f'{XML_HEAD}<p:notesMaster {PNS}><p:cSld><p:spTree>{EMPTY_GROUP}'
    '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/>'
    '<p:cNvSpPr/><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr>'
    '<p:spPr><a:xfrm><a:off x="685800" y="685800"/>'
    '<a:ext cx="5486400" cy="3086100"/></a:xfrm></p:spPr>'
    '<p:txBody><a:bodyPr/><a:lstStyle/>'
    '<a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>'
    '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/>'
    '<p:cNvSpPr txBox="1"/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>'
    '<p:spPr><a:xfrm><a:off x="685800" y="4343400"/>'
    '<a:ext cx="5486400" cy="3600450"/></a:xfrm></p:spPr>'
    '<p:txBody><a:bodyPr/><a:lstStyle/>'
    '<a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>'
    '</p:spTree></p:cSld>'
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" '
    'accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" '
    'hlink="hlink" folHlink="folHlink"/>'
    '<p:hf hdr="0" ftr="0" dt="0" sldNum="0"/>'
    # notesMaster 只能包含 notesStyle；txStyles 属于 slideMaster，PowerPoint 会把前者判为损坏。
    '<p:notesStyle/></p:notesMaster>'
)


MASTER_XML = (
    f'{XML_HEAD}<p:sldMaster {PNS}><p:cSld>'
    '<p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>'
    f'<p:spTree>{EMPTY_GROUP}</p:spTree></p:cSld>'
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" '
    'accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'
    '<p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>')

LAYOUT_XML = (
    f'{XML_HEAD}<p:sldLayout {PNS} type="blank" preserve="1"><p:cSld name="Blank">'
    f'<p:spTree>{EMPTY_GROUP}</p:spTree></p:cSld>'
    '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>')


def _theme_xml():
    colors = {"dk1": "000000", "lt1": "FFFFFF", "dk2": "1F2937", "lt2": "F3F4F6",
              "accent1": "2563EB", "accent2": "DC2626", "accent3": "16A34A",
              "accent4": "D97706", "accent5": "7C3AED", "accent6": "0891B2",
              "hlink": "2563EB", "folHlink": "7C3AED"}
    scheme = "".join(f"<a:{k}><a:srgbClr val=\"{v}\"/></a:{k}>" for k, v in colors.items())
    font = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>'
    fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
    line = f'<a:ln w="6350">{fill}</a:ln>'
    effect = "<a:effectStyle><a:effectLst/></a:effectStyle>"
    return (f'{XML_HEAD}<a:theme xmlns:a="{NS_A}" name="Capture"><a:themeElements>'
            f'<a:clrScheme name="Capture">{scheme}</a:clrScheme>'
            f'<a:fontScheme name="Capture"><a:majorFont>{font}</a:majorFont>'
            f'<a:minorFont>{font}</a:minorFont></a:fontScheme>'
            f'<a:fmtScheme name="Capture"><a:fillStyleLst>{fill * 3}</a:fillStyleLst>'
            f'<a:lnStyleLst>{line * 3}</a:lnStyleLst><a:effectStyleLst>{effect * 3}</a:effectStyleLst>'
            f'<a:bgFillStyleLst>{fill * 3}</a:bgFillStyleLst></a:fmtScheme>'
            '</a:themeElements></a:theme>')


THEME_XML = _theme_xml()
