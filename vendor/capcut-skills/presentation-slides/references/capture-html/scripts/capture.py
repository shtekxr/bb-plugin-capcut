#!/usr/bin/env python3
"""capture.py - 通用 HTML 视图抓取器。

只观测，不判定：加载页面、驱动交互、截图、收集运行时错误与 DOM 事实，
把结果作为一份 JSON 打到 stdout。是否"合格"由调用方按自己的阈值判断。

三个抓取子命令共用同一套浏览器引擎，区别只在"谁决定截什么"：
  states (缺省)  调用方用 --states 描述交互序列，逐个状态截图
  export         页面用 window.__capcut_export__() 声明导出物，逐项驱动并裁剪
  meta           只取封面一张（导出清单首项，拿不到退回首屏），用于设计卡片

第四个子命令 warm 不截图，只把冷启动的代价提前付掉，由沙箱在启动时调用一次：
  warm           打开若干样本页填满共享 profile 的 HTTP 缓存与 V8 code cache

stdout 恒含 meta 块 { type, title, cover, coverWidth, coverHeight }，失败时也是同一形状，
只要封面的调用方判 meta.cover 是否为 null 即可，不用兼容两种 JSON。

路径一律以工作目录为基准：--entry 传完整相对路径，静态服务也从工作目录起，
产物里 ../../shared/ 这类跨目录引用因此能正常加载。

输出目录由 entry 推导，不用传：验证图落在 HTML 同级的
.capture/{states,exports,covers}/{文件名}/，加 --deliver 则脱掉 .capture/
落到 HTML 同级，作为产物的一部分交付。

退出码约定：
  0 = 抓取流程跑完了（哪怕页面报了一堆错）
  1 = 抓取无法进行（入口不存在 / 浏览器起不来 / 参数非法）
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import collections
import contextlib
import hashlib
import http.server
import itertools
import json
import math
import mimetypes
import os
import re
import shutil
import struct
import sys
import tempfile
import threading
import time
import urllib.parse
import uuid
from pathlib import Path

try:
    import fcntl
except ImportError:  # 非 POSIX 平台没有 flock，profile 一律走一次性目录
    fcntl = None

SCHEMA_VERSION = 2

# 单张截图的 CSS 像素上限。乘以 deviceScaleFactor 后仍需低于渲染器的纹理尺寸限制
# (Chromium 约 16384px)，否则截图会失败或被静默截断。
MAX_SCREENSHOT_PX = 12000
SEGMENT_SCREENS = 6

# 总览图最多 2 行 × 2 列（每张 4 格），多了就切下一张。read_file 对高度超过
# 1536 的图会等比缩小，所以单张总览高度也卡在这个上限里：用行数上限换每格分辨率，
# 而不是把二十页压进一张再被管道缩糊。
OVERVIEW_MAX_ROWS = 2
OVERVIEW_MAX_COLS = 2
OVERVIEW_MAX_PX = 1536
OVERVIEW_GAP_PX = 12
# 浅灰底：交付物大多是白底，白底白图拼在一起就分不出边界了。
OVERVIEW_BG = (200, 204, 208)
DEFAULT_ACTION_TIMEOUT_MS = 10000
# 高分辨率页面截图可能包含大图和复杂字体渲染，单独放宽截图耗时，不影响定位和交互超时。
SCREENSHOT_TIMEOUT_MS = 30000
LIST_CAP = 20
STACK_CAP = 500
HTTP_ERROR_BODY_CAP = 2048
HTTP_ERROR_BODY_TIMEOUT_S = 2
HTTP_ERROR_RESPONSE_HEADERS = {
    "content-type", "content-length", "server", "via", "proxy-status",
    "x-squid-error", "x-cache", "x-cache-hits", "cf-ray", "x-served-by",
    "x-request-id", "x-envoy-upstream-service-time", "x-tt-logid",
    "x-tt-trace-host", "x-tt-trace-id",
}

# 导出媒体控制按低配沙箱设计：浏览器解码本身也会占 CPU，2~4 核机器把预加载并发
# 控制在 4，避免几十页 PPT 同时解码大图造成争抢。等待预算是整份导出共享，而不是
# 每页各等一轮，防止 20 页在异常资源上累计出分钟级延迟。
EXPORT_MEDIA_PRELOAD_CONCURRENCY = 4
EXPORT_MEDIA_PRELOAD_TIMEOUT_MS = 8000
EXPORT_MEDIA_ENTRY_TIMEOUT_MS = 15000
EXPORT_MEDIA_TOTAL_WAIT_MS = 45000

# PreviewServer 只活在单次 capture.py 进程内。缓存本地静态资源可以让 runtime DOM 和
# print clone 复用第一次 TOS mount 读取；HTML 保持不缓存，避免运行时入口变化被遮住。
PREVIEW_RESOURCE_CACHE_MAX_BYTES = 64 * 1024 * 1024
PREVIEW_RESOURCE_CACHE_FILE_MAX_BYTES = 16 * 1024 * 1024
PREVIEW_RESOURCE_CACHE_SUFFIXES = frozenset({
    ".avif", ".bmp", ".css", ".gif", ".ico", ".jpeg", ".jpg", ".js", ".json",
    ".mjs", ".otf", ".png", ".svg", ".ttf", ".webp", ".woff", ".woff2",
})


class CaptureDeadlineExceeded(TimeoutError):
    """A browser stage exhausted the capture process' absolute time budget."""


# Chromium renderer crash events are authoritative. These text markers are only a
# fallback for the small browser-generated error document because normal artifacts
# may contain the same copy (for example the Bifrost development helper).
CHROMIUM_CRASH_PAGE_MARKERS = (
    "double click to refresh the page",
    "aw, snap",
)
CHROMIUM_CRASH_PROBE_TIMEOUT_MS = 5000
CHROMIUM_CRASH_PAGE_PROBE = """() => {
  const text = document.body ? document.body.innerText.slice(0, 4000) : '';
  const bifrost = document.querySelector('#w-bifrost-tips');
  const bifrostText = bifrost ? (bifrost.innerText || '').toLowerCase() : '';
  return {
    title: document.title || '',
    text,
    elementCount: document.getElementsByTagName('*').length,
    hasExportTarget: Boolean(document.querySelector(
      '[data-cc-ppt-export-page], [data-export-target], [data-export-fallback-target]')),
    hasBifrostMarker: bifrostText.includes('double click to refresh the page'),
  };
}"""


IPHONE_UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 "
             "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
IPAD_UA = ("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 "
           "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")

VIEWPORT_PRESETS = {
    "desktop": {"width": 1920, "height": 1080, "is_mobile": False, "has_touch": False,
                "user_agent": None},
    "laptop": {"width": 1728, "height": 972, "is_mobile": False, "has_touch": False,
               "user_agent": None},
    "pad": {"width": 820, "height": 1180, "is_mobile": True, "has_touch": True,
            "user_agent": IPAD_UA},
    "mobile": {"width": 390, "height": 844, "is_mobile": True, "has_touch": True,
               "user_agent": IPHONE_UA},
}

# 让滚动揭示类元素立即显形。必须在页面脚本执行前注入，否则 observer 已经建好了。
# 只覆盖 IntersectionObserver 这一路；靠 window.onscroll / getBoundingClientRect 的
# 写法（常见 .reveal + .active）要等 settle 里的 FORCE_SCROLL_REVEALS 再补一刀。
REVEAL_INIT_SCRIPT = """
(() => {
  const Orig = window.IntersectionObserver;
  if (!Orig) return;
  function Patched(callback, options) {
    // 只把"进入视野"转达给页面。双向写法（isIntersecting 为假时
    // classList.remove('active')）会在元素离开视野时撤掉入场状态，而截图前的
    // 滚动扫描恰好要走完整页：撤销通知一旦送达，回到顶部后首屏以下就全空了。
    const enterOnly = (entries, obs) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length) callback(visible, obs);
    };
    const io = new Orig(enterOnly, options);
    const origObserve = io.observe.bind(io);
    io.observe = (target) => {
      try {
        const rect = target.getBoundingClientRect();
        callback([{
          target, isIntersecting: true, intersectionRatio: 1,
          boundingClientRect: rect, intersectionRect: rect,
          rootBounds: null, time: performance.now(),
        }], io);
      } catch (e) { /* 劫持失败不影响原生行为 */ }
      origObserve(target);
    };
    return io;
  }
  Patched.prototype = Orig.prototype;
  window.IntersectionObserver = Patched;
})();
"""

# 滚动揭示的另一路：页面自己听 scroll，用 getBoundingClientRect 决定何时加 .active。
# IO 劫持碰不到它；截 body / 长图时又先滚回顶部，下面几屏永远进不了判定区间，
# 于是 opacity:0 的区块就原样进了封面。这里两步：先扫一遍滚动位置把自定义监听
# 触发掉并回到顶部，再给常见 class 打上终态标记收尾。
FORCE_REVEAL_CLASSES = r"""() => {
  const sel = [
    '.reveal', '.js-reveal', '.scroll-reveal', '.reveal-on-scroll',
    '[data-reveal]', '[data-sal]', '.aos-init',
    // 入场状态挂在祖先容器上的写法（.scroll-section.active .reveal），
    // 只标记 .reveal 自己不起作用。
    '.scroll-section', '[data-scroll-section]',
  ].join(',');
  // 先让页面自己的 scroll 监听跑一遍，再打终态标记：顺序反过来的话，这个
  // 事件会让双向写法按"当前不在视野"重算，刚打上的标记当场被抹掉。
  try { window.dispatchEvent(new Event('scroll')); } catch (e) {}
  document.querySelectorAll(sel).forEach((el) => {
    el.classList.add(
      'active', 'visible', 'show', 'in-view', 'is-visible',
      'revealed', 'aos-animate', 'sal-animate');
  });
}"""

FORCE_SCROLL_REVEAL = r"""async () => {
  const root = document.scrollingElement || document.documentElement;
  const height = Math.max(
    root ? root.scrollHeight : 0,
    (document.body && document.body.scrollHeight) || 0);
  const view = window.innerHeight || 1;
  const step = Math.max(64, Math.floor(view * 0.75));
  const x = window.scrollX;
  for (let y = 0; y < height; y += step) {
    window.scrollTo(x, y);
    await new Promise((r) => requestAnimationFrame(r));
  }
  window.scrollTo(x, height);
  await new Promise((r) => requestAnimationFrame(r));
  window.scrollTo(x, 0);
  await new Promise((r) => requestAnimationFrame(r));
}"""

# 生成产物里偶尔会残留开发环境 / 合规注入脚本。沙箱访问这类外链可能挂起：
# head 里的阻塞式 <script> 会把 HTML 解析器卡满整个 goto 窗口，domcontentloaded
# 永远不触发。具体拦截名单只通过 CAPCUT_CAPTURE_CONFIG_JSON 注入，避免在
# sandbox 代码里固化业务域名。
CAPTURE_CONFIG_ENV = "CAPCUT_CAPTURE_CONFIG_JSON"
DEFAULT_BLOCKED_EXTERNAL_SCRIPT_PATTERNS = ()

REJECTION_PREFIX = "[unhandledrejection] "

# 新版 Playwright 的 pageerror 已原生覆盖 Promise rejection，这段注入是给旧版本兜底的。
# 两条通道都上报时由 dedupe_rejection_console 去重，避免同一个错误被算成两个问题。
REJECTION_INIT_SCRIPT = """
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason;
  const detail = (r && (r.stack || r.message)) || String(r);
  console.error(PREFIX + detail);
});
""".replace("PREFIX", repr(REJECTION_PREFIX))

PRINT_TARGET_APPLY = """(args) => {
  const selector = args.selector;
  const target = selector ? document.querySelector(selector) : document.body;
  if (!target) return {applied: false, error: 'selector matched no element'};

  const oldRoot = document.getElementById('__capcut_print_root');
  if (oldRoot) oldRoot.remove();
  const oldStyle = document.getElementById('__capcut_print_style');
  if (oldStyle) oldStyle.remove();

  function copyCanvasPixels(source, clone) {
    const sourceCanvases = [];
    const cloneCanvases = [];
    if (source.matches && source.matches('canvas')) sourceCanvases.push(source);
    if (clone.matches && clone.matches('canvas')) cloneCanvases.push(clone);
    if (source.querySelectorAll) sourceCanvases.push(...Array.from(source.querySelectorAll('canvas')));
    if (clone.querySelectorAll) cloneCanvases.push(...Array.from(clone.querySelectorAll('canvas')));
    sourceCanvases.forEach((canvas, index) => {
      const cloned = cloneCanvases[index];
      if (!cloned) return;
      try {
        cloned.width = canvas.width;
        cloned.height = canvas.height;
        cloned.getContext('2d').drawImage(canvas, 0, 0);
      } catch (e) {
        cloned.setAttribute('data-capcut-canvas-copy-error', String((e && e.message) || e));
      }
    });
  }

  function prepareCloneImages(source, clone) {
    const sourceImages = [];
    const cloneImages = [];
    if (source.matches && source.matches('img')) sourceImages.push(source);
    if (clone.matches && clone.matches('img')) cloneImages.push(clone);
    if (source.querySelectorAll) sourceImages.push(...Array.from(source.querySelectorAll('img')));
    if (clone.querySelectorAll) cloneImages.push(...Array.from(clone.querySelectorAll('img')));
    sourceImages.forEach((image, index) => {
      const cloned = cloneImages[index];
      if (!cloned) return;
      const resolved = image.currentSrc || image.src || image.getAttribute('src') || '';
      cloned.setAttribute('loading', 'eager');
      cloned.removeAttribute('srcset');
      cloned.removeAttribute('sizes');
      if (resolved) {
        try { cloned.src = new URL(resolved, document.baseURI).href; }
        catch (e) { cloned.src = resolved; }
      }
    });
  }

  function appendClonedContent(page) {
    if (target === document.body || target === document.documentElement) {
      Array.from(document.body.childNodes).forEach((child) => {
        if (child.id === '__capcut_print_root' || child.id === '__capcut_print_style') return;
        const clone = child.cloneNode(true);
        copyCanvasPixels(child, clone);
        prepareCloneImages(child, clone);
        page.appendChild(clone);
      });
      return;
    }
    const ancestors = [];
    for (let node = target; node && node !== document.body; node = node.parentElement) {
      ancestors.unshift(node);
    }
    let parent = page;
    let clone = null;
    ancestors.forEach((node, index) => {
      const isTarget = index === ancestors.length - 1;
      const next = node.cloneNode(isTarget);
      parent.appendChild(next);
      parent = next;
      if (isTarget) clone = next;
    });
    if (!clone) {
      clone = target.cloneNode(true);
      page.appendChild(clone);
    }
    copyCanvasPixels(target, clone);
    prepareCloneImages(target, clone);
    const rect = target.getBoundingClientRect();
    clone.style.margin = '0';
    clone.style.width = `${Math.max(1, rect.width)}px`;
    clone.style.minHeight = `${Math.max(1, rect.height)}px`;
    clone.style.boxSizing = 'border-box';
    if (!clone.parentNode) page.appendChild(clone);
  }

  const fullDocument = target === document.body || target === document.documentElement;
  const rect = target === document.documentElement
    ? {width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight}
    : target === document.body
      ? {width: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth),
         height: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)}
      : target.getBoundingClientRect();
  const width = Math.max(1, Math.ceil(rect.width || document.documentElement.scrollWidth || window.innerWidth));
  const height = Math.max(1, Math.ceil(rect.height || document.documentElement.scrollHeight || window.innerHeight));
  // 长网页不能把 @page 高度直接设为 scrollHeight：CSS 的 vh 会随打印页一起放大，
  // 例如 min-height:100vh 的 hero 会吞掉整份长页。full document 保持 screen 视口
  // 高度并自然分页；PPT/元素目标仍固定为恰好一页。
  const printHeight = fullDocument ? Math.max(1, window.innerHeight) : height;
  const frameHeight = fullDocument ? 'auto' : `${height}px`;
  const frameMinHeight = fullDocument ? `${height}px` : '0';
  const frameOverflow = fullDocument ? 'visible' : 'hidden';
  const pageBreak = fullDocument ? 'auto' : 'avoid';

  const root = document.createElement('div');
  root.id = '__capcut_print_root';
  const page = document.createElement('div');
  page.className = '__capcut_print_page';
  appendClonedContent(page);
  // 页面级背景（html/body 上的 background）在打印样式里被强制透明，
  // 克隆内容不会带上它——这里把计算后的背景迁移到打印页，避免 PDF 泛白。
  const htmlStyle = window.getComputedStyle(document.documentElement);
  const bodyStyle = window.getComputedStyle(document.body);
  const pickBg = (cs) => {
    const color = cs.backgroundColor;
    const image = cs.backgroundImage;
    if (image && image !== 'none') {
      page.style.backgroundImage = image;
      page.style.backgroundSize = cs.backgroundSize;
      page.style.backgroundPosition = cs.backgroundPosition;
      page.style.backgroundRepeat = cs.backgroundRepeat;
    }
    if (color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') {
      page.style.backgroundColor = color;
    }
  };
  pickBg(bodyStyle);
  if (!page.style.backgroundColor && !page.style.backgroundImage) {
    pickBg(htmlStyle);
  }
  root.appendChild(page);

  const style = document.createElement('style');
  style.id = '__capcut_print_style';
  style.textContent = `
@media screen {
  #__capcut_print_root {
    display: block !important;
    position: fixed !important;
    left: -100000px !important;
    top: 0 !important;
    visibility: visible !important;
    pointer-events: none !important;
    content-visibility: visible !important;
  }
}
@media print {
  @page { size: ${width}px ${printHeight}px; margin: 0; }
  html, body {
    width: ${width}px !important;
    height: ${frameHeight} !important;
    min-height: ${frameMinHeight} !important;
    margin: 0 !important;
    padding: 0 !important;
    background: transparent !important;
    overflow: ${frameOverflow} !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body.__capcut_print_only > :not(#__capcut_print_root):not(#__capcut_print_style) {
    display: none !important;
  }
  #__capcut_print_root {
    display: block !important;
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: ${width}px !important;
    height: ${frameHeight} !important;
    min-height: ${frameMinHeight} !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: ${frameOverflow} !important;
    background: transparent !important;
  }
  /* Chromium 的 PDF/Skia 打印链路可能漏掉带 backdrop-filter 的整个合成层。
     只在隔离的打印克隆上降级毛玻璃，保留元素、文字和半透明背景本身。 */
  #__capcut_print_root *,
  #__capcut_print_root *::before,
  #__capcut_print_root *::after {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  #__capcut_print_root .__capcut_print_page {
    width: ${width}px !important;
    height: ${frameHeight} !important;
    min-height: ${frameMinHeight} !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: ${frameOverflow} !important;
    break-after: ${pageBreak};
    page-break-after: ${pageBreak};
  }
}`;
  document.head.appendChild(style);
  document.body.appendChild(root);
  document.body.classList.add('__capcut_print_only');
  return {applied: true, width, height: printHeight, contentHeight: height, fullDocument};
}"""

PRINT_TARGET_REMOVE = """() => {
  const root = document.getElementById('__capcut_print_root');
  const style = document.getElementById('__capcut_print_style');
  if (root) root.remove();
  if (style) style.remove();
  document.body.classList.remove('__capcut_print_only');
  return true;
}"""

FREEZE_MOTION_CSS = """
*, *::before, *::after {
  animation-delay: 0s !important;
  animation-duration: 0.001ms !important;
  animation-iteration-count: 1 !important;
  transition-delay: 0s !important;
  transition-duration: 0.001ms !important;
  scroll-behavior: auto !important;
}
"""

# CSS 覆盖管不到 WAAPI / GSAP，这里把进行中的动画强制跳到终态。
FINISH_ANIMATIONS = """() => {
  if (!document.getAnimations) return;
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
}"""

# 预加载屏常见写法：load 后再 setTimeout(几百毫秒) 才把遮罩拿掉。本地/热缓存
# 路径里 settle 往往比这个延时更早结束，封面就会截到 splash。这里把短延时的
# setTimeout 记下来，settle 末尾一次性提前执行；长延时（埋点、轮询）不碰。
TIMER_FLUSH_MAX_MS = 5000
TIMER_FLUSH_INIT_SCRIPT = """
(() => {
  const MAX_MS = __MAX__;
  const queue = [];
  const nativeSet = window.setTimeout.bind(window);
  const nativeClear = window.clearTimeout.bind(window);
  window.setTimeout = (fn, delay, ...args) => {
    delay = Number(delay) || 0;
    if (typeof fn !== 'function') return nativeSet(fn, delay, ...args);
    let entry;
    const handle = nativeSet(function () {
      const i = queue.indexOf(entry);
      if (i >= 0) queue.splice(i);
      return fn.apply(this, args);
    }, delay);
    if (delay <= MAX_MS) {
      entry = { handle, fn, args };
      queue.push(entry);
    }
    return handle;
  };
  window.clearTimeout = (handle) => {
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].handle === handle) queue.splice(i, 1);
    }
    return nativeClear(handle);
  };
  window.__capcut_flush_timers__ = () => {
    const batch = queue.splice(0);
    let n = 0;
    for (const e of batch) {
      try { nativeClear(e.handle); } catch (err) {}
      try { e.fn(...e.args); n++; } catch (err) {}
    }
    return n;
  };
})();
""".replace("__MAX__", str(TIMER_FLUSH_MAX_MS))

FLUSH_PENDING_TIMERS = """() => {
  if (typeof window.__capcut_flush_timers__ !== 'function') return 0;
  try { return window.__capcut_flush_timers__() || 0; } catch (e) { return 0; }
}"""

# 定时器冲刷之后仍挡在视口上的满屏遮罩（SDK 回写 class、不用 setTimeout 的
# splash、display 还没落到 none 的半透明层）。用 !important 压住，抗属性回写。
# 启发式收得很紧：fixed/absolute、盖住 ≥90% 视口，且 id/class 像 loader 或
# z-index 很高——避免误伤全屏 hero / 弹层内容本身。
DISMISS_VIEWPORT_OVERLAYS = r"""() => {
  const vw = window.innerWidth || 0;
  const vh = window.innerHeight || 0;
  const area = vw * vh;
  if (area <= 0) return [];
  const hintRe = /preload|loader|loading|splash|spinner|boot|init|curtain|mask|intro/i;
  const hidden = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el === document.body || el === document.documentElement) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    const r = el.getBoundingClientRect();
    const ix = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const iy = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (ix * iy < area * 0.9) continue;
    const hint = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`;
    const z = parseInt(cs.zIndex, 10);
    if (!hintRe.test(hint) && !(Number.isFinite(z) && z >= 40)) continue;
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('visibility', 'hidden', 'important');
    el.style.setProperty('opacity', '0', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
    hidden.push(el.id || el.tagName.toLowerCase());
  }
  return hidden;
}"""

# CapCut PPT 动画协议会把真实动画 class 放在 data-cc-animation-class 上，
# 运行时可能在切页后才加 class。导出前显式推进到终态，避免截到 opacity:0 的起始帧。
MATERIALIZE_CC_ANIMATIONS = """({selector}) => {
  const target = selector ? document.querySelector(selector) : document.body;
  const root = target || document.body;
  const animated = [];
  if (root.matches && root.matches('[data-cc-animation-class]')) {
    animated.push(root);
  }
  animated.push(...Array.from(root.querySelectorAll('[data-cc-animation-class]')));
  for (const el of animated) {
    const raw = (el.getAttribute('data-cc-animation-class') || '').trim();
    for (const cls of raw.split(/\\s+/)) {
      if (cls) el.classList.add(cls);
    }
    el.style.setProperty('animation', 'none', 'important');
    el.style.setProperty('transition', 'none', 'important');
    el.style.setProperty('opacity', '1', 'important');
    el.style.setProperty('transform', 'none', 'important');
  }
  // 常见网页把滚动入场元素放在 reveal/reveal-left/reveal-right 初态，并由
  // IntersectionObserver 给 section 加 active。离屏 section 会被原 observer
  // 立即重置，导出长网页时因此只剩首屏。导出模式直接物化这些明确的 reveal 类，
  // 不碰 modal/hidden 等有业务语义的隐藏元素。
  const reveals = [];
  const revealSelector = '.reveal, .reveal-left, .reveal-right, [data-reveal]';
  if (root.matches && root.matches(revealSelector)) reveals.push(root);
  reveals.push(...Array.from(root.querySelectorAll(revealSelector)));
  for (const el of reveals) {
    el.style.setProperty('opacity', '1', 'important');
    el.style.setProperty('transform', 'none', 'important');
    el.style.setProperty('animation', 'none', 'important');
    el.style.setProperty('transition', 'none', 'important');
    const section = el.closest && el.closest('section');
    if (section) section.classList.add('active');
  }
  if (document.getAnimations) {
    document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  }
  return {materialized: animated.length, revealsMaterialized: reveals.length};
}"""

# 给 runtime 在切页后补 DOM / 更新 class / decode 轻量资源留两个稳定帧。
# 这是有上界的短等待，不追求等待慢外链，只避免“刚切页立刻打印”的抢拍。
WAIT_EXPORT_TARGET_STABLE = """async ({selector, timeoutMs}) => {
  const target = selector ? document.querySelector(selector) : document.body;
  const root = target || document.body;
  const visible = (el) => {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  const snapshot = () => {
    const elements = Array.from(root.querySelectorAll('*'));
    let visibleCount = 0;
    let textLen = 0;
    let pendingImages = 0;
    for (const el of elements) {
      if (visible(el)) {
        visibleCount++;
        const text = el.innerText || el.textContent || '';
        textLen += text.trim().length;
      }
    }
    for (const img of root.querySelectorAll('img')) {
      if (!img.complete || img.naturalWidth === 0) pendingImages++;
    }
    return `${visibleCount}:${textLen}:${pendingImages}:${root.getBoundingClientRect().width}x${root.getBoundingClientRect().height}`;
  };
  const deadline = performance.now() + Math.max(0, timeoutMs || 0);
  let last = snapshot();
  let stableFrames = 0;
  while (performance.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const current = snapshot();
    if (current === last) {
      stableFrames++;
      if (stableFrames >= 2) return {status: 'stable', snapshot: current};
    } else {
      stableFrames = 0;
      last = current;
    }
  }
  return {status: 'timeout', snapshot: last};
}"""

# 浏览器原生视频控件会根据播放状态和截帧时机显示 play/pause 两种图标。导出不是录像，
# 所有静态格式统一暂停到首帧并隐藏原生 controls，避免同一页在 PNG/PDF/PPTX 中长得不同。
NORMALIZE_EXPORT_VIDEO = """({selector}) => {
  const root = (selector && document.querySelector(selector)) || document.body;
  let count = 0;
  for (const video of root.querySelectorAll('video')) {
    try {
      video.pause();
      if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = 0;
      video.controls = false;
      video.removeAttribute('controls');
      count++;
    } catch (_) {}
  }
  return count;
}"""

HIDE_EXPORT_CHROME = """({selector}) => {
  const root = (selector && document.querySelector(selector)) || document.body;
  let count = 0;
  for (const chrome of root.querySelectorAll('.chrome-ui,.top-nav-panel,[data-export-chrome]')) {
    chrome.style.setProperty('visibility', 'hidden', 'important');
    count++;
  }
  for (const button of root.querySelectorAll('button[aria-label]')) {
    if (button.closest('.chrome-ui,.top-nav-panel,[data-export-chrome]')) continue;
    const label = button.getAttribute('aria-label') || '';
    if (!/\\b(previous|next)\\s+(page|slide)\\b/i.test(label)) continue;
    button.style.setProperty('visibility', 'hidden', 'important');
    count++;
  }
  return count;
}"""

# 等到位图真的能上屏为止。`complete` 只保证字节到齐，一张 4K 大图还要解码成位图
# 才画得出来，截图恰好落在这中间就是一块空白，所以这里等的是 decode() 而不是 load。
# CSS 背景图不在 document.images 里，只能从 computed style 里把 url() 捞出来单独预热；
# 装饰性背景常挂在伪元素上，所以伪元素也要扫。
# 超时在 JS 内部用 Promise.race 兜住：懒加载的图可能永远不解码，不能让它挂死整个抓取。
WAIT_MEDIA_READY = r"""async (timeoutMs) => {
  const jobs = Array.from(document.images).map((img) => img.decode().catch(() => {}));
  const urls = new Set();
  const collect = (style) => {
    const bg = style && style.backgroundImage;
    if (!bg || bg === 'none') return;
    for (const m of bg.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
      if (m[2] && !m[2].startsWith('data:')) urls.add(m[2]);
    }
  };
  for (const el of document.querySelectorAll('*')) {
    collect(getComputedStyle(el));
    collect(getComputedStyle(el, '::before'));
    collect(getComputedStyle(el, '::after'));
  }
  for (const url of urls) {
    const probe = new Image();
    probe.src = url;
    jobs.push(probe.decode().catch(() => {}));
  }
  const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), timeoutMs));
  const status = await Promise.race([Promise.all(jobs).then(() => 'ready'), timeout]);
  return { status, images: document.images.length, backgrounds: urls.size };
}"""

# CDP 的 clip 是文档坐标，getBoundingClientRect 给的是视口坐标，差一个滚动偏移。
ELEMENT_PAGE_RECT = r"""(el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x + window.scrollX, y: r.y + window.scrollY,
           width: r.width, height: r.height };
}"""

VIEWPORT_PAGE_RECT = r"""() => ({
  x: window.scrollX, y: window.scrollY,
  width: window.innerWidth, height: window.innerHeight,
})"""

# 导出前把所有选中页的图片资源去重后并行预加载。并发由 Python 侧固定为低值，适配
# 2~4 核沙箱；这里不把预加载失败直接判死刑，最终仍以每页原始/clone 目标的严格检查为准。
PRELOAD_EXPORT_MEDIA = r"""async ({selectors, concurrency, timeoutMs}) => {
  const started = performance.now();
  const decodeWithTimeout = async (image, limitMs) => {
    if (image.complete && image.naturalWidth > 0) return true;
    const timeout = new Promise((resolve) => setTimeout(() => resolve(false), Math.max(1, limitMs)));
    const decoded = image.decode().then(() => true).catch(() => false);
    return await Promise.race([decoded, timeout]);
  };
  const resources = new Map();
  // CSS/SVG paint servers can be serialized as #id, %23id, or a same-directory
  // absolute /%23id URL. They are document references, not fetchable images.
  const isFragmentOnlyReference = (raw) => {
    const value = String(raw || '').trim();
    if (!value) return false;
    try {
      if (decodeURIComponent(value).startsWith('#')) return true;
    } catch (e) {}
    try {
      const resolved = new URL(value, document.baseURI);
      const base = new URL(document.baseURI);
      const sameDocument = resolved.origin === base.origin
        && resolved.pathname === base.pathname && resolved.search === base.search;
      if (sameDocument && resolved.hash) return true;
      const baseDir = base.pathname.slice(0, base.pathname.lastIndexOf('/') + 1);
      const decodedPath = decodeURIComponent(resolved.pathname);
      return resolved.origin === base.origin && !resolved.search && !resolved.hash
        && decodedPath.startsWith(`${baseDir}#`)
        && !decodedPath.slice(baseDir.length + 1).includes('/');
    } catch (e) {
      return false;
    }
  };
  const normalize = (raw) => {
    if (isFragmentOnlyReference(raw)) return '';
    try { return new URL(raw, document.baseURI).href; } catch (e) { return raw || ''; }
  };
  const add = (raw, img, background) => {
    const url = normalize(raw);
    if (!url) return;
    if (!resources.has(url)) resources.set(url, {url, images: [], background: false});
    const item = resources.get(url);
    if (img) item.images.push(img);
    if (background) item.background = true;
  };
  const collectBackground = (style) => {
    const value = style && style.backgroundImage;
    if (!value || value === 'none') return;
    for (const match of value.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) add(match[2], null, true);
  };
  const collectRoot = (root) => {
    if (!root) return;
    const images = [];
    if (root.matches && root.matches('img')) images.push(root);
    images.push(...Array.from(root.querySelectorAll ? root.querySelectorAll('img') : []));
    for (const img of images) add(img.currentSrc || img.src, img, false);
    const elements = [root, ...Array.from(root.querySelectorAll ? root.querySelectorAll('*') : [])];
    for (const el of elements) {
      collectBackground(getComputedStyle(el));
      collectBackground(getComputedStyle(el, '::before'));
      collectBackground(getComputedStyle(el, '::after'));
    }
  };
  for (const selector of selectors || []) {
    try { collectRoot(document.querySelector(selector)); } catch (e) {}
  }
  const items = Array.from(resources.values());
  const states = new Map(items.map((item) => [item.url, 'pending']));
  const load = async (item) => {
    if (item.images.length && item.images.every((img) => img.complete && img.naturalWidth > 0)
        && !item.background) {
      states.set(item.url, 'ready');
      return;
    }
    if (item.images.length) {
      const perImageMs = Math.max(250, Math.min(3000, Number(timeoutMs) || 3000));
      await Promise.all(item.images.map((img) => decodeWithTimeout(img, perImageMs)));
      if (item.images.every((img) => img.complete && img.naturalWidth > 0)
          && !item.background) {
        states.set(item.url, 'ready');
        return;
      }
    }
    const probe = new Image();
    probe.loading = 'eager';
    probe.src = item.url;
    await decodeWithTimeout(probe, Math.max(250, Math.min(3000, Number(timeoutMs) || 3000)));
    states.set(item.url, probe.complete && probe.naturalWidth > 0 ? 'ready' : 'broken');
  };
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      await load(item);
    }
  };
  const workerCount = Math.max(1, Math.min(Number(concurrency) || 1, items.length || 1));
  const all = Promise.all(Array.from({length: workerCount}, () => worker())).then(() => 'done');
  const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), Math.max(0, timeoutMs || 0)));
  const outcome = items.length ? await Promise.race([all, timeout]) : 'done';
  const ready = items.filter((item) => states.get(item.url) === 'ready').map((item) => item.url);
  const broken = items.filter((item) => states.get(item.url) === 'broken').map((item) => item.url);
  const pending = items.filter((item) => states.get(item.url) === 'pending').map((item) => item.url);
  const status = outcome === 'timeout' && pending.length ? 'timeout' : broken.length ? 'failed' : 'ready';
  return {status, total: items.length, ready: ready.length, broken, pending,
          concurrency: workerCount, elapsedMs: Math.round(performance.now() - started)};
}"""

# 对真正要输出的目标做最后一道严格检查。与通用 settle 不同，这里不吞 decode 失败，
# 并把 broken/pending URL 返回给 Python；原生 PDF 在 print clone 上调用，flatten_pdf 在
# locator.screenshot 前对原始目标调用。
WAIT_EXPORT_TARGET_MEDIA = r"""async ({selector, timeoutMs}) => {
  const started = performance.now();
  const decodeWithTimeout = async (image, limitMs) => {
    if (image.complete && image.naturalWidth > 0) return true;
    const timeout = new Promise((resolve) => setTimeout(() => resolve(false), Math.max(1, limitMs)));
    const decoded = image.decode().then(() => true).catch(() => false);
    return await Promise.race([decoded, timeout]);
  };
  let root = null;
  try { root = selector ? document.querySelector(selector) : document.body; } catch (e) {}
  if (!root) {
    return {status: 'failed', total: 0, ready: 0, broken: [], pending: [],
            error: 'selector matched no element', elapsedMs: Math.round(performance.now() - started)};
  }
  const resources = new Map();
  // Keep the final guard aligned with preloading: fragment-only paint servers
  // do not represent image assets and must not fail a valid export.
  const isFragmentOnlyReference = (raw) => {
    const value = String(raw || '').trim();
    if (!value) return false;
    try {
      if (decodeURIComponent(value).startsWith('#')) return true;
    } catch (e) {}
    try {
      const resolved = new URL(value, document.baseURI);
      const base = new URL(document.baseURI);
      const sameDocument = resolved.origin === base.origin
        && resolved.pathname === base.pathname && resolved.search === base.search;
      if (sameDocument && resolved.hash) return true;
      const baseDir = base.pathname.slice(0, base.pathname.lastIndexOf('/') + 1);
      const decodedPath = decodeURIComponent(resolved.pathname);
      return resolved.origin === base.origin && !resolved.search && !resolved.hash
        && decodedPath.startsWith(`${baseDir}#`)
        && !decodedPath.slice(baseDir.length + 1).includes('/');
    } catch (e) {
      return false;
    }
  };
  const normalize = (raw) => {
    if (isFragmentOnlyReference(raw)) return '';
    try { return new URL(raw, document.baseURI).href; } catch (e) { return raw || ''; }
  };
  const add = (raw, img, background) => {
    const url = normalize(raw);
    if (!url) return;
    if (!resources.has(url)) resources.set(url, {url, images: [], background: false});
    const item = resources.get(url);
    if (img) item.images.push(img);
    if (background) item.background = true;
  };
  const images = [];
  if (root.matches && root.matches('img')) images.push(root);
  images.push(...Array.from(root.querySelectorAll ? root.querySelectorAll('img') : []));
  for (const img of images) add(img.currentSrc || img.src, img, false);
  const collectBackground = (style) => {
    const value = style && style.backgroundImage;
    if (!value || value === 'none') return;
    for (const match of value.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) add(match[2], null, true);
  };
  const elements = [root, ...Array.from(root.querySelectorAll ? root.querySelectorAll('*') : [])];
  for (const el of elements) {
    collectBackground(getComputedStyle(el));
    collectBackground(getComputedStyle(el, '::before'));
    collectBackground(getComputedStyle(el, '::after'));
  }
  const items = Array.from(resources.values());
  const states = new Map(items.map((item) => [item.url, 'pending']));
  const load = async (item) => {
    if (item.images.length && item.images.every((img) => img.complete && img.naturalWidth > 0)
        && !item.background) {
      states.set(item.url, 'ready');
      return;
    }
    if (item.images.length) {
      const perImageMs = Math.max(250, Math.min(3000, Number(timeoutMs) || 3000));
      await Promise.all(item.images.map((img) => decodeWithTimeout(img, perImageMs)));
      if (item.images.every((img) => img.complete && img.naturalWidth > 0)
          && !item.background) {
        states.set(item.url, 'ready');
        return;
      }
    }
    const probe = new Image();
    probe.loading = 'eager';
    probe.src = item.url;
    const probeReady = await decodeWithTimeout(
      probe, Math.max(250, Math.min(3000, Number(timeoutMs) || 3000)));
    const instancesReady = item.images.every((img) => img.complete && img.naturalWidth > 0);
    states.set(item.url, probeReady && instancesReady ? 'ready' : 'broken');
  };
  const fastReady = items.every((item) =>
    item.images.length > 0 && item.images.every((img) => img.complete && img.naturalWidth > 0)
    && !item.background);
  const all = fastReady ? Promise.resolve('done') : Promise.all(items.map(load)).then(() => 'done');
  const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), Math.max(0, timeoutMs || 0)));
  const outcome = items.length ? await Promise.race([all, timeout]) : 'done';
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (fastReady) for (const item of items) states.set(item.url, 'ready');
  const ready = items.filter((item) => states.get(item.url) === 'ready').map((item) => item.url);
  const broken = items.filter((item) => states.get(item.url) === 'broken').map((item) => item.url);
  const pending = items.filter((item) => states.get(item.url) === 'pending').map((item) => item.url);
  const status = outcome === 'timeout' && pending.length ? 'timeout' : broken.length ? 'failed' : 'ready';
  return {status, total: items.length, ready: ready.length, broken, pending, fastPath: fastReady,
          elapsedMs: Math.round(performance.now() - started)};
}"""

INSTALL_EXPORT_MEDIA_PLACEHOLDERS = r"""async ({selector, urls}) => {
  let root = null;
  try { root = selector ? document.querySelector(selector) : document.body; } catch (e) {}
  if (!root) return {applied: false, count: 0, error: 'selector matched no element', items: []};
  if (window.__ccMediaPlaceholders) window.__ccMediaPlaceholders.restore();
  const normalize = (raw) => {
    try { return new URL(raw, document.baseURI).href; } catch (e) { return String(raw || ''); }
  };
  const wanted = new Set((urls || []).map(normalize));
  if (!wanted.size) return {applied: false, count: 0, error: 'no missing media URL', items: []};
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="#f1f3f5"/>
    <rect x="54" y="45" width="292" height="188" fill="none" stroke="#94a3b8" stroke-width="10"/>
    <circle cx="282" cy="96" r="25" fill="#94a3b8"/>
    <path d="M59 225L155 132L218 184L341 101" fill="none" stroke="#94a3b8" stroke-width="10"/>
    <text x="200" y="268" text-anchor="middle" font-family="Arial,sans-serif"
      font-size="18" fill="#64748b">IMAGE UNAVAILABLE</text>
  </svg>`;
  const placeholder = `data:image/svg+xml;base64,${btoa(svg)}`;
  const undo = [];
  const items = [];
  const rememberAttr = (el, name) => {
    const had = el.hasAttribute(name), value = el.getAttribute(name);
    undo.push(() => had ? el.setAttribute(name, value) : el.removeAttribute(name));
  };
  const rememberStyle = (el, prop) => {
    const value = el.style.getPropertyValue(prop), priority = el.style.getPropertyPriority(prop);
    undo.push(() => value ? el.style.setProperty(prop, value, priority) : el.style.removeProperty(prop));
  };
  const images = [];
  if (root.matches && root.matches('img')) images.push(root);
  images.push(...Array.from(root.querySelectorAll ? root.querySelectorAll('img') : []));
  for (const img of images) {
    const url = normalize(img.currentSrc || img.src);
    if (!wanted.has(url)) continue;
    rememberAttr(img, 'src');
    rememberAttr(img, 'srcset');
    rememberAttr(img, 'data-cc-media-placeholder-src');
    img.removeAttribute('srcset');
    img.setAttribute('data-cc-media-placeholder-src', url);
    img.src = placeholder;
    items.push({url, source: 'image', alt: img.alt || ''});
  }
  const replaceUrls = (value) => {
    const found = [];
    const replaced = String(value || '').replace(
      /url\((['"]?)([^'")]+)\1\)/g,
      (whole, _quote, raw) => {
        const url = normalize(raw);
        if (!wanted.has(url)) return whole;
        found.push(url);
        return `url("${placeholder}")`;
      });
    return {replaced, found};
  };
  const elements = [root, ...Array.from(root.querySelectorAll ? root.querySelectorAll('*') : [])];
  const pseudoRules = [];
  const pseudoMarkers = new Map();
  let sequence = 0;
  for (const el of elements) {
    const direct = replaceUrls(getComputedStyle(el).backgroundImage);
    if (direct.found.length) {
      rememberStyle(el, 'background-image');
      rememberAttr(el, 'data-cc-media-placeholder-bg');
      el.setAttribute('data-cc-media-placeholder-bg', direct.found[0]);
      el.style.setProperty('background-image', direct.replaced, 'important');
      direct.found.forEach((url) => items.push({url, source: 'background'}));
    }
    for (const pseudo of ['::before', '::after']) {
      const replaced = replaceUrls(getComputedStyle(el, pseudo).backgroundImage);
      if (!replaced.found.length) continue;
      let marker = pseudoMarkers.get(el);
      if (!marker) {
        marker = `p${++sequence}`;
        pseudoMarkers.set(el, marker);
        rememberAttr(el, 'data-cc-media-placeholder');
        el.setAttribute('data-cc-media-placeholder', marker);
      }
      pseudoRules.push(`[data-cc-media-placeholder="${marker}"]${pseudo}`
        + `{background-image:${replaced.replaced}!important}`);
      replaced.found.forEach((url) => items.push({url, source: 'background'}));
    }
  }
  let sheet = null;
  if (pseudoRules.length) {
    sheet = document.createElement('style');
    sheet.setAttribute('data-cc-media-placeholder-sheet', '');
    sheet.textContent = pseudoRules.join('\n');
    document.head.appendChild(sheet);
  }
  window.__ccMediaPlaceholders = {
    restore() {
      for (let i = undo.length - 1; i >= 0; i--) undo[i]();
      if (sheet) sheet.remove();
      window.__ccMediaPlaceholders = null;
    }
  };
  await Promise.all(images.filter((img) => img.src === placeholder).map((img) => img.decode().catch(() => {})));
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return {applied: items.length > 0, count: items.length, items};
}"""

RESTORE_EXPORT_MEDIA_PLACEHOLDERS = r"""() => {
  if (!window.__ccMediaPlaceholders) return false;
  window.__ccMediaPlaceholders.restore();
  return true;
}"""

# 上界放在页面里而不是用 asyncio 取消 evaluate：取消会在连接上留下一个未决调用。
WAIT_FONTS_READY = r"""async (timeoutMs) => {
  if (!document.fonts) return 'unsupported';
  const timeout = new Promise(resolve => setTimeout(() => resolve('timeout'), timeoutMs));
  return Promise.race([document.fonts.ready.then(() => 'ready'), timeout]);
}"""

# 脚本自己的等待耗时说明不了"为什么慢"：网络慢、脚本编译慢、渲染慢，在 gotoMs 里长得
# 一模一样。把浏览器侧的里程碑读回来才能区分。本地与外链的命中数分开报：两者的缓存
# 路径不同——外链看 CDN 和 profile，本地看预览服务发的校验值——混在一起就分不清哪层没生效。
PAGE_TIMING_PROBE = r"""() => {
  const nav = performance.getEntriesByType('navigation')[0];
  if (!nav) return null;
  const paint = performance.getEntriesByType('paint')
    .find(e => e.name === 'first-contentful-paint');
  const res = performance.getEntriesByType('resource');
  const external = res.filter(e => !e.name.startsWith(location.origin));
  const local = res.filter(e => e.name.startsWith(location.origin));
  // 复用有两种形态：完全不发请求（transferSize 为 0），和 304 revalidate（只回头部，
  // transferSize 是几百字节）。后者同样省掉了实体传输和一次解码，只看 0 会漏掉它。
  const reused = (e) => e.encodedBodySize > 0 && e.transferSize < e.encodedBodySize;
  return {
    firstContentfulPaintMs: paint ? Math.round(paint.startTime) : null,
    domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
    loadEventMs: Math.round(nav.loadEventStart),
    externalResources: external.length,
    cachedResources: external.filter(reused).length,
    localResources: local.length,
    localCachedResources: local.filter(reused).length,
  };
}"""

DOM_PROBE = r"""() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  let hit = 0, total = 0;
  for (let i = 1; i < 20; i++) {
    for (let j = 1; j < 20; j++) {
      total++;
      const el = document.elementFromPoint(vw * i / 20, vh * j / 20);
      if (el && el !== document.body && el !== document.documentElement) hit++;
    }
  }
  const sel = (el) => {
    if (el.id) return '#' + el.id;
    const cls = (typeof el.className === 'string' ? el.className : '').trim();
    const tag = el.tagName.toLowerCase();
    return cls ? tag + '.' + cls.split(/\s+/).slice(0, 2).join('.') : tag;
  };
  const OVERFLOW_MIN = 8;
  const overflowing = [];
  for (const el of Array.from(document.querySelectorAll('*'))) {
    // 文档根元素在任何可滚动页面上都"溢出"，是正常滚动而非缺陷。
    if (el === document.documentElement || el === document.body) continue;
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    if (dx <= OVERFLOW_MIN && dy <= OVERFLOW_MIN) continue;
    // 只有 hidden/clip 会把内容无声裁掉；auto/scroll 是有意的滚动容器，
    // visible 则根本没裁。三者都不算缺陷。
    const cs = getComputedStyle(el);
    const clipped = (v) => v === 'hidden' || v === 'clip';
    const badX = dx > OVERFLOW_MIN && clipped(cs.overflowX);
    const badY = dy > OVERFLOW_MIN && clipped(cs.overflowY);
    if (!badX && !badY) continue;
    // sr-only / visually-hidden 的无障碍文本是有意裁剪的，尺寸恒为 1px 级。
    if (el.clientWidth <= 2 || el.clientHeight <= 2) continue;
    overflowing.push({
      selector: sel(el),
      overflowX: badX ? dx : 0,
      overflowY: badY ? dy : 0,
    });
    if (overflowing.length >= 50) break;
  }
  return {
    title: document.title || '',
    documentHeight: document.documentElement.scrollHeight,
    documentWidth: document.documentElement.scrollWidth,
    innerTextLength: ((document.body && document.body.innerText) || '').trim().length,
    visiblePointRatio: Math.round(hit / total * 1000) / 1000,
    elementCount: document.querySelectorAll('*').length,
    brokenImages: Array.from(document.images)
      .filter((img) => img.complete && img.naturalWidth === 0)
      .slice(0, 50)
      .map((img) => ({ src: img.getAttribute('src') || '' })),
    overflowing,
  };
}"""


# 导出协议默认等待，与 system prompt 中 waitMs 的缺省值一致。
EXPORT_DEFAULT_WAIT_MS = 300
EXPORT_MAX_WAIT_MS = 5000

COMMANDS = ("states", "export", "meta", "warm")
# load 事件的等待上限。导航只等到 domcontentloaded，load 再单独等一小会儿。窗口开得小是
# 有依据的：轻页面在 domcontentloaded 后几百毫秒就触发 load，接得住；重运行时要十几秒，
# 那段时间只在跑与画面无关的脚本，等多久都是白等。等不到就带着已渲染的页面继续，图片和
# 字体在后面逐项等。
LOAD_EVENT_TIMEOUT_MS = 1500
# document.fonts.ready 本身没有上界，字体迟迟不落地时它会一直挂着。
FONTS_READY_TIMEOUT_MS = 3000

# 预热跑在沙箱的启动路径上，超时的代价是沙箱迟迟不就绪，所以预算比抓取短一个数量级：
# 少热几页只是第一次抓取慢一点，把启动拖住则是所有人都在等。
WARM_BUDGET_MS = 60000
WARM_PAGE_TIMEOUT_MS = 15000
WARM_LOAD_TIMEOUT_MS = 5000
# 预热不出图，字体只要请求发出去、响应落进缓存就算数，不必等它真的可用。
WARM_FONTS_TIMEOUT_MS = 3000
# 预热要扫整棵目录树，这些目录里不会有值得预热的页面。
WARM_SKIP_DIRS = ("node_modules", "__pycache__")

# 浏览器 profile 的存放根目录。HTTP 缓存与 V8 code cache 都挂在 profile 下，同一会话内
# 复用能省掉重复下载和重复编译；放临时目录而不是工作目录，免得混进交付产物。
PROFILE_ROOT_NAME = "capcut-capture-profiles"

# runtime.timing 的固定键集：导航失败时也要交出同一形状，调用方才不用分两种情况处理。
# 前半段是导航一次性付掉的成本，后半段按条目累加——多页导出里后者才是大头，
# 只报总耗时的话它整个是个黑箱。
TIMING_KEYS = ("browserProfile", "launchMs", "gotoMs", "loadWaitMs", "waitMediaMs",
               "fontsReadyMs", "firstContentfulPaintMs", "domContentLoadedMs",
               "loadEventMs", "externalResources", "cachedResources",
               "localResources", "localCachedResources",
               "captureItems", "captureConcurrency", "captureActionMs", "captureSettleMs",
               "captureProbeMs", "captureShotMs", "overviewMs")

IMAGE_SUFFIXES = {"png": ".png", "jpeg": ".jpg", "webp": ".webp"}

# 并行截图的标签页上限。这是内存的安全线，不是"再多就不快了"的经验值：每多一个标签页
# 就多一份完整文档，撑爆内存赔的是整次运行，而多开几个标签页最多只是白忙。
MAX_EXPORT_CONCURRENCY = 8

# 交付质量档位：只控制分辨率（像素量→速度/清晰度），不影响格式。格式与有损压缩率
# 归 --image-format / --image-quality 管。
# high=慢/大/最清晰；medium=中等（默认）；low=快/小/可接受。
QUALITY_PRESETS = {
    "high":   {"dsf": 3.0},
    "medium": {"dsf": 2.0},
    "low":    {"dsf": 1.0},
}
DEFAULT_QUALITY = "medium"

# 对齐 sandbox HTTP 传输层的 300s 上限（bytedai-go 的 defaultSandboxRequestTimeout）。
# 撞穿那层的后果是 stdout/stderr 被超时错误整个覆盖，调用方连"已经截了几张"都看不到，
# 所以脚本宁可自己先停下来，交出一份带 budgetExceeded 的完整 JSON。
BUDGET_MS = 300000

# 验证产物统一进这个隐藏目录：它们是一次性的，不该跟着产物交付给用户。
CAPTURE_DIR = ".capture"
# 目录按 类型/文件名 分层。同一目录下的兄弟变体（poster-modern / poster-ink-wash）
# 状态名相同，不按文件名隔离就会互相覆盖。
KIND_DIRS = {"states": "states", "export": "exports", "meta": "covers"}
# 交付导出（export --deliver）只留最近几份：预导出和正式导出对脚本无差别，
# 都走同一条路径；封面（covers/）不在此列，卡片历史还指着旧路径。
DELIVER_EXPORT_KEEP = 3
# versioned() 追加的内容指纹段：{stem}.{8hex}{suffix}
DELIVER_DIGEST_RE = re.compile(r"^(.+)\.([0-9a-f]{8})$")

DESIGN_META_PROBE = r"""() => ({
  designType: window.__capcut_design_type__ ?? null,
  designTitle: window.__capcut_design_title__ ?? null,
  documentTitle: document.title || '',
})"""

# 网页的封面取首屏而不是导出目标，见 cover_is_first_screen。
DESIGN_TYPE_WEBPAGE = "webpage"
# 指向整篇文档的几种写法。类型没声明时用它兜底同一个判断。不收 #root / #app 这类
# 框架挂载点：它们通常是整页，但也可能只包着一屏，误判会把该截的内容截没。
WHOLE_DOCUMENT_SELECTORS = frozenset({"body", "html", ":root"})

# 条目里的 action 是页面自己的函数，没法序列化出来，所以只把元信息读回 Python，
# 真正执行时再按下标回到浏览器里调用。
EXPORT_DESCRIPTOR = r"""() => {
  const fn = window.__capcut_export__;
  if (typeof fn === 'undefined') return { defined: false };
  if (typeof fn !== 'function') return { defined: false, type: typeof fn };
  let raw;
  try { raw = fn(); } catch (e) { return { defined: true, error: String((e && e.message) || e) }; }
  if (!Array.isArray(raw)) return { defined: true, error: 'did not return an array' };
  return { defined: true, entries: raw.map((entry, index) => ({
    index,
    label: entry && entry.label != null ? String(entry.label) : null,
    selector: entry && entry.selector != null ? String(entry.selector) : null,
    hasAction: !!(entry && typeof entry.action === 'function'),
    waitMs: entry && typeof entry.waitMs === 'number' ? entry.waitMs : null,
  })) };
}"""

# 协议要求返回的数组是静态且穷举的，所以这里重新取一次拿到的条目与首次一致。
EXPORT_RUN_ACTION = r"""async (index) => {
  try {
    const list = window.__capcut_export__();
    const entry = list[index];
    if (!entry || typeof entry.action !== 'function') {
      return {ok: false, error: 'export action is unavailable'};
    }
    const value = await entry.action();
    if (value === false) return {ok: false, error: 'action returned false'};
    return {ok: true};
  } catch (e) {
    return {ok: false, error: String((e && e.message) || e)};
  }
}"""

EXPORT_FALLBACK_SLIDE_INIT_SCRIPT = r"""
(() => {
  function installFallbackExportProtocol() {
    if (typeof window.__capcut_export__ === "function") {
      return { installed: false, reason: "native_present", readyState: document.readyState };
    }

    function uniqueElements(list) {
      const seen = new Set();
      return list.filter((el) => {
        if (!el || seen.has(el)) return false;
        seen.add(el);
        return true;
      });
    }

    function slideCandidates() {
      const selectors = [
        "cc-doc > section",
        "section.page",
        ".page[data-page]",
        ".slide[data-page]",
        ".slide",
        "section",
      ];
      const items = [];
      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach((el) => items.push(el));
      });
      return uniqueElements(items);
    }

    function isVisible(el) {
      if (!el) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function clearTarget() {
      document.querySelectorAll("[data-export-fallback-target]").forEach((el) => {
        el.removeAttribute("data-export-fallback-target");
      });
    }

    function tagPages(pages) {
      pages.forEach((page, index) => {
        page.setAttribute("data-export-fallback-index", String(index));
      });
      return pages;
    }

    function prepareDocumentCanvas(pages) {
      // SDK 未初始化时 cc-doc 仍在 DOM 中，section 没有 SDK 提供的固定画布。
      // 只补齐该协议的尺寸；普通 .slide / section 不推断比例、不改布局。
      for (const page of pages) {
        const doc = page.parentElement;
        if (!doc || doc.tagName.toLowerCase() !== 'cc-doc') continue;
        const ratio = (doc.getAttribute('data-aspect-ratio') || '16/9').trim();
        if (ratio !== '16/9' && ratio !== '4/3') continue;
        const width = 1152, height = ratio === '4/3' ? 864 : 648;
        doc.style.setProperty('display', 'block', 'important');
        for (const [prop, value] of Object.entries({
          width: `${width}px`, height: `${height}px`,
          'min-width': `${width}px`, 'max-width': `${width}px`,
          'min-height': `${height}px`, 'max-height': `${height}px`,
          'box-sizing': 'border-box', 'flex-shrink': '0',
        })) page.style.setProperty(prop, value, 'important');
      }
    }

    function pageIndexFor(pages, index) {
      const page = pages[index];
      if (!page) return index;
      const raw = page.getAttribute("data-page") || page.getAttribute("data-slide") ||
        page.getAttribute("data-index");
      if (raw == null || raw === "") return index;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : raw;
    }

    function markPage(index) {
      let pages = tagPages(slideCandidates());
      if (typeof window.setPage === "function") {
        try { window.setPage(pageIndexFor(pages, index)); } catch (e) {}
      }
      return new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            clearTarget();
            pages = tagPages(slideCandidates());
            prepareDocumentCanvas(pages);
            const visible = pages.filter(isVisible);
            const target = visible.length === 1 ? visible[0] : (pages[index] || document.body);
            target.setAttribute("data-export-fallback-target", "slide");
            resolve();
          });
        });
      });
    }

    window.__capcut_export__ = function () {
      const pages = tagPages(slideCandidates());
      prepareDocumentCanvas(pages);
      if (!pages.length) {
        return [{ label: "page", selector: "body" }];
      }
      return pages.map((_page, index) => ({
        label: "slide-" + index,
        selector: `[data-export-fallback-index="${index}"]`,
        action: () => markPage(index),
        waitMs: 400,
      }));
    };
    prepareDocumentCanvas(slideCandidates());
    window.__capcut_export_fallback__ = "slide";
    return {
      installed: true,
      reason: "native_missing",
      readyState: document.readyState,
      candidateCount: slideCandidates().length,
    };
  }

  window.__capcut_install_export_fallback_slide__ = installFallbackExportProtocol;
})();
"""

EXPORT_FALLBACK_SLIDE_INSTALL = r"""() => {
  const install = window.__capcut_install_export_fallback_slide__;
  if (typeof install !== "function") {
    return { installed: false, reason: "installer_unavailable", readyState: document.readyState };
  }
  return install();
}"""

EXPORT_TARGET_PROBE = r"""(selector) => {
  let el = null;
  try { el = document.querySelector(selector); } catch (e) { return { error: 'invalid selector' }; }
  if (!el) return { matched: false };
  const cs = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const base = {
    matched: true,
    count: document.querySelectorAll(selector).length,
    display: cs.display,
    visibility: cs.visibility,
    opacity: cs.opacity,
    backgroundColor: cs.backgroundColor,
    backgroundImage: cs.backgroundImage,
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };

  // 抗锯齿和 1px 边框会让矩形擦边，这个容差以下的接触不算数。
  const TOL = 2;
  // 两个行盒相交面积占较小那个的比例。蹭掉一角是行高的正常呼吸，压掉六分之一不是。
  const MIN_OVERLAP_RATIO = 0.15;
  const MAX_BLOCKS = 300;
  // 行盒总数的闸门：长文页面能有几千行，而这里是 O(行²)。
  const MAX_RECTS = 600;
  const MAX_REPORT = 20;

  const selOf = (node) => {
    if (node.id) return '#' + node.id;
    const cls = (typeof node.className === 'string' ? node.className : '').trim();
    const tag = node.tagName.toLowerCase();
    return cls ? tag + '.' + cls.split(/\s+/).slice(0, 2).join('.') : tag;
  };
  // 只要自己直接挂着文本节点的元素：包裹层不算，否则每段文字都会连带报出它的三层祖先。
  const hasOwnText = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3 && child.textContent.trim().length > 1) return true;
    }
    return false;
  };
  const isVisible = (node, style) => {
    if (typeof node.checkVisibility === 'function') {
      if (!node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    } else if (style.visibility === 'hidden' || style.display === 'none') {
      return false;
    }
    return parseFloat(style.opacity || '1') > 0.05;
  };
  // 元素自己那几段文字的行盒。Range 按行拆，最后一行只有多长就是多长，
  // 元素盒右下角那片空白不会跟着进来。
  const inkRects = (node) => {
    const out = [];
    for (const child of node.childNodes) {
      if (child.nodeType !== 3 || !child.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(child);
      for (const r of range.getClientRects()) {
        if (r.width > TOL && r.height > TOL) out.push(r);
      }
    }
    return out;
  };
  // 相对导出目标左上角的坐标，也就是导出图自己的坐标系。
  const boxOf = (x0, y0, x1, y1) => ({
    x: Math.round(x0 - rect.left), y: Math.round(y0 - rect.top),
    width: Math.round(x1 - x0), height: Math.round(y1 - y0),
  });

  try {
    const blocks = [];
    let rectBudget = MAX_RECTS;
    for (const node of el.querySelectorAll('*')) {
      if (blocks.length >= MAX_BLOCKS || rectBudget <= 0) break;
      if (!hasOwnText(node)) continue;
      const style = getComputedStyle(node);
      if (!isVisible(node, style)) continue;
      const lines = inkRects(node).slice(0, rectBudget);
      if (!lines.length) continue;
      rectBudget -= lines.length;
      const ink = {
        left: Math.min(...lines.map((r) => r.left)),
        right: Math.max(...lines.map((r) => r.right)),
        top: Math.min(...lines.map((r) => r.top)),
        bottom: Math.max(...lines.map((r) => r.bottom)),
      };
      blocks.push({ node, lines, ink, selector: selOf(node),
                    opacity: parseFloat(style.opacity || '1') });
    }

    const overflowsFrame = [];
    for (const b of blocks) {
      const over = {
        left: Math.round(Math.max(0, rect.left - b.ink.left)),
        right: Math.round(Math.max(0, b.ink.right - rect.right)),
        top: Math.round(Math.max(0, rect.top - b.ink.top)),
        bottom: Math.round(Math.max(0, b.ink.bottom - rect.bottom)),
      };
      if (Math.max(over.left, over.right, over.top, over.bottom) <= TOL) continue;
      // 祖先已经报过同一处溢出了，后代再报一遍只是同一个缺陷的复述。
      if (overflowsFrame.some((seen) => seen.node.contains(b.node))) continue;
      overflowsFrame.push({ node: b.node, selector: b.selector, ...over,
                            box: boxOf(b.ink.left, b.ink.top, b.ink.right, b.ink.bottom) });
      if (overflowsFrame.length >= MAX_REPORT) break;
    }

    const overlaps = [];
    scan:
    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i], b = blocks[j];
        // 嵌套的两块必然重叠，那是包含关系不是碰撞。
        if (a.node.contains(b.node) || b.node.contains(a.node)) continue;
        // 半透明的大字多半是刻意垫在底下的装饰，不是压上来的正文。
        if (a.opacity < 0.5 || b.opacity < 0.5) continue;
        // 先用两块的墨迹外框粗筛，外框都不碰的一对不必逐行比。
        if (Math.min(a.ink.right, b.ink.right) - Math.max(a.ink.left, b.ink.left) <= TOL) continue;
        if (Math.min(a.ink.bottom, b.ink.bottom) - Math.max(a.ink.top, b.ink.top) <= TOL) continue;
        let ratio = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const ra of a.lines) {
          for (const rb of b.lines) {
            const left = Math.max(ra.left, rb.left), right = Math.min(ra.right, rb.right);
            const top = Math.max(ra.top, rb.top), bottom = Math.min(ra.bottom, rb.bottom);
            if (right - left <= TOL || bottom - top <= TOL) continue;
            const smaller = Math.min(ra.width * ra.height, rb.width * rb.height);
            if (smaller < 1) continue;
            const hit = ((right - left) * (bottom - top)) / smaller;
            if (hit < MIN_OVERLAP_RATIO) continue;
            ratio = Math.max(ratio, hit);
            x0 = Math.min(x0, left); y0 = Math.min(y0, top);
            x1 = Math.max(x1, right); y1 = Math.max(y1, bottom);
          }
        }
        if (!ratio) continue;
        overlaps.push({ a: a.selector, b: b.selector,
                        ratio: Math.round(ratio * 100) / 100, box: boxOf(x0, y0, x1, y1) });
        if (overlaps.length >= MAX_REPORT) break scan;
      }
    }

    base.layout = {
      textBlocks: blocks.length,
      overflowsFrame: overflowsFrame.map(({ node, ...rest }) => rest),
      overlaps,
    };
  } catch (e) {
    base.layout = { error: String(e && e.message || e).slice(0, 200) };
  }
  return base;
}"""

CAPTURE_TARGET_DIAGNOSTIC = r"""(selector) => {
  let all;
  try { all = Array.from(document.querySelectorAll(selector)); }
  catch (e) { return { error: 'invalid selector', message: String((e && e.message) || e) }; }
  const el = all[0];
  const viewport = {
    width: window.innerWidth,
    height: window.innerHeight,
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    devicePixelRatio: window.devicePixelRatio,
  };
  const documentSize = {
    width: Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0),
    height: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0),
  };
  if (!el) return { matched: false, count: 0, viewport, documentSize };
  const cs = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  return {
    matched: true,
    count: all.length,
    tag: el.tagName,
    id: el.id || '',
    className: typeof el.className === 'string' ? el.className.slice(0, 160) : '',
    rect: {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      top: Math.round(rect.top),
      left: Math.round(rect.left),
      bottom: Math.round(rect.bottom),
      right: Math.round(rect.right),
    },
    style: {
      display: cs.display,
      visibility: cs.visibility,
      opacity: cs.opacity,
      position: cs.position,
      zIndex: cs.zIndex,
      overflow: cs.overflow,
      transform: cs.transform === 'none' ? 'none' : cs.transform.slice(0, 160),
      pointerEvents: cs.pointerEvents,
    },
    visible: !!(rect.width > 0 && rect.height > 0 &&
      cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity || 1) > 0),
    viewport,
    documentSize,
  };
}"""

SPEAK_NOTE_PROBE = r"""(selector) => {
  function clean(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }
  let target = null;
  try { target = document.querySelector(selector); }
  catch (e) { return { error: 'invalid selector', message: String((e && e.message) || e) }; }
  if (!target) return { present: false, count: 0, items: [] };
  const nodes = [];
  if (target.hasAttribute && target.hasAttribute('data-speak-note')) {
    nodes.push(target);
  }
  target.querySelectorAll('[data-speak-note]').forEach((node) => nodes.push(node));
  const items = nodes.map((node, index) => {
    const attr = clean(node.getAttribute('data-speak-note'));
    const bodyText = clean(node.textContent);
    const text = attr || bodyText;
    return {
      index,
      tag: node.tagName,
      attribute: attr,
      text,
      source: attr ? 'data-speak-note' : 'textContent',
    };
  }).filter((item) => item.text);
  return {
    present: items.length > 0,
    count: items.length,
    text: items.map((item) => item.text).join('\n'),
    items,
  };
}"""

SPEAK_NOTE_PANEL_APPLY = r"""({ selector, text }) => {
  const id = "__capcut_capture_speak_note_panel__";
  document.getElementById(id)?.remove();
  const target = document.querySelector(selector);
  if (!target || !text) return { applied: false };

  const panel = document.createElement("section");
  panel.id = id;
  panel.setAttribute("data-capture-speak-note-panel", "true");
  panel.textContent = text;
  panel.style.cssText = [
    "box-sizing:border-box",
    "width:100%",
    "margin-top:20px",
    "padding:20px 24px",
    "background:#ffffff",
    "color:#111827",
    "border:1px solid rgba(17,24,39,0.16)",
    "border-radius:8px",
    "font:400 24px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
    "letter-spacing:0",
    "white-space:pre-wrap",
    "overflow-wrap:anywhere",
    "text-align:left",
    "box-shadow:none",
  ].join(";");

  target.appendChild(panel);
  return { applied: true, id, length: text.length };
}"""

SPEAK_NOTE_PANEL_REMOVE = r"""() => {
  const el = document.getElementById("__capcut_capture_speak_note_panel__");
  if (!el) return false;
  el.remove();
  return true;
}"""

def log(message: str) -> None:
    """进度日志走 stderr，保证 stdout 始终是可解析的纯 JSON。"""
    print(f"[capture] {message}", file=sys.stderr, flush=True)


def log_json(message: str, payload) -> None:
    log(f"{message} {json.dumps(payload, ensure_ascii=False, separators=(',', ':'))}")


def rounded_box(box):
    if not box:
        return None
    return {key: round(float(box[key]), 2) for key in ("x", "y", "width", "height")
            if key in box}


def cap_list(items, limit=LIST_CAP):
    """截断长列表，返回 (保留部分, 被省略数量)。"""
    if len(items) <= limit:
        return items, 0
    return items[:limit], len(items) - limit


def redact_diagnostic_text(value: str) -> str:
    """脱敏网关错误页，保留可定位的拒绝原因。"""
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", value)
    text = re.sub(r"(https?://)[^\s/@:]+:[^\s/@]+@", r"\1[redacted]@", text)
    text = re.sub(
        r"(?i)\b(authorization|proxy-authorization|cookie|set-cookie)\s*[:=]\s*[^\r\n<]+",
        r"\1: [redacted]", text)
    for name in (
        "SANDBOX_EGRESS_PROXY_USER_PASSWORD", "SANDBOX_EGRESS_PROXY_USERNAME",
        "SANDBOX_EGRESS_PROXY_PASSWORD", "PROXY_USER_PASSWORD",
    ):
        secret = os.getenv(name, "")
        if secret:
            text = text.replace(secret, "[redacted]")
    return text.strip()


def strip_code_fence(text: str) -> str:
    """模型经常把 JSON 包在 ```json 围栏里，解析前先剥掉。"""
    text = text.strip()
    if not text.startswith("```"):
        return text
    lines = text.splitlines()
    if lines and lines[0].startswith("```"):
        lines = lines[1:]
    if lines and lines[-1].strip().startswith("```"):
        lines = lines[:-1]
    return "\n".join(lines).strip()


def safe_name(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip("-")
    return bounded_file_stem(cleaned or "state", fallback="state")


def to_url_path(relative: str) -> str:
    """把工作目录相对路径转成 URL 路径。

    直接把路径插进 URL 字符串，等于赌客户端会替我们转义。空格和中文确实能靠
    浏览器的规范化蒙混过去（服务端 _resolve 那边有对称的 unquote），但文件名里
    一旦出现 # 或 ?，后半段会被当成 fragment / query，请求路径被截断成 404。
    逐段编码而不是整串，因为斜杠是路径结构、不该被转义。
    """
    return "/".join(urllib.parse.quote(part) for part in relative.split("/"))


def bounded_file_stem(value, fallback="page", max_bytes=100):
    """Return a deterministic, UTF-8-safe stem that cannot exceed filesystem limits."""
    raw = str(value or "")
    stem = re.sub(r"[^0-9A-Za-z._-]+", "-", raw.strip()).strip(".-") or fallback
    encoded = stem.encode("utf-8")
    if len(encoded) <= max_bytes:
        return stem
    digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:12]
    prefix_budget = max(1, max_bytes - len(digest) - 1)
    prefix = stem.encode("utf-8")[:prefix_budget].decode("utf-8", errors="ignore").rstrip(".-")
    return f"{prefix or fallback}-{digest}"


def parse_viewport(value, fallback=None):
    """接受预设名、'1280x720' 字符串或 {width, height} 对象。"""
    if value is None:
        return fallback
    if isinstance(value, dict):
        profile = dict(fallback or VIEWPORT_PRESETS["desktop"])
        profile["width"] = int(value.get("width", profile["width"]))
        profile["height"] = int(value.get("height", profile["height"]))
        return profile
    text = str(value).strip().lower()
    if text in VIEWPORT_PRESETS:
        return dict(VIEWPORT_PRESETS[text])
    match = re.fullmatch(r"(\d+)\s*[x*]\s*(\d+)", text)
    if not match:
        raise ValueError(f"invalid viewport: {value}")
    profile = dict(VIEWPORT_PRESETS["desktop"])
    profile["width"] = int(match.group(1))
    profile["height"] = int(match.group(2))
    return profile


def parse_states(raw: str, root: Path):
    if not raw or not raw.strip():
        return [{"name": "initial"}]
    text = raw.strip()
    if text.startswith("@"):
        text = (root / text[1:]).read_text(encoding="utf-8")
    data = json.loads(strip_code_fence(text))
    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list):
        raise ValueError("states must be a JSON array")
    return normalize_state_names(data)


def parse_page_selection(raw: str):
    """Parse 1-based page selectors like '1,3,5-7' into zero-based indexes."""
    text = (raw or "").strip()
    if not text:
        return None
    selected = []
    seen = set()
    for token in text.split(","):
        token = token.strip()
        if not token:
            continue
        if "-" in token:
            start_text, end_text = [part.strip() for part in token.split("-", 1)]
            if not start_text or not end_text:
                raise ValueError(f"invalid pages range: {token}")
            start, end = int(start_text), int(end_text)
            if start <= 0 or end <= 0 or start > end:
                raise ValueError(f"invalid pages range: {token}")
            values = range(start, end + 1)
        else:
            page = int(token)
            if page <= 0:
                raise ValueError(f"invalid page number: {token}")
            values = [page]
        for page in values:
            index = page - 1
            if index not in seen:
                seen.add(index)
                selected.append(index)
    if not selected:
        raise ValueError("pages must contain at least one page number")
    return selected


def normalize_state_names(states):
    seen = {}
    for index, state in enumerate(states):
        if not isinstance(state, dict):
            raise ValueError(f"states[{index}] must be an object")
        name = safe_name(str(state.get("name") or f"state-{index}"))
        if name in seen:
            seen[name] += 1
            name = bounded_file_stem(f"{name}-{seen[name]}", fallback="state")
        else:
            seen[name] = 0
        state["name"] = name
    return states


def normalize_export_labels(entries):
    """label 直接用作文件名，重名会互相覆盖，这里按落盘后的名字去重。"""
    seen = {}
    for index, entry in enumerate(entries):
        label = safe_name(str(entry.get("label") or f"export-{index + 1}"))
        if label in seen:
            seen[label] += 1
            label = bounded_file_stem(f"{label}-{seen[label]}", fallback="export")
        else:
            seen[label] = 0
        entry["label"] = label
    return entries


def url_slug(url: str) -> str:
    """--url 模式没有文件名可用，用 host+path 生成隔离目录名。"""
    parsed = urllib.parse.urlsplit(url)
    path = parsed.path.strip("/")
    return safe_name(f"{parsed.netloc}-{path}" if path else parsed.netloc)


def safe_diagnostic_url(value):
    """缺图诊断保留资源位置，但移除签名、token 等查询参数。"""
    text = str(value or "")
    if text.startswith(("data:", "blob:")):
        return text.split(":", 1)[0] + ":"
    try:
        parsed = urllib.parse.urlsplit(text)
        return urllib.parse.urlunsplit(
            (parsed.scheme, parsed.netloc, parsed.path, "", ""))
    except ValueError:
        return text.split("?", 1)[0][:STACK_CAP]


def color_alpha(value):
    """getComputedStyle 统一返回 rgb()/rgba()，取不到 alpha 的按不透明处理。"""
    text = (value or "").strip().lower()
    if not text or text == "transparent":
        return 0.0
    match = re.match(r"rgba?\(([^)]+)\)", text)
    if not match:
        return 1.0
    parts = [p.strip() for p in match.group(1).replace("/", " ").split(",")]
    if len(parts) < 4:
        return 1.0
    try:
        return float(parts[3])
    except ValueError:
        return 1.0


def background_opaque(probe):
    """导出目标必须有不透明底色，否则导出图会透出背后的内容。
    背景图无从判断覆盖度，有图就当作已经铺过底。"""
    if (probe.get("backgroundImage") or "none") != "none":
        return True
    return color_alpha(probe.get("backgroundColor")) >= 1.0


def is_chromium_crash_probe(probe):
    """Classify only small browser error documents, not normal artifact copy."""
    if isinstance(probe, str):
        probe = {"title": "", "text": probe, "elementCount": 0,
                 "hasExportTarget": False, "hasBifrostMarker": False}
    probe = probe or {}
    if probe.get("hasExportTarget"):
        return False
    lowered_title = str(probe.get("title") or "").lower()
    lowered_text = str(probe.get("text") or "").lower()
    small_error_document = int(probe.get("elementCount") or 0) < 50
    title_crash = "aw, snap" in lowered_title
    text_crash = any(marker in lowered_text for marker in CHROMIUM_CRASH_PAGE_MARKERS)
    if probe.get("hasBifrostMarker") and not title_crash:
        text_crash = False
    return small_error_document and (title_crash or text_crash)


def load_capture_config():
    raw = (os.environ.get(CAPTURE_CONFIG_ENV) or "").strip()
    if not raw:
        return {"blocked_external_script_patterns": []}
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        log(f"invalid {CAPTURE_CONFIG_ENV}: {exc}; disabled external script blocking")
        return {"blocked_external_script_patterns": []}
    if not isinstance(data, dict):
        log(f"invalid {CAPTURE_CONFIG_ENV}: root must be object; disabled external script blocking")
        return {"blocked_external_script_patterns": []}
    if data.get("enabled") is False:
        return {"blocked_external_script_patterns": []}
    raw_patterns = data.get("blocked_external_script_patterns")
    if raw_patterns is None:
        raw_patterns = DEFAULT_BLOCKED_EXTERNAL_SCRIPT_PATTERNS
    patterns = []
    if isinstance(raw_patterns, list):
        for item in raw_patterns:
            if not isinstance(item, dict):
                continue
            host = str(item.get("host") or "").strip().lower()
            path_prefix = str(item.get("path_prefix") or item.get("pathPrefix") or "").strip()
            if host and path_prefix:
                patterns.append({"host": host, "path_prefix": path_prefix})
    debug = data.get("debug_export") if isinstance(data.get("debug_export"), dict) else {}
    return {
        "blocked_external_script_patterns": patterns,
        "debug_export": {
            "keep_loose_images": bool(debug.get("keep_loose_images")),
        },
    }


class StrictParser(argparse.ArgumentParser):
    """argparse 默认遇错直接 exit(2) 且什么都不往 stdout 打，会破坏
    "stdout 恒为同一形状"的约定。这里改成抛错，统一走 fail()。"""

    def error(self, message):
        raise ValueError(command_hint(message))


def command_hint(message):
    """子命令必须放在最前面，误写成 `--entry x meta` 时给出可操作的提示。"""
    for name in COMMANDS:
        if name in message.split():
            return f"{message} — put the command first: capture.py {name} [options]"
    return message


def split_command(argv):
    """子命令是唯一的位置参数，先摘掉再交给 argparse。

    argparse 的 subparsers 配 parents 会让子解析器的缺省值覆盖主解析器已解析的值，
    `capture.py --entry x export` 这种写法会把 entry 冲掉，所以这里手工摘。"""
    argv = list(argv)
    if not argv or argv[0].startswith("-"):
        return "states", argv
    command = argv.pop(0)
    if command not in COMMANDS:
        raise ValueError(f"unknown command '{command}', expected one of {', '.join(COMMANDS)}")
    return command, argv


def parse_args(argv=None):
    command, rest = split_command(sys.argv[1:] if argv is None else argv)
    parser = StrictParser(
        description="Capture HTML views and runtime diagnostics.",
        epilog=f"commands: {', '.join(COMMANDS)} (default: states)")
    parser.add_argument("--entry", default="index.html")
    parser.add_argument("--url", default="")
    parser.add_argument("--states", default="")
    parser.add_argument("--viewport", default="")
    parser.add_argument("--deviceScaleFactor", dest="device_scale_factor", default="")
    parser.add_argument("--quality", dest="quality",
                        choices=["high", "medium", "low"], default=DEFAULT_QUALITY,
                        help="deliver resolution tier: high=3x, medium=2x, low=1x")
    parser.add_argument("--motion", choices=["freeze", "preserve"], default="freeze")
    parser.add_argument("--reveal", choices=["force", "natural"], default="force")
    parser.add_argument("--scroll-reveal", dest="scroll_reveal", choices=["on", "off"],
                        default="on",
                        help="under --reveal force, scroll the page once to fire scroll-driven "
                             "reveals and pin .reveal-style classes to their end state")
    parser.add_argument("--boot-chrome", dest="boot_chrome", choices=["dismiss", "keep"],
                        default="dismiss",
                        help="flush short pending timers and hide loaders still covering "
                             "the viewport before each capture")
    parser.add_argument("--export-fallback", dest="export_fallback", choices=["none", "slide"],
                        default="none")
    parser.add_argument("--settle-timeout-ms", dest="settle_timeout_ms", default="8000")
    parser.add_argument("--include-speak-note", dest="include_speak_note", action="store_true",
                        help="append data-speak-note content into each export screenshot")
    parser.add_argument("--deliver", action="store_true")
    parser.add_argument("--format", dest="export_format",
                        choices=["png", "pdf", "flatten_pdf", "pptx"], default="png")
    parser.add_argument("--image-format", dest="image_format",
                        choices=["png", "jpeg", "webp"], default="png")
    parser.add_argument("--image-quality", dest="image_quality", default="90")
    parser.add_argument("--concurrency", default="auto")
    parser.add_argument("--pages", default="",
                        help="1-based export pages, e.g. 1,3,5-7")
    parser.add_argument("--budget-ms", dest="budget_ms", default="")
    parser.add_argument("--output", dest="output", default="",
                        help="absolute output root: replace the entry-derived base "
                             "directory for deliverable output (e.g. a local /tmp path "
                             "when the working directory is a slow remote mount)")
    parser.add_argument("--browser-executable", dest="browser_executable", default="")
    parser.add_argument("--fixtures", action="append", default=[],
                        help="warm: 固定样本目录（镜像内），外链集合稳定可控，是缓存真正的目标")
    parser.add_argument("--workspace", default="",
                        help="warm: 工作区目录，最近改过的页面兜住样本没覆盖到的依赖")
    parser.add_argument("--latest", default="0",
                        help="warm: 从工作区取最近改过的 N 个 html")
    parser.add_argument("--page-timeout-ms", dest="page_timeout_ms", default="",
                        help="warm: 单页预热超时")
    args = parser.parse_args(rest)
    args.command = command
    return args


def parse_concurrency(value, packaging=False):
    """auto 给每个标签页两个核；交付打包时 auto 恒为串行。

    交付路径的可靠性机制都是按单页面设计的：渲染器崩溃只在主页面上换页重放，
    任一条失败就停下、整包判负。并行省下的时间换不来这些保证，所以交付要并行
    得显式传数字。

    截图的开销压倒性地在栅格化，那是 CPU 活，所以并行的上限由核数定。但一个标签页
    不止一个线程要干活——渲染、合成、栅格各占一个——按核数一比一开标签页是超卖，谁
    都拿不满，并行省下的那点又不够付第二个标签页重新加载整页的钱。两核的沙箱上实测
    过：一比一开出来的两个标签页，快慢基本看运气，平均还略慢于串行。折半之后两核自
    然落回串行，等机器宽裕了再自己放开。取不到核数就退回串行。

    这里不收上限。要几个和最后给几个是两回事，收在 export_tab_count 里，那里才知道
    有多少条目可分，也才有地方把降档的原因说出来——被悄悄改小的参数最难查。
    """
    text = (value or "auto").strip().lower()
    if text != "auto":
        return max(1, int(text))
    if packaging:
        return 1
    available = getattr(os, "sched_getaffinity", None)
    cores = len(available(0)) if available else (os.cpu_count() or 1)
    return max(1, cores // 2)


class ExportTab:
    """并行导出时一个 worker 独占的标签页。

    自带 recorder 是必需的，不是讲究：Recorder 只有一个"当前桶"，几个页面同时往里
    写，console 和网络请求就会落到别人的条目名下。各记各的，最后各自汇总进自己那条
    结果，谁也不用知道别人存在。
    """

    def __init__(self, page, recorder):
        self.page = page
        self.recorder = recorder


class Recorder:
    """收集浏览器侧事件，按状态分桶。'__load__' 保留给首屏加载期。"""

    def __init__(self):
        self.buckets = {}
        self.current = None
        self._active_page = None
        self._page_crashed = False
        self._diagnostic_tasks = {}
        self._cdp = None
        self._cdp_errors = {}
        self.switch("__load__")

    def switch(self, name):
        self.current = self.buckets.setdefault(name, {
            "console": [],
            "pageErrors": [],
            "dialogs": [],
            "network": {"external": [], "failed": [], "httpErrors": []},
        })

    def bucket(self, name):
        return self.buckets.get(name) or {
            "console": [], "pageErrors": [], "dialogs": [],
            "network": {"external": [], "failed": [], "httpErrors": []},
        }

    def set_origin(self, origin):
        self._origin = origin

    async def attach(self, page, origin):
        self._origin = origin
        self._active_page = page
        self._page_crashed = False
        page.on("pageerror", self._on_page_error)
        page.on("console", self._on_console)
        page.on("requestfailed", self._on_request_failed)
        page.on("response", self._on_response)
        page.on("dialog", self._on_dialog)
        # Playwright emits the crashed Page as the callback argument. A replaced Page can
        # still deliver a late crash/close event; only the currently active Page may mark
        # the recorder crashed.
        page.on("crash", self._on_crash)

        # Playwright response.body() can be empty for proxy-generated subresource
        # errors even when Content-Length says a body exists. CDP retains the raw
        # network payload and is therefore the primary path for HTTP error bodies.
        try:
            self._cdp = await page.context.new_cdp_session(page)
            await self._cdp.send("Network.enable", {
                "maxTotalBufferSize": 4 * 1024 * 1024,
                "maxResourceBufferSize": 256 * 1024,
            })
            self._cdp.on("Network.responseReceived", self._on_cdp_response)
            self._cdp.on("Network.loadingFinished", self._on_cdp_finished)
            self._cdp.on("Network.loadingFailed", self._on_cdp_finished)
        except Exception:  # noqa: BLE001 - 高层 response.body() 仍可降级诊断
            self._cdp = None

    def _on_crash(self, page):
        if page is self._active_page:
            self._page_crashed = True

    def _on_page_error(self, error):
        stack = (getattr(error, "stack", "") or "")[:STACK_CAP]
        self.current["pageErrors"].append({
            "message": str(getattr(error, "message", error)),
            "stack": stack,
        })

    def _on_console(self, message):
        if message.type not in ("error", "warning"):
            return
        # 资源加载失败浏览器会同时打一条 console 和一个 response 事件，
        # 后者带结构化的 url/status/resourceType，这里丢掉重复的文本版。
        if message.text.startswith("Failed to load resource"):
            return
        location = message.location or {}
        where = location.get("url", "")
        if where and location.get("lineNumber") is not None:
            where = f"{where}:{location.get('lineNumber')}"
        self.current["console"].append({
            "type": message.type,
            "text": message.text[:STACK_CAP],
            "location": where,
        })

    def _on_request_failed(self, request):
        url = request.url
        if url.startswith(("data:", "blob:")):
            return
        self.current["network"]["failed"].append({
            "url": url,
            "reason": request.failure or "unknown",
            "resourceType": request.resource_type,
            "external": not url.startswith(self._origin),
        })

    def _on_response(self, response):
        url = response.url
        if url.startswith(("data:", "blob:")):
            return
        external = not url.startswith(self._origin)
        if external:
            self.current["network"]["external"].append({
                "url": url, "status": response.status,
                "resourceType": response.request.resource_type,
            })
        # requestfailed 只覆盖连接层失败；404/500 是"成功"的响应，只能在这里抓到。
        if response.status >= 400 and self._cdp is None:
            headers = {
                key.lower(): value
                for key, value in (getattr(response, "headers", {}) or {}).items()
                if key.lower() in HTTP_ERROR_RESPONSE_HEADERS
            }
            item = {
                "url": url, "status": response.status,
                "statusText": getattr(response, "status_text", "") or "",
                "resourceType": response.request.resource_type,
                "external": external,
                "responseHeaders": headers,
            }
            self.current["network"]["httpErrors"].append(item)
            self._schedule_diagnostic(self._enrich_http_error(response, item), item)

    def _on_cdp_response(self, params):
        response = params.get("response") or {}
        status = int(response.get("status") or 0)
        url = response.get("url") or ""
        if status < 400 or url.startswith(("data:", "blob:")):
            return
        raw_headers = response.get("headers") or {}
        headers = {
            key.lower(): str(value)
            for key, value in raw_headers.items()
            if key.lower() in HTTP_ERROR_RESPONSE_HEADERS
        }
        item = {
            "url": url,
            "status": status,
            "statusText": response.get("statusText") or "",
            "resourceType": str(params.get("type") or "other").lower(),
            "external": not url.startswith(self._origin),
            "responseHeaders": headers,
            "bodySource": "chromium-cdp",
        }
        self.current["network"]["httpErrors"].append(item)
        self._cdp_errors[params["requestId"]] = item

    def _on_cdp_finished(self, params):
        request_id = params.get("requestId")
        item = self._cdp_errors.pop(request_id, None)
        if item is not None:
            self._schedule_diagnostic(self._enrich_cdp_error(request_id, item), item)

    def _schedule_diagnostic(self, awaitable, item):
        task = asyncio.ensure_future(awaitable)
        self._diagnostic_tasks[task] = item
        task.add_done_callback(
            lambda completed: self._diagnostic_tasks.pop(completed, None))

    def _apply_error_body(self, raw, item):
        text = raw[:HTTP_ERROR_BODY_CAP * 4].decode("utf-8", errors="replace")
        text = redact_diagnostic_text(text)[:HTTP_ERROR_BODY_CAP]
        if len(raw) > len(raw[:HTTP_ERROR_BODY_CAP * 4]) or len(text) >= HTTP_ERROR_BODY_CAP:
            item["bodyTruncated"] = True
        if text:
            item["body"] = text
        else:
            item["bodyUnavailable"] = True
        lowered = text.lower()
        headers = item.get("responseHeaders") or {}
        gateway_markers = ("proxy-status", "via", "x-squid-error")
        if (any(name in headers for name in gateway_markers)
                or "proxy-flow" in lowered or "proxy error" in lowered
                or "forbidden by policy" in lowered):
            item["sourceHint"] = "proxy-or-egress-gateway"
        else:
            item["sourceHint"] = "origin-or-unknown"

    async def _enrich_http_error(self, response, item):
        """抓网关/CDN 的错误正文；限长、脱敏，不记录 Cookie 或请求头。"""
        try:
            raw = await response.body()
            item["bodySource"] = "playwright-response"
            self._apply_error_body(raw, item)
        except Exception as exc:  # noqa: BLE001 - 诊断失败不能影响截图
            item["bodyReadError"] = redact_diagnostic_text(
                str(exc).splitlines()[0])[:STACK_CAP]

    async def _enrich_cdp_error(self, request_id, item):
        try:
            payload = await self._cdp.send(
                "Network.getResponseBody", {"requestId": request_id})
            value = payload.get("body") or ""
            raw = (base64.b64decode(value) if payload.get("base64Encoded")
                   else value.encode("utf-8", errors="replace"))
            self._apply_error_body(raw, item)
        except Exception as exc:  # noqa: BLE001 - 诊断失败不能影响截图
            item["bodyUnavailable"] = True
            item["bodyReadError"] = redact_diagnostic_text(
                str(exc).splitlines()[0])[:STACK_CAP]

    async def drain_diagnostics(self):
        """在关页前等待已经发生的错误响应正文读取完成。"""
        for request_id, item in list(self._cdp_errors.items()):
            self._cdp_errors.pop(request_id, None)
            self._schedule_diagnostic(
                self._enrich_cdp_error(request_id, item), item)
        snapshot = dict(self._diagnostic_tasks)
        if not snapshot:
            return
        _, pending = await asyncio.wait(
            snapshot, timeout=HTTP_ERROR_BODY_TIMEOUT_S)
        for task in pending:
            snapshot[task]["bodyReadError"] = (
                f"response body timed out after {HTTP_ERROR_BODY_TIMEOUT_S}s")
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)

    def _on_dialog(self, dialog):
        # 不 dismiss 的话，一个 alert() 就能把无头浏览器挂死到超时。
        self.current["dialogs"].append({"type": dialog.type, "message": dialog.message})
        asyncio.ensure_future(dialog.dismiss())


# 本地预览以 US 站点 CSP 为基础，补齐 H5 所需的 ROW Base Runtime 来源；所有响应统一携带。
PREVIEW_CONTENT_SECURITY_POLICY = (
    "report-uri https://mon.capcutapi.us/monitor_browser/collect/batch/security/?bid=cc_web_compliance&ev_type=csp&p=2i8TSb8A439iuqkSjtAddv&v=3&s=866&b=custom; "
    "report-to csp-endpoint; "
    "upgrade-insecure-requests; "
    "default-src 'self' 'unsafe-inline' blob: bytedance: data: wss://*.us.capcut.com "
    "*.adtrafficquality.google *.bing.com *.bing.net *.capcutapi.us *.capcutcdn-us.com "
    "*.capcutw.us *.clarity.ms *.doubleclick.net *.facebook.com *.facebook.net *.giphy.com "
    "*.google-analytics.com *.google.com *.googleadservices.com *.googleapis.com "
    "*.googlesyndication.com *.googletagmanager.com *.googleusercontent.com *.gstatic.com "
    "*.tiktokcdn-us.com *.tiktokv.us *.tiktokw.us *.ttcdn-us.com *.us.capcut.com "
    "appleid.cdn-apple.com dreamina.capcut.com www.somehow.ai ep2.adtrafficquality.google "
    "facebook.com google.com login-row.www.capcut.com www.capcut.com www.tiktok.com *.hypiccdn.us; "
    "base-uri 'none'; "
    "connect-src 'self' blob: bytedance: data: http://localhost:* https://localhost:* "
    "wss://*.us.capcut.com *.adtrafficquality.google *.bing.com *.bing.net *.capcutapi.us "
    "*.capcutcdn-us.com *.capcutw.us *.clarity.ms *.doubleclick.net *.facebook.com "
    "*.facebook.net *.google-analytics.com *.google.com *.googleadservices.com "
    "*.googleapis.com *.googlesyndication.com *.googletagmanager.com *.googleusercontent.com "
    "*.gstatic.com *.pipopay.com *.pipopayment.com *.pipopayment.us *.run.app "
    "*.tiktokcdn-us.com *.tiktokv.us *.tiktokw.us *.twitter.com *.us.capcut.com "
    "dreamina.capcut.com www.somehow.ai login-row.www.capcut.com www.capcut.com "
    "www.tiktok.com *.pinterest.com macan-native.com us.tiktok.com *.countain.com open.tiktokapis.com; "
    "frame-ancestors 'self' bytedance: dreamina.capcut.com www.somehow.ai www.capcut.com "
    "www.pippit.ai www.capcut.net; "
    "frame-src 'self' bytedance: *.capcutw.us *.facebook.com *.google.com *.googletagmanager.com "
    "*.instagram.com *.x.com *.youtube.com h5.capcut.net capcut-yt.onelink.me dreamina.capcut.com "
    "www.somehow.ai ep2.adtrafficquality.google googleads.g.doubleclick.net "
    "media-evercloud.capcutapi.us td.doubleclick.net www.capcut.com www.tiktok.com *.pinterest.com; "
    "object-src 'none'; "
    "script-src 'report-sample' 'self' 'unsafe-inline' 'inline-speculation-rules' *.bing.com "
    "*.capcutcdn-us.com https://sf16-web-login-neutral.capcutstatic.com "
    "*.facebook.com *.facebook.net *.google-analytics.com *.google.com "
    "*.googlesyndication.com *.googletagmanager.com *.tiktokcdn-us.com appleid.cdn-apple.com "
    "ep2.adtrafficquality.google googleads.g.doubleclick.net scripts.clarity.ms www.clarity.ms "
    "www.gstatic.com *.pinimg.com *.pinterest.com macan-native.com cdn.jsdelivr.net cdnjs.cloudflare.com; "
    "worker-src 'self'"
)


class PreviewServer:
    """本地静态服务。用 http:// 而不是 file://，否则 fetch/模块加载会被同源策略挡掉。"""

    def __init__(self, root: Path):
        self.root = root.resolve()
        self._init_resource_cache()
        self.httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), self._build_handler())
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.url = f"http://127.0.0.1:{self.httpd.server_port}"

    def _init_resource_cache(self):
        # OrderedDict 做有界 LRU。锁只保护元数据，不包住 TOS 读取；不同资源可并行读，
        # 同一路径则用 Event 合并成一次读取，避免 preload/runtime/clone 同时击穿。
        self._resource_cache = collections.OrderedDict()
        self._resource_cache_bytes = 0
        self._resource_cache_lock = threading.Lock()
        self._resource_inflight = {}

    @staticmethod
    def cache_control_for(target: Path) -> str:
        if target.suffix.lower() in PREVIEW_RESOURCE_CACHE_SUFFIXES:
            return "private, max-age=3600, immutable"
        return "no-store"

    @staticmethod
    def resource_cacheable(target: Path) -> bool:
        return target.suffix.lower() in PREVIEW_RESOURCE_CACHE_SUFFIXES

    def read_resource(self, target: Path) -> bytes:
        if not self.resource_cacheable(target):
            return target.read_bytes()
        key = str(target.resolve())
        owner = False
        with self._resource_cache_lock:
            cached = self._resource_cache.pop(key, None)
            if cached is not None:
                self._resource_cache[key] = cached
                return cached
            ready = self._resource_inflight.get(key)
            if ready is None:
                ready = threading.Event()
                self._resource_inflight[key] = ready
                owner = True
        if not owner:
            # 正常读取只持续毫秒到数秒；30 秒上界防止读线程异常时把 HTTP handler 永久挂住。
            ready.wait(timeout=30)
            with self._resource_cache_lock:
                cached = self._resource_cache.pop(key, None)
                if cached is not None:
                    self._resource_cache[key] = cached
                    return cached
            return target.read_bytes()
        try:
            content = target.read_bytes()
            if len(content) <= PREVIEW_RESOURCE_CACHE_FILE_MAX_BYTES:
                with self._resource_cache_lock:
                    while (self._resource_cache and self._resource_cache_bytes + len(content)
                           > PREVIEW_RESOURCE_CACHE_MAX_BYTES):
                        _old_key, old_content = self._resource_cache.popitem(last=False)
                        self._resource_cache_bytes -= len(old_content)
                    if len(content) <= PREVIEW_RESOURCE_CACHE_MAX_BYTES:
                        self._resource_cache[key] = content
                        self._resource_cache_bytes += len(content)
            return content
        finally:
            with self._resource_cache_lock:
                self._resource_inflight.pop(key, None)
                ready.set()

    def start(self):
        self.thread.start()

    def close(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=2)

    def _build_handler(self):
        root = self.root

        class Handler(http.server.BaseHTTPRequestHandler):
            def end_headers(self):
                self.send_header("Content-Security-Policy", PREVIEW_CONTENT_SECURITY_POLICY)
                super().end_headers()

            # 一个页面动辄几十个素材，HTTP/1.0 会为每个素材新建一条 TCP 连接，并行导出时
            # 还要再乘以标签页数。响应本来就带准确的 Content-Length，升到 1.1 就能复用连接。
            protocol_version = "HTTP/1.1"
            # 复用连接的代价是线程会停在 readline 上等下一个请求，给它一个上限免得堆积。
            timeout = 10

            def do_GET(self):
                url_path = urllib.parse.unquote((self.path or "/").split("?", 1)[0])
                target = (root / url_path.lstrip("/")).resolve()
                if not is_inside(root, target):
                    self._fail(403, "path escapes the working directory")
                    return
                if not target.is_file():
                    self._fail(404, "file not found")
                    return
                try:
                    content = server.read_resource(target)
                except OSError as exc:
                    self._fail(500, f"read failed: {exc}")
                    return
                content_type, _ = mimetypes.guess_type(str(target))
                self.send_response(200)
                self.send_header("Content-Type", content_type or "application/octet-stream")
                self.send_header("Content-Length", str(len(content)))
                self.send_header("Cache-Control", server.cache_control_for(target))
                self.end_headers()
                self._write_body(content)

            def _fail(self, code, reason):
                body = reason.encode()
                self.send_response(code)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self._write_body(body)

            def _write_body(self, body):
                try:
                    self.wfile.write(body)
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    return

            def log_message(self, *args):
                return

        server = self
        return Handler


def display_path(target) -> str:
    """按工作目录的相对路径输出，与调用方的路径约定一致；目录外才退回绝对路径。"""
    try:
        return Path(target).resolve().relative_to(Path.cwd().resolve()).as_posix()
    except ValueError:
        return str(target)


def file_digest(target):
    digest = hashlib.sha1()
    with open(target, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()[:8]


def versioned(target):
    """把内容指纹写进交付产物的文件名。

    对象存储的键就是文件路径，覆盖同名文件时上游的转码缓存会继续吐旧图——设计
    改了一版重新交付，卡片上却还是旧封面。指纹让"图变了"和"路径变了"严格同步：
    内容没变时重复交付不产生新文件，内容变了则必然是一个全新的键。

    保留几份由调用方决定：export 交付走 prune_deliver_exports，cover 仍只增不删。
    """
    target = Path(target)
    renamed = target.with_name(f"{target.stem}.{file_digest(target)}{target.suffix}")
    if renamed != target:
        target.replace(renamed)
    return renamed


def logical_deliver_name(path: Path) -> str:
    """去掉 versioned() 追加的指纹段，得到同一交付物各版本的公共名。"""
    match = DELIVER_DIGEST_RE.match(path.stem)
    return match.group(1) if match else path.stem


def file_mtime(path: Path) -> float:
    try:
        return path.stat().st_mtime
    except OSError:
        return 0.0


def prune_deliver_exports(artifact, keep=DELIVER_EXPORT_KEEP):
    """交付导出只留最近 keep 份，按 mtime 裁，同指纹的重复交付不占新坑。

    打包物在 exports/ 下是 `{stem}.{digest}.zip|pdf`；单图交付在
    `exports/{stem}/` 里是 `{name}.{digest}.png`。两种都按"逻辑名 + 后缀"归族。
    """
    try:
        artifact = Path(artifact).resolve()
    except OSError:
        return
    if keep < 1 or not artifact.is_file():
        return
    name = logical_deliver_name(artifact)
    suffix = artifact.suffix.lower()
    try:
        siblings = list(artifact.parent.iterdir())
    except OSError:
        return
    family = [
        child for child in siblings
        if child.is_file()
        and child.suffix.lower() == suffix
        and logical_deliver_name(child) == name
    ]
    family.sort(key=file_mtime, reverse=True)
    for stale in family[keep:]:
        try:
            stale.unlink()
        except OSError:
            continue
        log(f"pruned old deliverable: {display_path(stale)}")


def place_deliverable(target, explicit_output):
    """落在工作区里的交付物按内容指纹命名、只留最近几份（见 versioned）。

    --output 的目录归调用方管，命名和清理都不越俎代庖。
    """
    if explicit_output:
        return target
    target = versioned(target)
    prune_deliver_exports(target)
    return target


def run_id():
    return f"{time.strftime('%Y%m%d-%H%M%S')}-{uuid.uuid4().hex[:4]}"


def discard_run_dirs(parent):
    """清掉此前各轮的验证产物。

    它们是一次性证据，留着只会让人读到过期的图。交付导出的份数上限由
    prune_deliver_exports 管，不走这里。
    """
    try:
        children = list(Path(parent).iterdir())
    except OSError:
        return
    for child in children:
        if child.is_dir():
            shutil.rmtree(child, ignore_errors=True)


def png_size(head):
    """IHDR 紧跟 8 字节签名和 8 字节块头，宽高是两个大端 uint32。"""
    if len(head) < 24 or head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    width, height = struct.unpack(">II", head[16:24])
    return width, height


def jpeg_size(head):
    """扫段找 SOFn。SOF0/1/2 等都带尺寸，DHT/DQT 这些要跳过，段长是大端 uint16。"""
    if head[:2] != b"\xff\xd8":
        return None
    pos = 2
    while pos + 9 < len(head):
        if head[pos] != 0xFF:
            pos += 1
            continue
        marker = head[pos + 1]
        # SOF0-SOF15，除去 DHT(C4)、JPG(C8)、DAC(CC) 这三个不是帧头的
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", head[pos + 5:pos + 9])
            return width, height
        if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
            pos += 2
            continue
        (length,) = struct.unpack(">H", head[pos + 2:pos + 4])
        pos += 2 + length
    return None


def webp_size(head):
    """三种子格式各有各的存法：VP8X 带画布尺寸，VP8 是有损，VP8L 是无损。"""
    if len(head) < 30 or head[:4] != b"RIFF" or head[8:12] != b"WEBP":
        return None
    chunk = head[12:16]
    if chunk == b"VP8X":
        w = int.from_bytes(head[24:27], "little") + 1
        h = int.from_bytes(head[27:30], "little") + 1
        return w, h
    if chunk == b"VP8 ":
        return (struct.unpack("<H", head[26:28])[0] & 0x3FFF,
                struct.unpack("<H", head[28:30])[0] & 0x3FFF)
    if chunk == b"VP8L":
        bits = int.from_bytes(head[21:25], "little")
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    return None


def image_size(target):
    """从文件头读像素尺寸。刻意不用 Pillow：它在这个脚本里是可选依赖，缺了只是跳过
    拼图和 PDF，而交付图的尺寸不该跟着一起变成可选。读不出来就不报尺寸，调用方按
    缺省处理。"""
    try:
        with open(target, "rb") as handle:
            # PNG 和 WebP 的尺寸就在头 30 字节里，JPEG 的 SOF 段却排在若干元数据段
            # 之后，位置不固定，所以统一多读一段。
            head = handle.read(65536)
    except OSError:
        return {}
    for reader in (png_size, jpeg_size, webp_size):
        size = reader(head)
        if size:
            return {"width": size[0], "height": size[1]}
    return {}


def shot_entry(target, **extra):
    """截图记录统一从这里出，尺寸才不会漏在某一条产出路径上。"""
    entry = {"path": display_path(target)}
    entry.update(image_size(target))
    entry.update(extra)
    return entry


def is_inside(parent: Path, target: Path) -> bool:
    try:
        Path(target).resolve().relative_to(Path(parent).resolve())
        return True
    except ValueError:
        return False


def browser_candidates(explicit: str):
    candidates = [explicit] if explicit else []
    for key in ("CHROMIUM_EXECUTABLE_PATH", "PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"):
        configured = os.getenv(key)
        if configured and Path(configured).exists():
            candidates.append(configured)
    for path in ["/usr/local/bin/chromium", "/usr/local/bin/chromium-browser"]:
        if Path(path).exists():
            candidates.append(path)
    for name in ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable"]:
        found = shutil.which(name)
        if found:
            candidates.append(found)
    for path in ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome",
                 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]:
        if Path(path).exists():
            candidates.append(path)
    candidates.append("")
    deduped = []
    for item in candidates:
        if item not in deduped:
            deduped.append(item)
    return deduped


def profile_fingerprint(executable: str) -> str:
    """profile 目录按浏览器指纹隔离。

    code cache 里带着 V8 的版本 tag，换了浏览器还复用同一个目录不会报错，只会静默失配、
    白付一次编译——这种退化最难查，不如让目录跟着二进制一起换。
    """
    parts = [executable or "playwright-default"]
    # TLS policy changes how the browser profile is launched. Reusing a profile
    # created under a different policy can retain incompatible cache state.
    parts.append("ignore-https-errors=" + os.getenv("SANDBOX_BROWSER_IGNORE_HTTPS_ERRORS", "0"))
    try:
        if executable:
            stat = Path(executable).stat()
            parts += [str(stat.st_size), str(int(stat.st_mtime))]
    except OSError:
        pass
    return hashlib.sha1("|".join(parts).encode()).hexdigest()[:12]


class BrowserProfile:
    """浏览器 user-data-dir，带独占锁。

    Chrome 用 SingletonLock 独占 user-data-dir，两个进程指向同一个目录会直接起不来。
    抢不到锁就退到一次性目录：并发时退化成没有缓存的老行为，而不是让截图失败。
    """

    def __init__(self, path: Path, handle, shared: bool, reused: bool, reason: str = ""):
        self.path = path
        self.lock_path = path.with_suffix(".lock")
        self.handle = handle
        self.shared = shared
        self.reused = reused
        # 只在退化时有值，说明为什么没能共享。
        self.reason = reason

    @property
    def label(self):
        if not self.shared:
            return "throwaway"
        return "reused" if self.reused else "fresh"

    def discard(self):
        """profile 起不来时清掉重来，否则一次损坏会让之后每次都走降级路径。"""
        if self.shared:
            shutil.rmtree(self.path, ignore_errors=True)
            self.reused = False

    def release(self):
        if self.handle is not None:
            try:
                fcntl.flock(self.handle, fcntl.LOCK_UN)
            except OSError:
                pass
            self.handle.close()
            self.handle = None
        if not self.shared:
            shutil.rmtree(self.path, ignore_errors=True)
            return
        # 目录没了说明这个 profile 从没派上用场（候选浏览器起不来，或刚被 discard），
        # 锁文件跟着一起清掉，免得试错过的每个候选都留一个空壳。
        if not self.path.is_dir():
            self.lock_path.unlink(missing_ok=True)


def profile_root() -> Path:
    """按 uid 分家。

    临时目录是全机器共用的，而这个脚本既可能以 root 跑（平台侧的封面生成），也可能
    以普通用户跑（沙箱里的命令）。先跑的那个身份会把根目录和锁文件的属主定死，后来
    的身份连锁文件都打不开，于是每次都退化成一次性 profile——缓存看着在，其实谁也
    没用上。各自一个根目录就不存在这个问题，代价只是每个身份各留一份缓存。
    """
    uid = getattr(os, "getuid", None)
    return Path(tempfile.gettempdir()) / f"{PROFILE_ROOT_NAME}{f'-{uid()}' if uid else ''}"


def acquire_profile(executable: str) -> BrowserProfile:
    root = profile_root()
    path = root / profile_fingerprint(executable)
    handle = None
    # 拿不到共享 profile 时，光报一个 throwaway 等于把原因丢了：目录不可写、锁被占、
    # 文件系统不支持 flock 是三件完全不同的事，查起来却只能从头复现。
    reason = "" if fcntl is not None else "fcntl unavailable on this platform"
    if fcntl is not None:
        try:
            root.mkdir(parents=True, exist_ok=True)
            handle = open(path.with_suffix(".lock"), "w")
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            if handle is not None:
                handle.close()
            handle = None
            reason = str(exc)
    if handle is None:
        return BrowserProfile(Path(tempfile.mkdtemp(prefix="capture-profile-")),
                              None, shared=False, reused=False, reason=reason)
    reused = path.is_dir()
    path.mkdir(parents=True, exist_ok=True)
    return BrowserProfile(path, handle, shared=True, reused=reused)


def browser_proxy_options() -> dict:
    """读取 Sandbox 出口代理，并确保本地预览服务始终直连。"""
    from egress_proxy import browser_launch_options

    return browser_launch_options()


class BrowserSession:
    """持有浏览器进程和它的 profile 目录。

    用 launch_persistent_context 而不是 launch() + new_context()：后者建的是 incognito 式
    上下文，缓存只活在内存里，进程一退就没了。持久化上下文把 HTTP 缓存和 V8 code cache
    落在 profile 目录，同一会话里的后续调用直接命中，省掉重复下载与重复编译。

    代价是一个进程只能有一个上下文，设备画像变了只能连浏览器一起重启——但 user-data-dir
    不变，缓存留在原地，重启付的是启动时间，不是缓存。
    """

    def __init__(self, playwright, explicit: str, notes: list):
        self.playwright = playwright
        self.explicit = explicit
        self.notes = notes
        from request_forwarder import RequestsRouteForwarder

        self.request_forwarder = RequestsRouteForwarder.from_env()
        self.network_options = browser_proxy_options()
        if self.request_forwarder is not None:
            self.network_options = self.request_forwarder.browser_launch_options(
                self.network_options)
        from egress_proxy import browser_network_diagnostics
        self.network_diagnostics = browser_network_diagnostics()
        if self.request_forwarder is not None:
            self.network_diagnostics["proxyTransport"] = "python_requests"
        self.executable = None
        self.profile = None
        self.context = None
        self.browser = None  # 仅降级路径用：持久化上下文没有独立的 browser 句柄
        self.launch_ms = 0
        self.profile_for = None
        # 结果是在会话关闭之后才组装的，标签得在 profile 释放前就留下来。
        self.profile_label = "none"

    async def open(self, options):
        await self.close_context()
        if self.request_forwarder is not None:
            options = {**options, "service_workers": "block"}
        started = time.monotonic()
        if self.executable is not None:
            context = await self._open(self.executable, options)
        else:
            context = await self._open_first_available(options)
        # 只记首次：重启付的是启动时间，混进来会盖掉冷启动的真实开销。
        if not self.launch_ms:
            self.launch_ms = int((time.monotonic() - started) * 1000)
        self.context = context
        return context

    async def _open_first_available(self, options):
        errors = []
        for executable in browser_candidates(self.explicit):
            try:
                context = await self._open(executable, options)
            except Exception as exc:  # noqa: BLE001 - 逐个候选兜底
                errors.append(f"{executable or 'default'}: {exc}")
                continue
            self.executable = executable
            self.notes.append(f"chromium: {executable or 'playwright default'}")
            log(f"chromium launched: {executable or 'playwright default'}")
            return context
        raise RuntimeError("chromium launch failed; tried: " + " | ".join(errors[-3:]))

    async def _open(self, executable, options):
        # 候选浏览器是逐个试的，前一个失败后不能继续用它的指纹目录——那等于把 A 的
        # code cache 喂给 B，正是指纹要防的事。
        if self.profile is not None and self.profile_for != executable:
            self.profile.release()
            self.profile = None
        if self.profile is None:
            self.profile = acquire_profile(executable)
            self.profile_for = executable
            self.profile_label = self.profile.label
            self.note_profile_fallback()
        try:
            return await self._open_persistent(executable, options)
        except Exception as exc:  # noqa: BLE001
            # 缓存是优化，不该成为失败点：持久化起不来就清掉目录、退回一次性浏览器，
            # 慢一点但一定能截到图，下一次运行又能从干净的 profile 重新开始。
            self.profile.discard()
            self.profile_label = "unusable"
            self.notes.append(f"browser profile unusable, running without cache: "
                              f"{str(exc).splitlines()[0][:120]}")
            return await self._open_ephemeral(executable, options)

    def note_profile_fallback(self):
        """候选浏览器是逐个试的，同一个原因可能被撞见好几次，只说一遍。"""
        if not self.profile.reason:
            return
        message = ("browser profile not shared, every run pays for a cold cache: "
                   f"{self.profile.reason}")
        if message not in self.notes:
            self.notes.append(message)
            log(message)

    async def _open_persistent(self, executable, options):
        from egress_proxy import browser_context_options

        kwargs = dict(options, headless=True)
        kwargs.update(browser_context_options())
        if executable:
            kwargs["executable_path"] = executable
        kwargs.update(self.network_options)
        return await self.playwright.chromium.launch_persistent_context(
            str(self.profile.path), **kwargs)

    async def _open_ephemeral(self, executable, options):
        from egress_proxy import browser_context_options

        context_options = {**options, **browser_context_options()}
        launch_kwargs = {"headless": True}
        if executable:
            launch_kwargs["executable_path"] = executable
        launch_kwargs.update(self.network_options)
        self.browser = await self.playwright.chromium.launch(**launch_kwargs)
        return await self.browser.new_context(**context_options)

    async def close_context(self):
        if self.context is not None:
            await self.context.close()
            self.context = None
        if self.browser is not None:
            await self.browser.close()
            self.browser = None

    async def close(self):
        await self.close_context()
        if self.profile is not None:
            self.profile.release()
            self.profile = None


def warm_mtime(path: Path) -> float:
    """取不到修改时间的文件排到最后，而不是让整次预热崩在一个刚被删掉的文件上。"""
    try:
        return path.stat().st_mtime
    except OSError:
        return 0.0


def iter_warm_html(root: Path):
    """隐藏目录里全是上一轮的验证产物（.capture / .export），热它们没有意义。"""
    for path in root.rglob("*.html"):
        try:
            parts = path.relative_to(root).parts
        except ValueError:
            continue
        if any(part.startswith(".") for part in parts):
            continue
        if any(part in WARM_SKIP_DIRS for part in parts):
            continue
        if path.is_file():
            yield path


class WarmPage:
    """一个待预热的页面：服务根、文件、来源。"""

    __slots__ = ("root", "path", "source")

    def __init__(self, root: Path, path: Path, source: str):
        self.root = root
        self.path = path
        self.source = source


class Warmer:
    """把第一次抓取的冷启动代价提前付掉。

    一次会话里最慢的永远是第一次抓取：chromium 要冷启动，CDN 上的 SDK、字体、图标要
    下载，V8 还要把它们编译一遍。这些成本全都落在 profile 目录里，而 profile 按浏览器
    指纹和 uid 共享——所以只要抢在真实请求之前，用同一套 profile 打开几个有代表性的
    页面，后面的抓取就直接命中缓存。

    预热不截图。要的是缓存，不是图；栅格化和编码是抓取里最贵的一段，而它们什么都留
    不下来。同理只串行跑：并行的收益全在栅格化，这里根本没有那一段。
    """

    def __init__(self, args):
        self.args = args
        self.notes = []
        self.fixtures = [item for item in (args.fixtures or []) if item.strip()]
        self.workspace = (args.workspace or "").strip()
        self.latest = max(0, int(args.latest or 0))
        self.page_timeout = int(args.page_timeout_ms or WARM_PAGE_TIMEOUT_MS)
        self.budget_ms = int(args.budget_ms) if args.budget_ms else WARM_BUDGET_MS
        self.viewport = parse_viewport(args.viewport or "laptop", VIEWPORT_PRESETS["laptop"])
        self.dsf = float(args.device_scale_factor) if args.device_scale_factor else 1.0
        self.started_at = time.monotonic()
        self.session = None
        self.entries = []
        self.external = 0
        self.cached = 0
        self.fatal = None
        # 当前页的失败请求。goto 只报导航本身成没成，服务器回 404 在它眼里同样是
        # 一次成功的导航——不盯响应状态，样本页写错路径就会一路"预热成功"下去。
        self.origin = ""
        # 按 URL 存：一个 404 的脚本会同时触发一次响应和一次请求失败，不去重就会
        # 把两个坏文件报成四个。
        self.pending = {}

    # ── 选页 ────────────────────────────────────────────────────────────────

    def collect(self):
        """先固定样本，再工作区。

        固定样本打在镜像里，外链集合稳定可控，是缓存真正的目标；工作区最近改过的几个
        页面用来兜住样本没覆盖到的依赖。顺序不能反：预算耗尽时该被丢掉的是后者。
        """
        pages = []
        for directory in self.fixtures:
            pages += self.collect_dir(Path(directory).expanduser(), "fixtures")
        if self.workspace and self.latest:
            pages += self.collect_dir(Path(self.workspace).expanduser(), "workspace")
        if not pages:
            self.notes.append("nothing to warm: no html found under --fixtures or --workspace")
        return pages

    def collect_dir(self, root: Path, source: str):
        """目录不存在不是错误：镜像还没打样本、沙箱刚起来工作区是空的，都很正常。"""
        if not root.is_dir():
            self.notes.append(f"{source} directory missing, skipped: {root}")
            return []
        found = list(iter_warm_html(root))
        if source == "workspace":
            found.sort(key=warm_mtime, reverse=True)
            found = found[:self.latest]
        else:
            found.sort(key=lambda path: path.relative_to(root).as_posix())
        if not found:
            self.notes.append(f"no html under {source} directory: {root}")
        return [WarmPage(root, path, source) for path in found]

    # ── 预算 ────────────────────────────────────────────────────────────────

    def elapsed_ms(self):
        return int((time.monotonic() - self.started_at) * 1000)

    def budget_left_ms(self):
        return max(0, self.budget_ms - self.elapsed_ms())

    def goto_timeout(self):
        return max(1000, min(self.page_timeout, self.budget_left_ms()))

    def load_timeout(self):
        return max(500, min(WARM_LOAD_TIMEOUT_MS, self.budget_left_ms()))

    # ── 执行 ────────────────────────────────────────────────────────────────

    def context_options(self):
        """画像不影响缓存，取跟验证一致的那套就行，省下的是栅格化而不是下载。"""
        return {
            "viewport": {"width": self.viewport["width"], "height": self.viewport["height"]},
            "device_scale_factor": self.dsf,
            "is_mobile": self.viewport.get("is_mobile", False),
            "has_touch": self.viewport.get("has_touch", False),
        }

    async def run(self, playwright, pages):
        self.session = BrowserSession(playwright, self.args.browser_executable, self.notes)
        try:
            context = await self.session.open(self.context_options())
            context.set_default_timeout(self.page_timeout)
            self.note_throwaway()
            page = context.pages[0] if context.pages else await context.new_page()
            # 一个 alert() 就能把无头浏览器挂到超时，预热更没有人在旁边点确定。
            page.on("dialog", lambda dialog: asyncio.ensure_future(dialog.dismiss()))
            page.on("response", self.on_response)
            page.on("requestfailed", self.on_request_failed)
            for root, group in itertools.groupby(pages, key=lambda item: item.root):
                await self.warm_group(page, root, list(group))
        finally:
            # 锁不还，接下来的抓取就只能用一次性 profile，等于白热一场。
            await self.session.close()

    def note_throwaway(self):
        """热在一次性 profile 上等于没热，这件事必须说出来，不能只体现为"后面还是慢"。"""
        if self.session.profile_label != "throwaway":
            return
        self.notes.append(
            "warming a throwaway profile: nothing here will be cached for later runs — "
            "another capture is holding the shared profile, or its root is not writable")

    async def warm_group(self, page, root: Path, group):
        """每个服务根单起一个静态服务：根收得越窄，暴露出去的目录越少。"""
        server = PreviewServer(root)
        server.start()
        self.origin = server.url
        try:
            for item in group:
                relative = item.path.relative_to(root).as_posix()
                await self.warm_page(page, f"{server.url}/{to_url_path(relative)}", item)
        finally:
            server.close()

    # ── 失败请求 ────────────────────────────────────────────────────────────

    def on_response(self, response):
        """404 不会让 goto 报错，只能自己盯状态码。3xx 是正常的重定向，不算。"""
        if response.status >= 400:
            self.record_failure(response.url, f"HTTP {response.status}")

    def on_request_failed(self, request):
        self.record_failure(request.url, request.failure or "request failed")

    def record_failure(self, url, reason):
        if url.startswith(("data:", "blob:")):
            return
        scope = "local" if self.origin and url.startswith(self.origin) else "remote"
        self.pending.setdefault(url, {"url": url, "reason": reason, "scope": scope})

    def sample_failures(self, failures, limit=3):
        parts = []
        for item in failures[:limit]:
            url = item["url"]
            if url.startswith(self.origin):
                url = url[len(self.origin):]
            parts.append(f"{url[:80]} ({item['reason']})")
        extra = len(failures) - limit
        return "; ".join(parts) + (f"; +{extra} more" if extra > 0 else "")

    def note_failures(self, entry):
        """页面自己的文件缺了是镜像的错，一定可修，所以由它判负；外链没下来可能是
        网络策略或对端抖动，只记不判——否则一次 CDN 抖动就能让入口脚本红一片。"""
        failures = list(self.pending.values())
        local = [item for item in failures if item["scope"] == "local"]
        remote = [item for item in failures if item["scope"] == "remote"]
        entry["failedLocal"] = len(local)
        entry["failedRemote"] = len(remote)
        if local:
            self.notes.append(f"{entry['path']}: {len(local)} of its own file(s) did not load, "
                              f"so this page warmed nothing — {self.sample_failures(local)}")
        if remote:
            self.notes.append(f"{entry['path']}: {len(remote)} external resource(s) did not load "
                              f"and stayed out of the cache — {self.sample_failures(remote)}")

    async def warm_page(self, page, url, item):
        from playwright.async_api import TimeoutError as NavigationTimeout

        entry = {"path": display_path(item.path), "source": item.source,
                 "status": "skipped", "ms": 0}
        self.entries.append(entry)
        if self.budget_left_ms() <= 0:
            return
        started = time.monotonic()
        self.pending = {}
        entry["status"] = "ok"
        try:
            await page.goto(url, wait_until="domcontentloaded", timeout=self.goto_timeout())
        except NavigationTimeout:
            # 超时的页面照样值得往下走：请求已经发出去了，缓存该拿的都拿到了。
            entry["status"] = "timeout"
        except Exception as exc:  # noqa: BLE001 - 一页起不来不该拖垮其余页面
            entry["status"] = "error"
            entry["detail"] = str(exc).splitlines()[0][:120]
        if entry["status"] != "error":
            await self.settle_page(page, entry)
        self.note_failures(entry)
        entry["ms"] = int((time.monotonic() - started) * 1000)
        log(f"warm {entry['status']} {entry['path']} in {entry['ms']}ms "
            f"({entry.get('failedLocal', 0)} local, {entry.get('failedRemote', 0)} remote failed)")

    async def settle_page(self, page, entry):
        """等 load 和字体，两个都可以等不到。

        预热要的是请求发出去、响应落进缓存，不是页面好看，所以超时都很短：剩下的请求
        浏览器自己会在后台收尾，缓存照样落盘。
        """
        try:
            await page.wait_for_load_state("load", timeout=self.load_timeout())
        except Exception:  # noqa: BLE001
            entry["loadPending"] = True
        try:
            await page.evaluate(WAIT_FONTS_READY, WARM_FONTS_TIMEOUT_MS)
        except Exception:  # noqa: BLE001
            pass
        await self.record_resources(page, entry)

    async def record_resources(self, page, entry):
        """外链数和其中的缓存命中数，是预热唯一能自证的产出。"""
        try:
            data = await page.evaluate(PAGE_TIMING_PROBE)
        except Exception:  # noqa: BLE001
            return
        external = (data or {}).get("externalResources") or 0
        cached = (data or {}).get("cachedResources") or 0
        entry["externalResources"] = external
        entry["cachedResources"] = cached
        self.external += external
        self.cached += cached

    # ── 结果 ────────────────────────────────────────────────────────────────

    def build_result(self):
        warmed = sum(1 for entry in self.entries if entry["status"] in ("ok", "timeout"))
        skipped = sum(1 for entry in self.entries if entry["status"] == "skipped")
        profile = self.session.profile_label if self.session else "none"
        # 样本页缺自己的文件是镜像装错了，改镜像就能修，所以它判负；工作区的页面是
        # 用户正在做的东西，半成品很正常，不该让沙箱启动跟着报错。
        broken = sum(entry.get("failedLocal", 0) for entry in self.entries
                     if entry["source"] == "fixtures")
        ok = (self.fatal is None and profile != "throwaway" and not broken
              and (not self.entries or warmed > 0))
        return {
            "schemaVersion": SCHEMA_VERSION,
            "command": "warm",
            "warm": {
                "ok": ok,
                "warmed": warmed,
                "skipped": skipped,
                "brokenFixtures": broken,
                "failedLocal": sum(e.get("failedLocal", 0) for e in self.entries),
                "failedRemote": sum(e.get("failedRemote", 0) for e in self.entries),
                "externalResources": self.external,
                "cachedResources": self.cached,
                "pages": self.entries,
            },
            "runtime": {
                "elapsedMs": self.elapsed_ms(),
                "budgetExceeded": bool(skipped),
                "browserProfile": profile,
                "launchMs": self.session.launch_ms if self.session else 0,
                "notes": self.notes,
            },
            "nextStep": (
                "Nothing to read here — this run wrote no images. The next capture in this "
                "sandbox should report runtime.timing.browserProfile=reused with "
                "cachedResources above zero; if it does not, this warm-up did not take."),
            "fatal": self.fatal,
        }


class Capturer:
    def __init__(self, args):
        self.args = args
        self.command = args.command
        self.notes = []
        # 导出引擎在截图前会禁用所有动画，export/meta 要复刻它的输出就必须一起 freeze，
        # 否则抓到的和用户下载到的不是一个东西。
        self.motion = "freeze" if self.command in ("export", "meta") else args.motion
        if args.motion != self.motion:
            self.notes.append(
                f"--motion {args.motion} ignored: {self.command} mirrors the export engine, "
                "which always freezes animations")
            log(f"warning: --motion {args.motion} ignored under {self.command}")
        self.reveal = args.reveal
        # states 只服务于验证，截出来的中间态没有交付价值，所以吞掉 --deliver。
        self.deliver = bool(args.deliver) and self.command != "states"
        if args.deliver and not self.deliver:
            self.notes.append("--deliver ignored: states output is verification-only")
            log("warning: --deliver ignored, states output is verification-only")
        # 打包只发生在交付时：验证阶段要的是散图，好一张张看。
        self.packaging = self.command == "export" and self.deliver
        self.export_format = args.export_format
        self.package = None
        if args.export_format != "png" and not self.packaging:
            self.notes.append(f"--format {args.export_format} ignored: "
                              "packaging only applies to `export --deliver`")
            log(f"warning: --format {args.export_format} ignored outside export --deliver")
            self.export_format = "png"
        # 交付按档位定倍数，缺省 medium 即 2 倍：1 倍在高分屏上发糊。代价不是零——二十页的
        # deck 在沙箱里从 41.9s 涨到 56.4s，包也从 7.9MB 涨到 27.1MB，取决于页面画什么。
        # 验证图仍是 1 倍：只用来看对不对，不必多付像素。
        self.quality = args.quality if args.quality in QUALITY_PRESETS else DEFAULT_QUALITY
        if args.device_scale_factor:
            self.dsf = float(args.device_scale_factor)
        else:
            self.dsf = QUALITY_PRESETS[self.quality]["dsf"] if self.deliver else 1.0
        # PNG 是无损压缩，放大倍数一高，编码就盖过绘制成为单张截图的主要成本。
        # 交付物的格式是产品决定，所以这里只提供选择，默认仍是 PNG。
        self.image_format = args.image_format
        if self.export_format == "pptx" and self.image_format == "webp":
            # 旧版 PowerPoint 打不开内嵌 WebP，背景图退回 PNG。
            self.notes.append("--image-format webp ignored: PPTX backgrounds are captured as png")
            self.image_format = "png"
        self.image_suffix = IMAGE_SUFFIXES[self.image_format]
        self.image_quality = max(1, min(100, int(args.image_quality or 90)))
        # PPTX 每页的分层对象，按导出条目下标存；打包时和底图配对。
        self.pptx_layers = {}
        self.pptx_workdir = None
        self.concurrency = parse_concurrency(args.concurrency, self.packaging)
        self.include_speak_note = bool(args.include_speak_note)
        self.export_pages = parse_page_selection(args.pages) if self.command == "export" else None
        self.settle_timeout = int(args.settle_timeout_ms or 8000)
        self.budget_ms = int(args.budget_ms) if args.budget_ms else BUDGET_MS
        # 没显式指定时，交付按 desktop 出图，其余按 laptop：验证图只用来看对不对，
        # 少两成像素就少两成栅格化和编码，而交付物的尺寸不该由省时间的考虑来定。
        # 落回 args 而不是另存一份，是为了让 JSON 里报出来的 preset 就是实际用的那个。
        if not args.viewport:
            args.viewport = "desktop" if self.deliver else "laptop"
        self.base_profile = parse_viewport(args.viewport, VIEWPORT_PRESETS["desktop"])
        # 静态服务根恒为工作目录：产物用 ../../shared/brand/logo.png 这类跨目录引用是
        # 常态，把服务根收窄到 HTML 所在目录只会让这些资源 403。
        self.root = Path.cwd()
        self.out_dir = None  # 依赖 entry 所在目录，resolve_target 里才能定
        self.work_dir = None  # 非 debug 打包导出的中间产物只写进进程级本地 tmp
        self.states = parse_states(args.states, self.root) if self.command == "states" else []
        self.export_result = None
        self.export_skipped = []
        self.overview = []
        self.meta = {"type": None, "title": "", "cover": None,
                     "coverWidth": 0, "coverHeight": 0, "exportCount": 0}
        self.meta_shots = []
        self.recorder = Recorder()
        self.cdp = {}
        self.tab_count = 1
        if self.command != "states" and (args.states or "").strip():
            self.notes.append(f"--states ignored in {self.command} mode")
        if self.command != "export" and (args.pages or "").strip():
            self.notes.append(f"--pages ignored in {self.command} mode")
        self.started_at = time.monotonic()
        self.deadline_at = self.started_at + self.budget_ms / 1000.0
        self.server = None
        self.base_url = ""
        self.origin = ""
        self.context = None
        self.page = None
        self.session = None
        self.timing = {}
        self.load_event_pending = False
        self.profile = dict(self.base_profile)
        self.current_query = {}
        self.result_states = []
        self.skipped = []
        self.capture_config = load_capture_config()
        self.blocked_external_script_patterns = self.capture_config["blocked_external_script_patterns"]
        self.keep_loose_images = bool(
            self.capture_config.get("debug_export", {}).get("keep_loose_images"))
        self.export_media_wait_budget_ms = EXPORT_MEDIA_TOTAL_WAIT_MS
        self.export_media_wait_spent_ms = 0
        self.export_media_preload = None

    # ── 生命周期 ────────────────────────────────────────────────────────────

    def elapsed_ms(self):
        return int((time.monotonic() - self.started_at) * 1000)

    def budget_left_ms(self):
        deadline = getattr(self, "deadline_at", None)
        if deadline is not None:
            return max(0, int((deadline - time.monotonic()) * 1000))
        return max(0, self.budget_ms - self.elapsed_ms())

    async def run_with_deadline(self, awaitable, stage, cap_ms=None):
        """Bound a browser awaitable by both its stage cap and the absolute run deadline."""
        deadline = getattr(self, "deadline_at", None)
        if deadline is None:
            remaining_ms = int(cap_ms or DEFAULT_ACTION_TIMEOUT_MS)
        else:
            remaining_ms = max(0, int((deadline - time.monotonic()) * 1000))
        timeout_ms = remaining_ms if cap_ms is None else min(remaining_ms, int(cap_ms))
        if timeout_ms <= 0:
            if hasattr(awaitable, "close"):
                awaitable.close()
            raise CaptureDeadlineExceeded(f"capture deadline exceeded before {stage}")
        try:
            return await asyncio.wait_for(awaitable, timeout=timeout_ms / 1000.0)
        except asyncio.TimeoutError as exc:
            raise CaptureDeadlineExceeded(
                f"capture deadline exceeded during {stage} after {timeout_ms}ms") from exc

    def resolve_output(self, base, stem):
        """交付图放在 HTML 同级，验证图收进 .capture/，两者都按 类型/文件名 分层。

        验证图再按运行分一层子目录。理由和交付图用内容指纹一样：路径就是对象存储
        的键，覆盖同名文件会让上游继续吐旧图，模型也无从分辨两轮截的是不是同一张。
        上一轮的目录直接清掉——证据只对当轮有意义。

        `--output` 显式指定输出根目录（替代 base）：产物仍按 类型/文件名 分层，
        但根目录换到指定位置（如本地 /tmp），避免写到慢的远程挂载上。
        """
        kind = KIND_DIRS[self.command]
        if self.args.output:
            base = Path(self.args.output).resolve()
        if self.deliver:
            self.out_dir = base.joinpath(kind, stem).resolve()
            return
        stem_dir = base.joinpath(CAPTURE_DIR, kind, stem).resolve()
        discard_run_dirs(stem_dir)
        self.out_dir = stem_dir / run_id()

    def finalize(self, target):
        """交付产物按内容指纹改名；验证产物靠每轮独立目录区分，名字保持可读。

        要打包的散图不改名：它们只是包的原料，文件名会原样成为包内条目名。
        """
        return versioned(target) if self.deliver and not self.packaging else target

    def capture_artifact_dir(self):
        """Return the directory used for screenshots and per-page PDF parts.

        A mounted delivery directory can be a slow TOS filesystem. In normal packaged
        exports it must only receive the completed deliverable, so all intermediate
        artifacts live in a process-local temporary directory. Debug export keeps the
        historical output location so an operator can inspect loose artifacts.
        """
        if not getattr(self, "packaging", False) or getattr(self, "keep_loose_images", False):
            return self.out_dir
        if getattr(self, "work_dir", None) is None:
            stem = safe_file_stem(self.out_dir.name if self.out_dir else "export")
            self.work_dir = Path(tempfile.mkdtemp(prefix=f"capture-{stem}-"))
        return self.work_dir

    def resolve_target(self):
        if self.args.url:
            parsed = urllib.parse.urlsplit(self.args.url)
            self.base_url = self.args.url
            self.origin = f"{parsed.scheme}://{parsed.netloc}"
            # 远端页面没有本地落点，统一写到工作目录根下。
            self.resolve_output(self.root, url_slug(self.args.url))
            return
        entry_path = (self.root / self.args.entry).resolve()
        if not entry_path.is_file():
            raise FileNotFoundError(f"entry not found: {entry_path}")
        if not is_inside(self.root, entry_path):
            raise ValueError(f"entry escapes the working directory: {entry_path}")
        self.resolve_output(entry_path.parent, entry_path.stem)
        self.server = PreviewServer(self.root)
        self.server.start()
        self.origin = self.server.url
        relative = entry_path.relative_to(self.root).as_posix()
        self.base_url = f"{self.server.url}/{to_url_path(relative)}"
        log(f"local server: {self.server.url}")

    def start_session(self, playwright):
        self.session = BrowserSession(playwright, self.args.browser_executable, self.notes)
        return self.session

    async def ensure_context(self, profile):
        """设备画像变化时重建 context —— 只改视口尺寸不会让 UA / touch 跟着变。

        持久化上下文一个进程只能有一个，所以这里是连浏览器一起重启。user-data-dir 不变，
        缓存留在原地，重启付的是启动时间而不是缓存。
        """
        options = {
            "viewport": {"width": profile["width"], "height": profile["height"]},
            "device_scale_factor": self.dsf,
            "is_mobile": profile.get("is_mobile", False),
            "has_touch": profile.get("has_touch", False),
            "reduced_motion": "reduce" if self.motion == "freeze" else "no-preference",
        }
        if profile.get("user_agent"):
            options["user_agent"] = profile["user_agent"]
        self.context = await self.session.open(options)
        self.context.set_default_timeout(DEFAULT_ACTION_TIMEOUT_MS)
        if self.session.request_forwarder is not None:
            await self.session.request_forwarder.install(self.context)
        if self.blocked_external_script_patterns:
            await self.context.route("**/*", self._block_irrelevant_external_script_route)
        if self.reveal == "force":
            await self.context.add_init_script(REVEAL_INIT_SCRIPT)
        # 定时器记账是清启动遮罩的前提，与 reveal 无关，封面短路径也要冲刷。
        if self.args.boot_chrome == "dismiss":
            await self.context.add_init_script(TIMER_FLUSH_INIT_SCRIPT)
        await self.context.add_init_script(REJECTION_INIT_SCRIPT)
        if self.command == "export" and self.args.export_fallback == "slide":
            await self.context.add_init_script(EXPORT_FALLBACK_SLIDE_INIT_SCRIPT)
            self.notes.append("export fallback enabled: slide")
        # 持久化上下文自带一个空白页，复用它就不会多留一个标签页；init script 挂在
        # context 上，下次导航才生效，对已存在的空白页同样成立。
        self.page = self.context.pages[0] if self.context.pages else await self.context.new_page()
        # CDP 会话绑在具体页面上，换了上下文就得跟着作废。
        self.cdp = {}
        await self.recorder.attach(self.page, self.origin)
        self.profile = profile

    async def _block_irrelevant_external_script_route(self, route):
        """导航前注册的请求拦截：导出无关外链脚本不能阻塞 HTML parser。"""
        # Pass allowed requests to earlier handlers, including the egress proxy.
        # continue_() would bypass that handler and send Chromium directly outside.
        request = route.request
        if request.resource_type != "script":
            await route.fallback()
            return
        parsed = urllib.parse.urlsplit(request.url)
        host = (parsed.hostname or "").lower()
        request_path = parsed.path or ""
        for pattern in self.blocked_external_script_patterns:
            if host == pattern["host"] and request_path.startswith(pattern["path_prefix"]):
                self.notes.append(f"blocked irrelevant external script: {request.url}")
                await route.abort()
                return
        await route.fallback()

    def build_url(self, query):
        if not query:
            return self.base_url
        joiner = "&" if "?" in self.base_url else "?"
        return f"{self.base_url}{joiner}{urllib.parse.urlencode(query)}"

    async def navigate(self, query):
        # 超时是唯一放行的导航失败。等待条件是 domcontentloaded，等不到通常意味着
        # 某个阻塞脚本卡住了文档解析，但页面往往已经渲染了一部分，而且后面的 settle
        # 还会再给它十几秒——继续走下去至少能交出一张图说明卡在哪，直接放弃则什么
        # 都看不到。连不上、地址非法这类错误不放行：那时页面是真的空白，截了也没有
        # 任何信息，反倒会把"根本没加载"伪装成"页面画成这样"。
        from playwright.async_api import TimeoutError as NavigationTimeout

        url = self.build_url(query)
        # 只等 domcontentloaded。load 还要等所有阻塞脚本执行完，而重运行时会在页面早已
        # 可见之后继续占用主线程十几秒——那段时间不产生视觉变化，等它是纯浪费。
        # 导航给足时间但不超过剩余预算，慢站点不至于一上来就被 goto 超时掐掉。
        goto_timeout = min(max(self.budget_left_ms(), 5000), self.settle_timeout + 20000)
        started = time.monotonic()
        try:
            await self.page.goto(url, wait_until="domcontentloaded", timeout=goto_timeout)
        except NavigationTimeout:
            self.notes.append(
                f"navigation did not reach domcontentloaded within {goto_timeout}ms, "
                "captured whatever had rendered by then")
            log(f"navigation timed out after {goto_timeout}ms, capturing anyway")
        self.mark_timing("gotoMs", started)
        # 跟随重定向后按最终 URL 重算 origin，否则重定向前的域名会让同源资源
        # 全部被误判成 external。
        landed = urllib.parse.urlsplit(self.page.url)
        if landed.scheme and landed.netloc:
            self.origin = f"{landed.scheme}://{landed.netloc}"
            self.recorder.set_origin(self.origin)
        self.current_query = dict(query or {})
        await self.settle(full=True)
        await self.record_page_timing()
        await self.resolve_load_note()

    def mark_timing(self, key, started):
        """只记第一次。首屏导航才付冷启动的代价，后续状态的重复导航会把它冲淡。"""
        self.timing.setdefault(key, int((time.monotonic() - started) * 1000))

    def add_timing(self, key, started):
        """逐项累加。抓取阶段的成本分散在每个条目上，单看一次没有意义，要看总量。"""
        self.timing[key] = self.timing.get(key, 0) + int((time.monotonic() - started) * 1000)

    async def record_page_timing(self):
        """把浏览器侧的里程碑读回来。

        gotoMs 里混着网络、脚本编译和渲染三种成本，光看它没法判断该优化哪一层；
        cachedResources 则直接回答 profile 复用有没有生效。诊断失败不影响抓取。
        """
        if self.timing.get("firstContentfulPaintMs") is not None:
            return
        try:
            data = await self.page.evaluate(PAGE_TIMING_PROBE)
        except Exception:  # noqa: BLE001
            return
        for key, value in (data or {}).items():
            self.timing.setdefault(key, value)

    async def resolve_load_note(self):
        """放弃等 load，不等于截到的是半成品。

        放弃之后还有图片和字体两道等待，load 常常就在那期间触发了，此时再报一句
        "captured the rendered page instead"，会让人把"这页加载得慢"读成"图里缺东西"。
        所以回头问一次页面：真到了就不报，没到才留下警告。每次导航各判各的，
        不用 loadEventMs——那个值只在首次导航时记录，重新导航后就不作数了。
        """
        if not self.load_event_pending:
            return
        self.load_event_pending = False
        try:
            settled = await self.page.evaluate("() => document.readyState === 'complete'")
        except Exception:  # noqa: BLE001
            settled = False
        if settled:
            return
        self.notes.append(
            f"load event still pending after {LOAD_EVENT_TIMEOUT_MS}ms, "
            "captured the rendered page instead")

    async def settle(self, full: bool, page=None, record=True):
        # page 和 record 只有并行导出会传。默认落回主页面并照常计时，串行路径的行为
        # 与加这两个参数之前一致。并行开出来的标签页要走同样的等待，但它们的耗时不是
        # 首屏成本，记进 timing 只会把那几个键的含义搅浑。
        page = page or self.page
        if full:
            # load 已经不是导航的等待条件了，这里只再给它一个短窗口：轻页面几百毫秒就到，
            # 顺手等到；重运行时要十几秒，等不到就带着已渲染的页面继续。
            started = time.monotonic()
            try:
                await page.wait_for_load_state("load", timeout=LOAD_EVENT_TIMEOUT_MS)
                log("settle_load_done")
            except Exception:  # noqa: BLE001
                # 这里先不下结论：后面还有图片和字体两道等待，load 多半会在那期间
                # 悄悄触发。等它们都跑完再回头看，见 resolve_load_note。
                log("settle_load_timeout")
                if record:
                    self.load_event_pending = True
            if record:
                self.mark_timing("loadWaitMs", started)
        # 懒加载图片会让这个条件长期不满足，导航后给足时间，状态间只给一个短窗口，
        # 避免每个状态都白等一整个 settle_timeout。
        image_timeout = self.settle_timeout if full else min(2000, self.settle_timeout)
        started = time.monotonic()
        await self.wait_media(image_timeout, page)
        if full and record:
            self.mark_timing("waitMediaMs", started)
        started = time.monotonic()
        await self.wait_fonts(page)
        if full and record:
            self.mark_timing("fontsReadyMs", started)
        if self.motion != "freeze":
            await self.force_scroll_reveals(page, sweep=full)
            await self.dismiss_boot_chrome(page)
            return
        # 先冻再揭：否则扫滚动时 1.2s 的 opacity 过渡还没走完就截，底下仍是半透明。
        if full:
            await page.add_style_tag(content=FREEZE_MOTION_CSS)
            log("settle_freeze_css_done")
        await page.evaluate(FINISH_ANIMATIONS)
        log("settle_animations_done")
        if await self.force_scroll_reveals(page, sweep=full):
            await page.evaluate(FINISH_ANIMATIONS)
        # 揭完再清启动遮罩：滚动扫描可能触发 SDK 回写 class，把已淡出的
        # preloader 重新显形；冲刷定时器 + 满屏遮罩兜底必须收在最后。
        await self.dismiss_boot_chrome(page)

    async def dismiss_boot_chrome(self, page):
        """清掉还挡在视口上的启动遮罩。

        两步：先把 ≤5s 的未到期 setTimeout 提前跑完（常见 load→延时关遮罩），
        再把仍盖住 ≥90% 视口的 fixed/absolute loader 用 !important 压住。
        任一步失败都不该挡住截图。
        """
        if self.args.boot_chrome != "dismiss":
            return
        try:
            flushed = await page.evaluate(FLUSH_PENDING_TIMERS)
            if flushed:
                self.notes.append(f"flushed {flushed} pending short timer(s)")
                await page.evaluate(FINISH_ANIMATIONS)
            hidden = await page.evaluate(DISMISS_VIEWPORT_OVERLAYS)
            if hidden:
                self.notes.append(
                    "dismissed viewport overlay(s): " + ", ".join(hidden))
        except Exception as exc:  # noqa: BLE001
            self.notes.append(
                f"boot chrome dismiss failed: {str(exc).splitlines()[0]}")

    async def force_scroll_reveals(self, page, sweep: bool):
        """把还停在 opacity:0 的滚动入场块拽到终态。

        IO 劫持只管 IntersectionObserver；大量落地页用 scroll + .reveal/.active。
        全页 settle 时顺便滚一遍把自定义监听也点着；条目间的短 settle 只打 class，
        避免每截一张都把整页滚上下。

        扫描在打标记之前：扫描会让页面按真实滚动位置重算入场状态，双向写法在这
        一路上会把已经显形的区块又隐回去，所以强制标记必须收在最后。

        返回是否动过页面，调用方据此决定要不要再收一次动画。
        """
        if self.reveal != "force" or self.args.scroll_reveal != "on":
            return False
        try:
            if sweep:
                await page.evaluate(FORCE_SCROLL_REVEAL)
            await page.evaluate(FORCE_REVEAL_CLASSES)
        except Exception as exc:  # noqa: BLE001 - 揭示失败不该挡住截图
            self.notes.append(f"reveal force failed: {str(exc).splitlines()[0]}")
        return True

    async def prepare_export_frame(self, selector, page=None):
        page = page or self.page
        result = {}
        try:
            result["videosNormalized"] = await page.evaluate(
                NORMALIZE_EXPORT_VIDEO, {"selector": selector})
            result["exportChromeHidden"] = await page.evaluate(
                HIDE_EXPORT_CHROME, {"selector": selector})
        except Exception as exc:  # noqa: BLE001 - 视频归一失败不应阻断静态导出
            result["videoNormalizeError"] = str(exc).splitlines()[0][:STACK_CAP]
        if self.motion != "freeze":
            return result
        try:
            materialized = await self.run_with_deadline(
                page.evaluate(MATERIALIZE_CC_ANIMATIONS, {"selector": selector}),
                "materialize export animations", DEFAULT_ACTION_TIMEOUT_MS)
            result["animationMaterialized"] = materialized
            log_json("export_animation_materialized", materialized)
        except Exception as exc:  # noqa: BLE001
            message = str(exc).splitlines()[0][:STACK_CAP]
            result["animationMaterializeError"] = message
            self.notes.append(f"animation materialize failed: {message}")
            return result
        try:
            stable = await self.run_with_deadline(
                page.evaluate(
                    WAIT_EXPORT_TARGET_STABLE, {"selector": selector, "timeoutMs": 500}),
                "wait for stable export frame", 1500)
            result["frameStable"] = stable
            log_json("export_frame_stable", stable)
        except Exception as exc:  # noqa: BLE001
            message = str(exc).splitlines()[0][:STACK_CAP]
            result["frameStableError"] = message
            self.notes.append(f"export frame stable wait failed: {message}")
        return result

    def export_media_wait_remaining_ms(self):
        budget = max(0, int(getattr(self, "export_media_wait_budget_ms",
                                    EXPORT_MEDIA_TOTAL_WAIT_MS)))
        spent = max(0, int(getattr(self, "export_media_wait_spent_ms", 0)))
        return max(0, budget - spent)

    def consume_export_media_wait(self, result, started):
        measured = int((time.monotonic() - started) * 1000)
        reported = int((result or {}).get("elapsedMs") or 0)
        elapsed = max(0, measured, reported)
        budget = max(0, int(getattr(self, "export_media_wait_budget_ms",
                                    EXPORT_MEDIA_TOTAL_WAIT_MS)))
        self.export_media_wait_spent_ms = min(
            budget, max(0, int(getattr(self, "export_media_wait_spent_ms", 0))) + elapsed)
        return elapsed

    async def preload_export_media(self, selected):
        """一次性低并发预热所有选中页资源；最终正确性仍由逐页严格检查兜底。"""
        selectors = []
        for _index, entry in selected:
            selector = str((entry or {}).get("selector") or "").strip()
            if selector and selector not in selectors:
                selectors.append(selector)
        if not selectors:
            result = {"status": "ready", "total": 0, "ready": 0, "broken": [],
                      "pending": [], "concurrency": EXPORT_MEDIA_PRELOAD_CONCURRENCY,
                      "elapsedMs": 0}
            self.export_media_preload = result
            return result
        timeout_ms = min(EXPORT_MEDIA_PRELOAD_TIMEOUT_MS,
                         self.export_media_wait_remaining_ms())
        started = time.monotonic()
        try:
            result = await self.run_with_deadline(
                self.page.evaluate(PRELOAD_EXPORT_MEDIA, {
                    "selectors": selectors,
                    "concurrency": EXPORT_MEDIA_PRELOAD_CONCURRENCY,
                    "timeoutMs": timeout_ms,
                }), "preload export media", timeout_ms + 1000) or {}
        except Exception as exc:  # noqa: BLE001 - 逐页 readiness 仍会给出最终结论
            result = {"status": "failed", "total": 0, "ready": 0, "broken": [],
                      "pending": [], "error": str(exc).splitlines()[0][:STACK_CAP]}
        elapsed = self.consume_export_media_wait(result, started)
        result["elapsedMs"] = elapsed
        result["broken"] = list(result.get("broken") or [])[:LIST_CAP]
        result["pending"] = list(result.get("pending") or [])[:LIST_CAP]
        self.export_media_preload = result
        log_json("export_media_preload", {
            **result,
            "selectorCount": len(selectors),
            "budgetRemainingMs": self.export_media_wait_remaining_ms(),
        })
        return result

    async def wait_export_target_media(self, selector, phase, result, page=None):
        """严格验证最终输出目标；交付时失败即设置 entry error，让打包和预导出缓存都停止。

        验证跑只记下来不判错：图照截，缺的素材在图里和 mediaReady 里都看得见。
        """
        timeout_ms = min(EXPORT_MEDIA_ENTRY_TIMEOUT_MS,
                         self.export_media_wait_remaining_ms())
        started = time.monotonic()
        try:
            probe = await self.run_with_deadline(
                (page or self.page).evaluate(WAIT_EXPORT_TARGET_MEDIA, {
                    "selector": selector,
                    "timeoutMs": timeout_ms,
                }), f"wait for {phase} media", timeout_ms + 1000) or {}
        except Exception as exc:  # noqa: BLE001
            probe = {"status": "failed", "total": 0, "ready": 0, "broken": [],
                     "pending": [], "error": str(exc).splitlines()[0][:STACK_CAP]}
        elapsed = self.consume_export_media_wait(probe, started)
        probe["elapsedMs"] = elapsed
        probe["phase"] = phase
        probe["broken"] = list(probe.get("broken") or [])[:LIST_CAP]
        probe["pending"] = list(probe.get("pending") or [])[:LIST_CAP]
        result["mediaReady"] = probe
        ready = (probe.get("status") == "ready" and not probe["broken"]
                 and not probe["pending"])
        log_json("export_target_media_ready", {
            **probe,
            "selector": selector,
            "budgetRemainingMs": self.export_media_wait_remaining_ms(),
        })
        if ready:
            return True
        detail = probe.get("error") or (
            f"status={probe.get('status') or 'failed'} "
            f"broken={len(probe['broken'])} pending={len(probe['pending'])}")
        message = f"export media not ready ({phase}): {detail}"
        result["mediaReadyError"] = message
        if getattr(self, "packaging", True):
            result["error"] = message
        self.notes.append(message)
        return False

    async def install_export_media_placeholders(self, selector, result, page=None):
        """把本次媒体守卫确认失败的资源替换为中性视觉占位，不掩盖结构性错误。"""
        media = result.get("mediaReady") or {}
        urls = list(dict.fromkeys(
            list(media.get("broken") or []) + list(media.get("pending") or [])))
        if not urls:
            return False
        try:
            outcome = await (page or self.page).evaluate(
                INSTALL_EXPORT_MEDIA_PLACEHOLDERS, {
                    "selector": selector,
                    "urls": urls,
                }) or {}
        except Exception as exc:  # noqa: BLE001
            result["mediaPlaceholderError"] = str(exc).splitlines()[0][:STACK_CAP]
            return False
        if not outcome.get("applied") or int(outcome.get("count") or 0) < 1:
            result["mediaPlaceholderError"] = (
                outcome.get("error") or "missing media was not found in the export target")
            return False
        details = []
        for item in outcome.get("items") or []:
            detail = {
                "url": safe_diagnostic_url(item.get("url")),
                "source": item.get("source") or "image",
                "error": media.get("status") or "unavailable",
            }
            if item.get("alt"):
                detail["alt"] = str(item["alt"])[:160]
            details.append(detail)
        previous_error = result.pop("mediaReadyError", None)
        if previous_error:
            result["mediaDegradedReason"] = previous_error
            if result.get("error") == previous_error:
                result.pop("error", None)
        result.update(
            degraded=True,
            placeholderCount=int(outcome["count"]),
            missingMedia=details[:LIST_CAP],
        )
        log_json("export_media_placeholders", {
            "selector": selector,
            "count": result["placeholderCount"],
            "phase": media.get("phase"),
        })
        return True

    async def restore_export_media_placeholders(self, result, page=None):
        try:
            await (page or self.page).evaluate(RESTORE_EXPORT_MEDIA_PLACEHOLDERS)
        except Exception as exc:  # noqa: BLE001
            result["mediaPlaceholderRestoreError"] = str(exc).splitlines()[0][:STACK_CAP]

    async def wait_media(self, timeout_ms, page=None):
        """等图片与 CSS 背景图解码完成，超时只记一笔，不打断抓取。"""
        try:
            result = await (page or self.page).evaluate(WAIT_MEDIA_READY, timeout_ms)
        except Exception as exc:  # noqa: BLE001
            self.notes.append(f"media wait failed: {str(exc).splitlines()[0]}")
            return
        if (result or {}).get("status") == "timeout":
            self.notes.append(
                f"images not fully settled within {timeout_ms}ms "
                f"({result.get('images', 0)} img, {result.get('backgrounds', 0)} css background)")
            log("settle_images_timeout")
        else:
            log("settle_images_done")

    async def wait_fonts(self, page=None):
        """等字体落地，等不到就用回退字体先截。"""
        try:
            result = await (page or self.page).evaluate(WAIT_FONTS_READY, FONTS_READY_TIMEOUT_MS)
        except Exception as exc:  # noqa: BLE001 - 字体等不到不该拦住抓取
            self.notes.append(f"fonts wait failed: {str(exc).splitlines()[0]}")
            log("settle_fonts_error")
            return
        if result == "timeout":
            self.notes.append(
                f"fonts still loading after {FONTS_READY_TIMEOUT_MS}ms, "
                "text may render with fallback faces")
        log("settle_fonts_done")

    # ── 状态驱动 ────────────────────────────────────────────────────────────

    async def run_all(self):
        await self.ensure_context(dict(self.base_profile))
        # export 和 meta 都截导出目标，必须带上 export=true，页面据此隐藏工具栏等
        # 非导出内容；否则封面里会留着按钮和分页器。
        needs_export_mode = self.command in ("export", "meta")
        await self.navigate({"export": "true"} if needs_export_mode else {})
        log(f"navigated in {self.elapsed_ms()}ms")
        await self.read_design_meta()
        if self.command == "export":
            await self.run_export()
            # 原生 PDF 在 run_export 里就已经产出交付物。
            if self.packaging and self.package is None:
                self.package_exports()
        elif self.command == "meta":
            await self.run_meta()
        else:
            await self.run_states()
        self.resolve_cover()

    async def read_design_meta(self):
        """三个子命令都填 meta，页面声明缺失时退回 document.title。"""
        try:
            probe = await self.page.evaluate(DESIGN_META_PROBE)
        except Exception as exc:  # noqa: BLE001
            self.notes.append(f"design meta probe failed: {str(exc).splitlines()[0]}")
            return
        self.meta["type"] = probe.get("designType")
        declared = probe.get("designTitle")
        if isinstance(declared, str) and declared.strip():
            self.meta["title"] = declared.strip()
            return
        fallback = (probe.get("documentTitle") or "").strip()
        if fallback:
            self.meta["title"] = fallback
            self.notes.append(
                "window.__capcut_design_title__ missing, fell back to document.title")

    def package_exports(self):
        """交付时把散图收成单一产物。

        PNG 导出对外语义是 image_zip，即使只有一张图也写成真实 zip，避免
        下载路径是 .zip 但内容其实是 PNG 的错配。打包后删掉散图，让交付目录
        里只留一个东西，用户不用猜该拿哪个。
        """
        entries = (self.export_result or {}).get("entries") or []
        integrity_error = export_integrity_error(
            self.export_result or {}, require_entry_artifacts=True)
        if integrity_error:
            self.packaging_failed(
                sum(len(entry.get("screenshots") or []) for entry in entries),
                integrity_error)
            return
        shots = [shot["path"] for shot in self.produced_screenshots() if shot.get("path")]
        if self.export_skipped:
            # 打包会把散图删掉，缺页就再也看不出少了什么。宁可失败得明显一点：
            # 少两页的 zip 交到用户手里，比一次报错难发现得多。
            self.packaging_failed(len(shots), f"{len(self.export_skipped)} of "
                                  f"{len(self.export_skipped) + len(shots)} entries were skipped "
                                  "before they could be captured")
            return
        if not shots:
            return
        suffix = {"png": "zip", "pptx": "pptx"}.get(self.export_format, "pdf")
        # 交付目录本身叫 {stem}，包放在它旁边，避免 {stem}/{stem}.zip 的冗余嵌套。
        target = self.out_dir.parent / f"{self.out_dir.name}.{suffix}"
        try:
            if suffix == "pdf":
                write_pdf(shots, target, self.dsf)
            elif suffix == "pptx":
                self.write_pptx(target)
            else:
                write_zip(shots, target)
        except Exception as exc:  # noqa: BLE001 - 打包失败就留着散图，别把已有产物也弄丢
            self.packaging_failed(len(shots), str(exc).splitlines()[0])
            return
        target = self.place_package(target)
        package_mode = {
            "png": "image_zip",
            "pptx": "layered_pptx",
            "flatten_pdf": "flatten_pdf",
        }.get(self.export_format, self.export_format)
        self.package = {"format": self.export_format, "path": display_path(target),
                        "entryCount": len(shots), "mode": package_mode}
        if (self.export_result or {}).get("status") == "degraded":
            self.package.update(
                status="degraded",
                placeholderCount=self.export_result.get("placeholderCount", 0),
            )
        if self.keep_loose_images:
            log("debug keep loose export images")
        else:
            cleanup_errors = discard_files(shots)
            if cleanup_errors:
                self.notes.extend(f"export image cleanup failed: {item}"
                                  for item in cleanup_errors)
            rmdir_if_empty(self.capture_artifact_dir())
            self.mark_entries_packaged()
        log(f"packaged {len(shots)} image(s) into {display_path(target)}")

    def place_package(self, target):
        return place_deliverable(target, self.args.output)

    def write_pptx(self, target):
        """底图、图层和演讲者备注按条目顺序配对；没有图层的页就是一张整图。"""
        import pptx_export

        slides = []
        speaker_notes = []
        for entry in (self.export_result or {}).get("entries") or []:
            layers = self.pptx_layers.get(entry["index"])
            note = entry.get("speakNote") or ""
            for shot in entry.get("screenshots") or []:
                if shot.get("path"):
                    slides.append((shot["path"], layers))
                    speaker_notes.append(note)
        try:
            pptx_export.write_pptx(
                slides, target, self.meta.get("title") or "", speaker_notes)
        finally:
            if self.pptx_workdir is not None:
                shutil.rmtree(self.pptx_workdir, ignore_errors=True)
                self.pptx_workdir = None
        objects = sum(len((layers or {}).get("items") or []) for _, layers in slides)
        log(f"pptx: {len(slides)} slide(s), {objects} layered object(s)")

    def packaging_failed(self, shot_count, reason):
        """没能打出交付物就留着散图，并让退出码说实话。"""
        self.package = {"format": self.export_format, "path": None,
                        "entryCount": shot_count, "error": reason}
        message = f"not packaged, loose images kept: {reason}"
        self.notes.append(message)
        log(message)

    def mark_entries_packaged(self):
        """散图已经删了，条目里再留路径就是死链；换成包内文件名。"""
        for entry in (self.export_result or {}).get("entries") or []:
            shots = entry.get("screenshots") or []
            if shots:
                entry["packagedAs"] = [Path(shot["path"]).name for shot in shots
                                       if shot.get("path")]
            entry["screenshots"] = []

    def resolve_cover(self):
        """cover 统一为本次产出的第一张截图，三个子命令语义一致。"""
        for shot in self.produced_screenshots():
            self.meta["cover"] = shot["path"]
            # 交付卡片要按封面尺寸占位，尺寸随封面一起给，省得调用方再去读文件。
            self.meta["coverWidth"] = shot.get("width", 0)
            self.meta["coverHeight"] = shot.get("height", 0)
            return

    def produced_screenshots(self):
        if self.command == "meta":
            return self.meta_shots
        if self.command == "export":
            groups = (self.export_result or {}).get("entries") or []
        else:
            groups = self.result_states
        return [shot for group in groups for shot in group.get("screenshots") or []]

    async def run_states(self):
        for index, state in enumerate(self.states):
            # 首个状态无条件执行：浏览器冷启动可能就吃掉整个预算，
            # 此时一张都不抓等于白跑，不如超一点时间也要给出可用结果。
            if index > 0 and self.budget_left_ms() <= 0:
                self.skipped = [s["name"] for s in self.states[index:]]
                log(f"budget exceeded, skipped {len(self.skipped)} state(s)")
                break
            self.result_states.append(await self.run_state_safely(index, state))

    async def run_state_safely(self, index, state):
        """单个状态出错只记在该状态上，不影响后续状态继续抓。"""
        try:
            return await self.run_state(index, state)
        except Exception as exc:  # noqa: BLE001
            message = str(exc).splitlines()[0][:STACK_CAP]
            log(f"state[{index}] {state['name']} failed: {message}")
            return {"name": state["name"], "index": index, "screenshots": [],
                    "error": message, "actions": [], "waitSatisfied": False}

    async def run_state(self, index, state):
        name = state["name"]
        self.recorder.switch(name)
        # 写错的选择器每个要白等一个超时，这里用剩余预算封顶，避免拖垮后续状态。
        self.page.set_default_timeout(
            min(DEFAULT_ACTION_TIMEOUT_MS, max(1000, self.budget_left_ms())))
        await self.apply_environment(state)
        started = time.monotonic()
        action_results = await self.run_actions(state.get("actions") or [])
        wait_ok = await self.apply_wait(state.get("waitFor"))
        self.add_timing("captureActionMs", started)
        started = time.monotonic()
        await self.settle(full=False)
        self.add_timing("captureSettleMs", started)
        started = time.monotonic()
        shots, shot_notes = await self.capture(name, state.get("clip", "viewport"))
        self.add_timing("captureShotMs", started)
        started = time.monotonic()
        dom = await self.page.evaluate(DOM_PROBE)
        await self.recorder.drain_diagnostics()
        self.add_timing("captureProbeMs", started)
        self.timing["captureItems"] = self.timing.get("captureItems", 0) + 1
        log(f"state[{index}] {name} -> {len(shots)} shot(s)")
        return self.build_state_result(name, index, shots, shot_notes,
                                       action_results, wait_ok, dom)

    # ── 导出协议 ────────────────────────────────────────────────────────────

    async def run_export(self):
        """按 window.__capcut_export__ 声明的条目逐个驱动并裁剪导出目标。"""
        descriptor = await self.read_export_descriptor()
        self.meta["exportCount"] = export_entry_count(descriptor)
        if "entries" not in descriptor:
            self.export_result = descriptor
            log(f"export descriptor unusable: {descriptor.get('error')}")
            return
        entries = normalize_export_labels(descriptor["entries"])
        selected = self.selected_export_entries(entries)
        self.capture_artifact_dir().mkdir(parents=True, exist_ok=True)
        await self.preload_export_media(selected)
        if self.should_native_pdf_export():
            await self.run_native_pdf_export(entries, selected)
            return
        tabs = await self.open_export_tabs(selected, len(entries))
        if tabs:
            results = await self.run_export_entries(selected, tabs)
        else:
            results = await self.run_export_serial(selected)
        self.export_result = {"defined": True, "entryCount": len(entries),
                              "selectedEntryCount": len(selected), "entries": results,
                              "mediaPreload": self.export_media_preload}
        self.mark_degraded_export(results)
        if self.export_skipped:
            self.export_result["skipped"] = self.export_skipped
        self.note_export_misses(results)
        self.note_export_layout(results)
        self.write_export_overview()

    def mark_degraded_export(self, results):
        degraded = [entry for entry in results if entry.get("degraded")]
        if not degraded:
            return
        placeholder_count = sum(
            int(entry.get("placeholderCount")
                or (entry.get("pptx") or {}).get("placeholderCount") or 0)
            for entry in degraded)
        self.export_result.update(
            status="degraded",
            degradedEntryCount=len(degraded),
            placeholderCount=placeholder_count,
        )
        self.notes.append(
            f"{self.export_format.upper()} exported with {placeholder_count} missing image "
            f"placeholder(s) across {len(degraded)} page(s)")

    def note_export_misses(self, results):
        """截图张数少于条目数是件必须说出口的事。

        少一张的导出和完整的导出长得一模一样——都是一串图，顺序也对，只是中间缺了
        一页。不点名的话，调用方会拿着这份产物当完整的用。
        """
        missing = [result["label"] for result in results if not result.get("screenshots")]
        if missing:
            self.notes.append(f"no screenshot for {len(missing)} of {len(results)} "
                              f"export entries: {', '.join(missing)}")

    def note_export_layout(self, results):
        """版面疑点要在 notes 里点名，不能只躺在条目里。

        文字压到相邻区块、或越出画框被裁掉，是最难靠看图发现的一类缺陷：画面上就是
        一段看着正常的文字，没有裂图也没有空槽。埋在 entries 深处等人去翻，等于没报。

        措辞是"疑点"不是"缺陷"：几何量得出来，意图量不出来。刻意重叠的排版和故意
        出血的装饰长得跟事故一模一样，所以这里只报坐标，判决交给看图那一步。
        """
        hits = []
        for result in results:
            layout = result.get("layout") or {}
            count = len(layout.get("overflowsFrame") or []) + len(layout.get("overlaps") or [])
            if count:
                hits.append(f"{result['label']} ({count})")
        if hits:
            self.notes.append(
                f"layout suspects on {len(hits)} of {len(results)} export entries — text "
                f"overlapping another text block, or text reaching past the export frame: "
                f"{', '.join(hits)}. Read export.entries[].layout for the coordinates, then "
                "look at those images and decide: deliberate overlap and intentional bleed "
                "measure the same as an accident")

    async def run_export_serial(self, selected):
        """selected 是 (清单下标, 条目) 对，--pages 选过之后下标不再连续。

        交付时一条失败就停：整包反正要判负，后面的页只会白白烧掉预算。验证时接着跑，
        一页出事不该让其余几页一起看不到。
        """
        results = []
        for ordinal, (index, entry) in enumerate(selected):
            if ordinal > 0 and self.budget_left_ms() <= 0:
                self.note_export_budget(selected[ordinal:])
                break
            result = await self.run_export_entry(index, entry)
            results.append(result)
            if result.get("error") and self.packaging:
                self.export_skipped = [e["label"] for _, e in selected[ordinal + 1:]]
                log(f"export entry failed, stopped before "
                    f"{len(self.export_skipped)} remaining export entry(ies)")
                break
        return results

    async def run_export_entries(self, selected, tabs):
        """几个标签页从同一份待办里取活干。

        分派是抢占式的而不是先切好块：条目的重量差得很远，一张满屏插画和一张目录页
        不是一个量级，均分下标只会让先做完的那个标签页干等。产物按位置回填，所以谁
        先谁后不影响顺序。
        """
        results = [None] * len(selected)
        pending = iter(range(len(selected)))
        self.timing["captureConcurrency"] = len(tabs)
        self.tab_count = len(tabs)
        try:
            await asyncio.gather(*[self.drain_export(selected, pending, results, tab)
                                   for tab in tabs])
        finally:
            await self.close_export_tabs(tabs)
        done = [result for result in results if result is not None]
        if len(done) < len(selected):
            self.note_export_budget([pair for pair, result in zip(selected, results)
                                     if result is None])
        return done

    async def drain_export(self, selected, pending, results, tab):
        for position in pending:
            if self.budget_left_ms() <= 0:
                # 预算见底就别再领活，剩下的留给 run_export_entries 记成跳过。
                break
            index, entry = selected[position]
            results[position] = await self.run_export_entry(index, entry, tab)

    def note_export_budget(self, skipped):
        self.export_skipped = [entry["label"] for _, entry in skipped]
        log(f"budget exceeded, skipped {len(self.export_skipped)} export entry(ies)")

    def export_tab_count(self, entries):
        """要开几个标签页，以及为什么不是要的那个数。

        两种情况完全不并行：条目带 action（那是"翻到下一页"这类相对操作，拆到几个
        标签页上语义就变了）；条目少到每页分不到两个（多开一个标签页要把整份文档重渲
        一遍，省下的还不够付这笔）。降档一律留话——参数被悄悄改小是最难查的一类问题。
        """
        if self.concurrency < 2:
            return 1
        if any(entry["hasAction"] for _, entry in entries):
            self.notes.append("export entries declare actions, captured them in order "
                              "instead of in parallel")
            return 1
        want = min(self.concurrency, MAX_EXPORT_CONCURRENCY, len(entries) // 2)
        if want < self.concurrency:
            reason = (f"{MAX_EXPORT_CONCURRENCY} is the ceiling, since every tab holds its "
                      "own copy of the document" if want == MAX_EXPORT_CONCURRENCY else
                      f"{len(entries)} entries only pay for one tab per two of them")
            self.notes.append(
                f"--concurrency {self.concurrency} lowered to {want}: {reason}")
        return want

    async def open_export_tabs(self, selected, entry_count):
        """并行不了就返回空，调用方据此走串行。"""
        want = self.export_tab_count(selected)
        if want < 2:
            return []
        opened = await asyncio.gather(*[self.open_export_tab(entry_count)
                                        for _ in range(want - 1)])
        tabs = [ExportTab(self.page, self.recorder)] + [tab for tab in opened if tab]
        if len(tabs) < 2:
            return []
        log(f"capturing across {len(tabs)} tab(s)")
        return tabs

    async def open_export_tab(self, entry_count):
        """多开一个标签页并等它可截。

        导出清单各页各读一次，只用来核对条目数：选择器里的运行时 id 是页面自己生成
        的，跨页面复用等于赌它每次都一样。数目对不上就不要这个标签页 —— 宁可慢，
        不能让某一页的图落到另一页的名下。
        """
        page = None
        try:
            page = await self.context.new_page()
            recorder = Recorder()
            await recorder.attach(page, self.origin)
            await page.goto(self.build_url(self.current_query), wait_until="domcontentloaded",
                            timeout=max(5000, self.budget_left_ms()))
            await self.settle(full=True, page=page, record=False)
            descriptor = await self.read_export_descriptor(page)
            if len(descriptor.get("entries") or []) != entry_count:
                raise ValueError("export list differs from the first tab")
            return ExportTab(page, recorder)
        except Exception as exc:  # noqa: BLE001 - 开不出来就少开一个，不该拖垮整次抓取
            self.notes.append("could not open an extra tab for parallel capture: "
                              f"{str(exc).splitlines()[0][:STACK_CAP]}")
            if page is not None:
                await page.close()
            return None

    async def close_export_tabs(self, tabs):
        # 第一个是主页面，后面的状态都还挂在它身上，不能关。
        for tab in tabs[1:]:
            self.cdp.pop(tab.page, None)
            try:
                await tab.page.close()
            except Exception:  # noqa: BLE001
                pass

    def write_export_overview(self):
        """总览图：最多 2×2 宫格看清整套导出物；高度卡在 1536，避免 read_file 再缩。

        只在验证跑里生成。交付跑马上会把散图打进包里删掉，那时总览图既没有对应的
        原图可回，自己又会被当成一页混进用户下载的文件——它不是交付物，所以也不
        进 entries[].screenshots：那个列表是打包和封面的输入。
        """
        if self.packaging:
            return
        shots = [shot["path"] for shot in self.produced_screenshots() if shot.get("path")]
        if len(shots) < 2:
            return
        # 纯 CPU 的图像合成，页数多时不便宜，而它整个发生在最后一条导出日志之后，
        # 不单独计时就会被算进那笔说不清的尾巴里。
        started = time.monotonic()
        self.overview, notes = write_overview(shots, self.out_dir, self.out_dir.name)
        self.add_timing("overviewMs", started)
        self.notes.extend(notes)
        if self.overview:
            log(f"overview: {len(self.overview)} sheet(s) tiling {len(shots)} image(s)")

    def should_native_pdf_export(self):
        return self.command == "export" and self.packaging and self.export_format == "pdf"

    async def run_native_pdf_export(self, entries, selected):
        """Use Chromium print-to-PDF for selectable/vector PDF output.

        `flatten_pdf` deliberately stays on the screenshot-to-PDF path. Native PDF
        has to print the DOM before pixels are baked, so this branch produces and
        merges PDF parts directly instead of going through screenshot packaging.
        """
        results = []
        parts = []
        for ordinal, (index, entry) in enumerate(selected):
            if ordinal > 0 and self.budget_left_ms() <= 0:
                self.export_skipped = [e["label"] for _, e in selected[ordinal:]]
                log(f"budget exceeded, skipped {len(self.export_skipped)} export entry(ies)")
                break
            result = await self.run_native_pdf_export_entry(index, entry)
            results.append(result)
            part = result.get("pdfPart")
            if part:
                parts.append(part)
            if result.get("error") or not part:
                self.export_skipped = [e["label"] for _, e in selected[ordinal + 1:]]
                log(f"export entry failed, stopped before "
                    f"{len(self.export_skipped)} remaining export entry(ies)")
                break
        self.export_result = {"defined": True, "entryCount": len(entries),
                              "selectedEntryCount": len(selected), "entries": results,
                              "pdfMode": "native", "mediaPreload": self.export_media_preload}
        self.mark_degraded_export(results)
        if self.export_skipped:
            self.export_result["skipped"] = self.export_skipped
        failed = [entry for entry in results if not entry.get("pdfPart")]
        if failed:
            labels = ",".join(str(entry.get("label") or entry.get("index"))
                              for entry in failed[:5])
            self.packaging_failed(
                len(parts), f"{len(failed)} export entry(s) failed before print: {labels}")
            return
        if self.export_skipped:
            self.packaging_failed(len(parts), f"{len(self.export_skipped)} of "
                                  f"{len(self.export_skipped) + len(parts)} entries were skipped "
                                  "before they could be printed")
            return
        if not parts:
            self.packaging_failed(0, "no printable PDF pages produced")
            return
        target = self.out_dir.parent / f"{self.out_dir.name}.pdf"
        try:
            await self.run_with_deadline(
                asyncio.to_thread(merge_pdf, parts, target),
                "merge native PDF parts", 60000)
        except Exception as exc:  # noqa: BLE001
            self.packaging_failed(len(parts), str(exc).splitlines()[0])
            return
        target = self.place_package(target)
        self.package = {"format": self.export_format, "path": display_path(target),
                        "entryCount": len(parts), "mode": "native_pdf"}
        if self.export_result.get("status") == "degraded":
            self.package.update(
                status="degraded",
                placeholderCount=self.export_result.get("placeholderCount", 0),
            )
        if self.keep_loose_images:
            log("debug keep native pdf parts")
        else:
            cleanup_errors = discard_files(parts)
            if cleanup_errors:
                self.notes.extend(f"native PDF cleanup failed: {item}"
                                  for item in cleanup_errors)
            rmdir_if_empty(self.capture_artifact_dir())
            for entry in results:
                entry.pop("pdfPart", None)
        log(f"printed {len(parts)} native PDF page(s) into {display_path(target)}")

    async def run_native_pdf_export_entry(self, index, entry):
        label = entry["label"]
        self.recorder.switch(f"export:{label}")
        self.page.set_default_timeout(
            min(DEFAULT_ACTION_TIMEOUT_MS, max(1000, self.budget_left_ms())))
        result = {"index": index, "label": label, "selector": entry["selector"],
                  "hasAction": entry["hasAction"], "waitMs": entry.get("waitMs"),
                  "screenshots": []}
        log_json("export_entry_start", {
            "index": index,
            "label": label,
            "selector": entry["selector"],
            "hasAction": entry["hasAction"],
            "waitMs": entry.get("waitMs"),
            "budgetLeftMs": self.budget_left_ms(),
            "pdfMode": "native",
        })
        action_error = await self.apply_export_action(index, entry)
        if action_error:
            result["error"] = action_error
            log_json("export_entry_action_error", {
                "index": index,
                "label": label,
                "error": action_error,
            })
            result.update(summarize_bucket(self.recorder.bucket(f"export:{label}")))
            return result
        await self.settle(full=False)
        result.update(await self.prepare_export_frame(entry["selector"]))
        result.update(await self.inspect_export_target(entry["selector"]))
        result.update(await self.inspect_speak_note(entry["selector"]))
        if not result.get("matched"):
            result["error"] = result.get("targetError") or "export target is not usable"
            result.update(summarize_bucket(self.recorder.bucket(f"export:{label}")))
            log_json("export_target_unmatched", {
                "index": result.get("index"),
                "label": label,
                "selector": result.get("selector"),
                "targetError": result.get("targetError"),
                "pdfMode": "native",
            })
            return result
        panel = await self.apply_speak_note_panel(result)
        if panel:
            result["speakNotePanel"] = panel
        try:
            part = await self.print_export_pdf_part(result, label)
        finally:
            if panel:
                await self.remove_speak_note_panel(result)
            await self.remove_print_target(result)
        if part:
            result["pdfPart"] = part
            result["printed"] = True
        result.update(summarize_bucket(self.recorder.bucket(f"export:{label}")))
        log(f"export[{index}] {label} -> native pdf page")
        return result

    def selected_export_entries(self, entries):
        if not self.export_pages:
            return list(enumerate(entries))
        selected = []
        out_of_range = []
        for index in self.export_pages:
            if 0 <= index < len(entries):
                selected.append((index, entries[index]))
            else:
                out_of_range.append(index + 1)
        if out_of_range:
            self.notes.append("ignored out-of-range export pages: " +
                              ",".join(str(page) for page in out_of_range))
        self.notes.append("export pages selected: " +
                          ",".join(str(index + 1) for index, _entry in selected))
        return selected

    async def run_meta(self):
        """封面只截一张：导出清单第一项，拿不到或那一项是整页就退回首屏。"""
        self.out_dir.mkdir(parents=True, exist_ok=True)
        descriptor = await self.read_export_descriptor()
        self.meta["exportCount"] = export_entry_count(descriptor)
        entry = self.first_export_entry(descriptor)
        if entry is None:
            self.meta_shots = await self.capture_first_screen()
            return
        # action 照常执行，哪怕最后截的不是它声明的那块：页面可能要靠它为导出
        # 做准备（收起控件、定住动画），首屏同样受这些准备的影响。
        error = await self.apply_export_action(entry["index"], entry)
        if error:
            self.notes.append(error)
        started = time.monotonic()
        await self.settle(full=False)
        self.add_timing("captureSettleMs", started)
        started = time.monotonic()
        self.meta_shots = await self.capture_cover_region(entry)
        self.add_timing("captureShotMs", started)
        self.timing["captureItems"] = self.timing.get("captureItems", 0) + 1

    async def capture_cover_region(self, entry):
        if self.cover_is_first_screen(entry):
            return await self.capture_first_screen()
        # 选择器不可用时 capture_element 会退回视口，先滚到顶保证退路截的是首屏；
        # 选择器可用时 Playwright 自己会把元素滚进视野，这行不影响。
        await self.page.evaluate("() => window.scrollTo(0, 0)")
        shots, notes = await self.capture_element("cover", entry["selector"])
        self.notes.extend(notes)
        return shots

    def cover_is_first_screen(self, entry):
        """网页的封面取首屏，而不是它声明的导出目标。

        网页的导出目标是整篇文档，几千像素高的一条长图。那是用户要下载的东西，
        却不是卡片该显示的东西：卡片按封面尺寸等比缩放，一条长图进去只剩顶部
        一小块可辨认的内容，页面越长越糟，滚动入场的段落还会整片留白。首屏本身
        就是网页的门面，形状也正好是卡片要的。

        幻灯片不走这条：它的导出目标就是一页，截元素拿到的正是第一张幻灯片。
        """
        if (self.meta.get("type") or "").strip().lower() == DESIGN_TYPE_WEBPAGE:
            self.notes.append("webpage cover uses the first screen, "
                              f"not the declared export target: {entry['selector']}")
            return True
        # 类型没声明时按选择器兜底：指向整篇文档的，同样不该拿来做封面。
        if entry["selector"].strip().lower() in WHOLE_DOCUMENT_SELECTORS:
            self.notes.append("export target is the whole document, "
                              "cover uses the first screen instead")
            return True
        return False

    async def capture_first_screen(self):
        # reveal 注入可能把页面滚走了，首屏必须从顶部截。
        await self.page.evaluate("() => window.scrollTo(0, 0)")
        shots, _ = await self.capture("cover", "viewport")
        return shots

    def first_export_entry(self, descriptor):
        """清单缺失/为空/首项没选择器都退回首屏。协议未定义是 flow 类产物的正常
        状态，不记为问题；定义了却用不了才记。"""
        if "entries" not in descriptor:
            if descriptor.get("defined"):
                self.notes.append(descriptor.get("error") or "export list unusable")
            return None
        entries = descriptor["entries"]
        if not entries:
            self.notes.append("window.__capcut_export__() returned an empty list")
            return None
        entry = entries[0]
        selector = (entry.get("selector") or "").strip()
        if not selector:
            self.notes.append("export entry[0] has no selector")
            return None
        if "data-export-target" not in selector:
            # 约定要求 [data-export-target="..."]。这里只记一笔仍按给的选择器试——
            # 拿到封面比守住格式更重要，格式问题留给调用方判断。
            self.notes.append("export entry[0] selector does not follow the "
                              f'[data-export-target="..."] convention: {selector}')
        entry["selector"] = selector
        return entry

    async def read_export_descriptor(self, page=None):
        descriptor = await self.read_export_descriptor_once(page)
        if self.should_activate_slide_export_fallback(descriptor):
            await self.ensure_ppt_runtime(page)
            descriptor = await self.read_export_descriptor_once(page)
        if self.should_activate_slide_export_fallback(descriptor):
            descriptor = await self.activate_slide_export_fallback(descriptor, page)
        if descriptor.get("defined") or descriptor.get("error"):
            return descriptor
        kind = descriptor.get("type")
        return {"defined": False,
                "error": f"window.__capcut_export__ is {kind}, not a function" if kind
                else "window.__capcut_export__ is not defined"}

    async def ensure_ppt_runtime(self, page=None):
        """旧 PPT 缺少 SDK 时从固定版本 CDN 补齐，再考虑 fallback。"""
        page = page or self.page
        # 同一文档只补加载一次；文档导航后 window 标记自然清除。
        state = await page.evaluate("""() => {
            const sdk = window.AIDesignArtifactSDK;
            const docs = [...document.body.children].filter(el => el.localName === 'cc-doc');
            return {eligible: docs.length === 1 && !!docs[0].querySelector(':scope > section'),
                attempted: !!window.__cc_capture_ppt_runtime_attempted,
                base: !!sdk?.runtimes?.base, ppt: !!sdk?.runtimes?.ppt,
                version: sdk?.version || null};
        }""")
        if not state["eligible"] or state["attempted"]:
            return
        await page.evaluate("() => { window.__cc_capture_ppt_runtime_attempted = true; }")
        try:
            if state["base"] and state["version"] != "0.1.0":
                raise ValueError(f"existing Base Runtime version is {state['version']}")
            runtime_cdn = (
                "https://sf16-web-tos-buz.capcutcdn-us.com/obj/capcut-web-buz-tx/"
                "ies/ccweb/ai_design_artifact_sdk/")
            for kind in ("base", "ppt"):
                if state[kind]:
                    continue
                # 页面自带脚本可能在检查之后就绪，执行前再次检查，避免重复初始化。
                ready = await page.evaluate(
                    "kind => !!window.AIDesignArtifactSDK?.runtimes?.[kind]", kind)
                if ready:
                    continue
                await self.run_with_deadline(
                    page.add_script_tag(url=f"{runtime_cdn}{kind}-runtime.0.1.0.prod.min.js"),
                    f"load CDN {kind} runtime", min(5000, max(1, self.budget_left_ms())))
            await page.wait_for_function(
                "typeof window.__capcut_export__ === 'function'",
                timeout=min(5000, max(1, self.budget_left_ms())))
            await page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        except Exception as exc:  # SDK 失败仍允许既有 fallback 交付。
            error = str(exc).splitlines()[0][:STACK_CAP]
            self.notes.append(f"PPT Runtime recovery failed: {error}")
            log_json("ppt_runtime_recovery", {"status": "failed", "error": error})

    async def read_export_descriptor_once(self, page=None):
        try:
            return await self.run_with_deadline(
                (page or self.page).evaluate(EXPORT_DESCRIPTOR),
                "read export descriptor", DEFAULT_ACTION_TIMEOUT_MS)
        except Exception as exc:  # noqa: BLE001
            return {"defined": False, "error": str(exc).splitlines()[0][:STACK_CAP]}

    def should_activate_slide_export_fallback(self, descriptor):
        return (self.command == "export" and self.args.export_fallback == "slide"
                and not descriptor.get("defined") and not descriptor.get("type")
                and not descriptor.get("error"))

    async def activate_slide_export_fallback(self, original, page=None):
        try:
            activation = await (page or self.page).evaluate(EXPORT_FALLBACK_SLIDE_INSTALL) or {}
        except Exception as exc:  # noqa: BLE001
            self.notes.append("export fallback activation failed: "
                              f"{str(exc).splitlines()[0][:STACK_CAP]}")
            return original
        log_json("export_fallback_activation", activation)
        reason = activation.get("reason")
        if not activation.get("installed") and reason != "native_present":
            self.notes.append(f"export fallback was not activated: {reason or 'unknown reason'}")
            return original
        if activation.get("installed"):
            self.notes.append(
                "export fallback activated after native protocol was unavailable "
                f"(readyState={activation.get('readyState')}, "
                f"candidates={activation.get('candidateCount')})")
        return await self.read_export_descriptor_once(page)

    async def run_export_entry(self, index, entry, tab=None):
        # 默认的 tab 就是 capturer 自己——它同样有 page 和 recorder，串行路径因此
        # 一行都不用改。并行时传进来的是各自独占的那一份。
        tab = tab or self
        label = entry["label"]
        tab.recorder.switch(f"export:{label}")
        tab.page.set_default_timeout(self.item_timeout_ms())
        result = {"index": index, "label": label, "selector": entry["selector"],
                  "hasAction": entry["hasAction"], "waitMs": entry.get("waitMs"),
                  "screenshots": []}
        log_json("export_entry_start", {
            "index": index,
            "label": label,
            "selector": entry["selector"],
            "hasAction": entry["hasAction"],
            "waitMs": entry.get("waitMs"),
            "budgetLeftMs": self.budget_left_ms(),
        })
        try:
            await self.capture_export_entry(result, index, entry, tab)
        except Exception as exc:  # noqa: BLE001
            # 一条截不出来，不该把另外十九条一起赔掉：那些图已经写在磁盘上了，把异常
            # 抛出去只会让调用方收到一个空的 screenshots，连"哪一条出的事"都看不到。
            # 这条记下原因，其余照跑，最后由 note 汇总缺了哪几张。
            result["error"] = str(exc).splitlines()[0][:STACK_CAP]
            log(f"export[{index}] {label} failed: {result['error']}")
        await tab.recorder.drain_diagnostics()
        self.timing["captureItems"] = self.timing.get("captureItems", 0) + 1
        result.update(summarize_bucket(tab.recorder.bucket(f"export:{label}")))
        return result

    async def capture_export_entry(self, result, index, entry, tab):
        await self.claim_foreground(tab)
        started = time.monotonic()
        # 带 action 的清单从不并行（见 export_tab_count），action 只会落在主页面上。
        action_error = await self.apply_export_action(index, entry)
        self.add_timing("captureActionMs", started)
        if action_error:
            result["error"] = action_error
            log_json("export_entry_action_error", {
                "index": index,
                "label": entry["label"],
                "error": action_error,
            })
            return
        started = time.monotonic()
        await self.settle(full=False, page=tab.page)
        result.update(await self.prepare_export_frame(entry["selector"], tab.page))
        self.add_timing("captureSettleMs", started)
        started = time.monotonic()
        result.update(await self.inspect_export_target(entry["selector"], tab.page))
        result.update(await self.inspect_speak_note(entry["selector"], tab.page))
        self.add_timing("captureProbeMs", started)
        if self.export_format == "pptx" and self.packaging and result.get("matched"):
            await self.capture_pptx_layers(result, index, entry, tab)
        else:
            started = time.monotonic()
            result["screenshots"] = await self.capture_export_shot(result, entry["label"],
                                                                   tab.page)
            self.add_timing("captureShotMs", started)
        log(f"export[{index}] {entry['label']} -> {len(result['screenshots'])} shot(s)")

    async def capture_pptx_layers(self, result, index, entry, tab):
        """PPTX 的一页：按绘制顺序拆成形状、图片、文本框和截图层，最后剩下的是底图。

        探针失败不算这一页失败——退回整页一张图，PPTX 照样完整，只是这页不能编辑。
        """
        import pptx_export

        if self.pptx_workdir is None:
            self.pptx_workdir = Path(tempfile.mkdtemp(prefix="capture-pptx-"))

        async def base_shot(allow_missing_media=False):
            return await self.capture_export_shot(
                result, entry["label"], tab.page, skip_media_check=allow_missing_media)

        # PPTX 必须和 PNG/PDF 一样在探针运行前安装缺图占位。否则探针会把浏览器的
        # broken-image 图标和 alt 文本拆成可见图层，旋转父级下尤其容易产生额外伪影。
        placeholders = False
        media_ready = await self.wait_export_target_media(
            entry["selector"], "pptx_target", result, tab.page)
        if not media_ready:
            placeholders = await self.install_export_media_placeholders(
                entry["selector"], result, tab.page)
        started = time.monotonic()
        try:
            layers, result["screenshots"] = await pptx_export.capture_layers(
                tab.page, entry["selector"], self.pptx_workdir / str(index), base_shot,
                self.item_timeout_ms())
        finally:
            if placeholders:
                await self.restore_export_media_placeholders(result, tab.page)
        self.add_timing("pptxLayersMs", started)
        if layers.get("error"):
            result["pptx"] = {"error": layers["error"]}
            layers = None
        else:
            if result.get("placeholderCount"):
                layers["stats"].update(
                    degraded=True,
                    placeholderCount=result["placeholderCount"],
                    missingMedia=result.get("missingMedia") or [],
                )
            result["pptx"] = layers["stats"]
            if layers["stats"].get("degraded"):
                result["degraded"] = True
        self.pptx_layers[index] = layers

    async def claim_foreground(self, tab):
        """开截之前先把自己这一页摆到前台。

        Playwright 的元素截图在拍之前要等元素"稳定"——连续两帧包围盒一致——而帧是
        requestAnimationFrame 给的，后台的标签页拿不到几帧，这个检查就会一直等。平时
        它总能等到：另一个标签页拍完就轮到自己。唯独最后一条不行，那时别的 worker 已经
        收工，页面却还停在前台不动，没有谁再来把前台让出来，于是干活的这页一直等到超时。
        症状正是"最后一页大概率超时，且与页面内容无关"。

        自己抢一次前台就没有这个死角了。串行只有一页，不必多这一次往返。
        """
        if self.tab_count > 1:
            await tab.page.bring_to_front()

    def item_timeout_ms(self):
        """并行时每张图都在跟别的标签页抢同一批 CPU，墙上时间大致跟着标签页数走。
        超时不跟着放宽，就等于并行度一高便自己把自己判超时——10 秒对串行是十倍余量，
        对八个标签页就只剩一点。剩余预算仍然是硬顶。"""
        return min(DEFAULT_ACTION_TIMEOUT_MS * self.tab_count,
                   max(1000, self.budget_left_ms()))

    async def apply_export_action(self, index, entry):
        """action 是页面自己的函数，只能回到浏览器里执行。"""
        if not entry["hasAction"]:
            return None
        try:
            outcome = await self.run_with_deadline(
                self.page.evaluate(EXPORT_RUN_ACTION, index),
                f"export action {index}", DEFAULT_ACTION_TIMEOUT_MS)
        except Exception as exc:  # noqa: BLE001
            return f"action failed: {str(exc).splitlines()[0][:STACK_CAP]}"
        if not outcome or not outcome.get("ok"):
            return str((outcome or {}).get("error") or "action returned an invalid result")[:STACK_CAP]
        wait_ms = entry["waitMs"]
        wait_ms = EXPORT_DEFAULT_WAIT_MS if wait_ms is None else int(wait_ms)
        if wait_ms > 0:
            try:
                await self.run_with_deadline(
                    self.page.wait_for_timeout(max(0, min(wait_ms, EXPORT_MAX_WAIT_MS))),
                    f"export action settle {index}", EXPORT_MAX_WAIT_MS)
            except CaptureDeadlineExceeded as exc:
                return str(exc)
        return None

    async def inspect_export_target(self, selector, page=None):
        if not selector:
            return {"matched": False, "targetError": "entry has no selector"}
        try:
            probe = await (page or self.page).evaluate(EXPORT_TARGET_PROBE, selector)
        except Exception as exc:  # noqa: BLE001
            return {"matched": False, "targetError": str(exc).splitlines()[0][:STACK_CAP]}
        if probe.get("error"):
            return {"matched": False, "targetError": probe["error"]}
        if not probe.get("matched"):
            return {"matched": False, "targetError": "selector matched no element"}
        count = int(probe.get("count") or 0)
        if count != 1:
            return {"matched": False,
                    "matchCount": count,
                    "targetError": f"selector matched {count} elements; exactly one is required"}
        if (probe.get("display") == "none" or probe.get("visibility") == "hidden"
                or str(probe.get("opacity")) == "0"
                or int(probe.get("width") or 0) < 1
                or int(probe.get("height") or 0) < 1):
            return {"matched": False, "matchCount": count,
                    "targetError": "selector target is hidden or has zero size"}
        return {
            "matched": True,
            "matchCount": count,
            "size": {"width": probe["width"], "height": probe["height"]},
            "background": {"color": probe["backgroundColor"],
                           "image": probe["backgroundImage"],
                           "opaque": background_opaque(probe)},
            # 恒有，哪怕两个列表都是空的：字段缺席和"扫过没命中"在报告里长得一样，
            # 而这一类缺陷正是靠肉眼最难发现的，不能让它悄悄不出现。
            "layout": probe.get("layout") or {"textBlocks": 0, "overflowsFrame": [],
                                              "overlaps": []},
        }

    async def inspect_speak_note(self, selector, page=None):
        if not selector:
            return {}
        try:
            probe = await (page or self.page).evaluate(SPEAK_NOTE_PROBE, selector)
        except Exception as exc:  # noqa: BLE001
            return {"speakNoteError": str(exc).splitlines()[0][:STACK_CAP]}
        if probe.get("error"):
            return {"speakNoteError": probe.get("message") or probe["error"]}
        if not probe.get("present"):
            return {"speakNote": "", "speakNotes": []}
        return {
            "speakNote": probe.get("text") or "",
            "speakNotes": probe.get("items") or [],
        }

    async def capture_export_shot(self, result, label, page=None, skip_media_check=False):
        if not result.get("matched"):
            result["error"] = result.get("targetError") or "export target is not usable"
            log_json("export_target_unmatched", {
                "index": result.get("index"),
                "label": label,
                "selector": result.get("selector"),
                "targetError": result.get("targetError"),
            })
            return []
        panel = await self.apply_speak_note_panel(result, page)
        if panel:
            result["speakNotePanel"] = panel
        placeholders = False
        try:
            media_ready = skip_media_check or await self.wait_export_target_media(
                result["selector"], "screenshot_target", result, page)
            if not media_ready and self.packaging:
                placeholders = await self.install_export_media_placeholders(
                    result["selector"], result, page)
                if not placeholders:
                    return []
            shots, notes = await self.capture_element(label, result["selector"], {
                "index": result.get("index"),
                "label": label,
                "requireTarget": True,
                "hasAction": result.get("hasAction"),
                "waitMs": result.get("waitMs"),
                "matchCount": result.get("matchCount"),
                "size": result.get("size"),
                "speakNotePanel": panel,
            }, page)
        finally:
            if placeholders:
                await self.restore_export_media_placeholders(result, page)
            if panel:
                await self.remove_speak_note_panel(result, page)
        if notes:
            result["notes"] = notes
        return shots

    async def apply_speak_note_panel(self, result, page=None):
        if not self.include_speak_note:
            return None
        text = (result.get("speakNote") or "").strip()
        if not text:
            return None
        try:
            panel = await (page or self.page).evaluate(SPEAK_NOTE_PANEL_APPLY, {
                "selector": result["selector"],
                "text": text,
            })
        except Exception as exc:  # noqa: BLE001
            result["speakNotePanelError"] = str(exc).splitlines()[0][:STACK_CAP]
            return None
        if panel and panel.get("applied"):
            log_json("speak_note_panel_applied", {
                "index": result.get("index"),
                "label": result.get("label"),
                "selector": result.get("selector"),
                "length": panel.get("length"),
            })
            return panel
        return None

    async def remove_speak_note_panel(self, result, page=None):
        try:
            removed = await (page or self.page).evaluate(SPEAK_NOTE_PANEL_REMOVE)
        except Exception as exc:  # noqa: BLE001
            result["speakNotePanelRemoveError"] = str(exc).splitlines()[0][:STACK_CAP]
            return
        if removed:
            log_json("speak_note_panel_removed", {
                "index": result.get("index"),
                "label": result.get("label"),
            })

    async def print_export_pdf_part(self, result, label):
        target = self.capture_artifact_dir() / (
            f"{int(result.get('index', 0)) + 1:04d}-{safe_file_stem(label)}.pdf")
        # 渲染器崩溃会把 "Aw, Snap!" 崩溃页打印进 PDF，打印前检测并重试一次。
        if await self.page_crashed():
            result["pageCrashed"] = True
            log_json("page_crashed_before_print", {
                "index": result.get("index"),
                "label": label,
                "selector": result.get("selector"),
            })
            if not await self.recover_crashed_page():
                result["pageCrashUnrecovered"] = True
                return None
            if result.get("hasAction"):
                replay_error = await self.apply_export_action(result.get("index"), {
                    "hasAction": True,
                    "waitMs": result.get("waitMs"),
                })
                if replay_error:
                    result["error"] = f"page recovered but action replay failed: {replay_error}"
                    return None
                await self.settle(full=False)
                result.update(await self.prepare_export_frame(result["selector"]))
        try:
            print_target = await self.page.evaluate(PRINT_TARGET_APPLY, {
                "selector": result["selector"],
            })
        except Exception as exc:  # noqa: BLE001
            result["printTargetError"] = str(exc).splitlines()[0][:STACK_CAP]
            return None
        if not print_target or not print_target.get("applied"):
            result["printTargetError"] = (print_target or {}).get("error") or "print target not applied"
            return None
        width = max(1, int(print_target.get("width") or self.profile["width"]))
        height = max(1, int(print_target.get("height") or self.profile["height"]))
        result["printTarget"] = {
            "width": width,
            "height": height,
            "contentHeight": int(print_target.get("contentHeight") or height),
            "fullDocument": bool(print_target.get("fullDocument")),
        }
        # clone 在 screen media 下已移到屏幕外并保持可渲染；这里仍显式切到最终
        # page.pdf 使用的 print media，再检查真正参与打印的 DOM 和最终样式。
        try:
            await self.page.emulate_media(media="print")
        except Exception as exc:  # noqa: BLE001
            message = str(exc).splitlines()[0][:STACK_CAP]
            result["printMediaError"] = message
            result["error"] = f"failed to activate print media: {message}"
            return None
        placeholders = False
        try:
            await self.run_with_deadline(
                self.page.evaluate(
                    "async () => await new Promise((resolve) => "
                    "requestAnimationFrame(() => requestAnimationFrame(resolve)))"),
                "activate print render frames", 2000)
            if not await self.wait_export_target_media(
                    "#__capcut_print_root", "print_clone", result):
                placeholders = await self.install_export_media_placeholders(
                    "#__capcut_print_root", result)
                if not placeholders:
                    return None
            log_json("before_page_pdf", {
                "index": result.get("index"),
                "label": label,
                "selector": result.get("selector"),
                "path": display_path(target),
                "width": width,
                "height": height,
                "budgetLeftMs": self.budget_left_ms(),
            })
            await self.run_with_deadline(
                self.page.pdf(
                    path=str(target),
                    width=f"{width}px",
                    height=f"{height}px",
                    print_background=True,
                    prefer_css_page_size=True,
                    margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
                ), f"print PDF entry {label}", max(DEFAULT_ACTION_TIMEOUT_MS, 30000))
            log_json("after_page_pdf", {
                "index": result.get("index"),
                "label": label,
                "path": display_path(target),
                "budgetLeftMs": self.budget_left_ms(),
            })
            return str(target)
        finally:
            if placeholders:
                await self.restore_export_media_placeholders(result)
            try:
                await self.page.emulate_media(media="screen")
            except Exception as exc:  # noqa: BLE001
                message = str(exc).splitlines()[0][:STACK_CAP]
                result["printMediaRestoreError"] = message
                self.notes.append(f"print media restore failed: {message}")

    async def remove_print_target(self, result):
        try:
            await self.page.evaluate(PRINT_TARGET_REMOVE)
        except Exception as exc:  # noqa: BLE001
            result["printTargetRemoveError"] = str(exc).splitlines()[0][:STACK_CAP]

    async def apply_environment(self, state):
        profile = parse_viewport(state.get("viewport"), None)
        needs_context = profile is not None and (
            profile.get("is_mobile") != self.profile.get("is_mobile")
            or profile.get("user_agent") != self.profile.get("user_agent"))
        if needs_context:
            await self.ensure_context(profile)
            await self.navigate(state.get("query") or self.current_query)
            return
        if profile is not None:
            await self.page.set_viewport_size({"width": profile["width"],
                                               "height": profile["height"]})
            self.profile.update(profile)
        query = state.get("query")
        # query 只能在导航时生效，变化了就必须重新导航。
        if state.get("reload") or (query is not None and query != self.current_query):
            await self.navigate(query if query is not None else self.current_query)

    async def run_actions(self, actions):
        results = []
        for index, action in enumerate(actions):
            action_type = (action or {}).get("type", "unknown")
            try:
                await self.dispatch(action or {})
                results.append({"index": index, "type": action_type, "ok": True})
            except Exception as exc:  # noqa: BLE001 - 记录后跳过本状态剩余动作
                results.append({"index": index, "type": action_type, "ok": False,
                                "error": str(exc).splitlines()[0][:STACK_CAP]})
                # 后续动作通常依赖前一步的结果，继续执行只会产生连锁噪声。
                for rest in range(index + 1, len(actions)):
                    results.append({"index": rest,
                                    "type": (actions[rest] or {}).get("type", "unknown"),
                                    "ok": False, "error": "skipped after previous failure"})
                break
        return results

    async def dispatch(self, action):
        kind = action.get("type")
        page = self.page
        if kind == "click":
            await page.click(require(action, "selector"),
                             button=action.get("button", "left"),
                             click_count=int(action.get("clickCount", 1)))
        elif kind == "hover":
            await page.hover(require(action, "selector"))
        elif kind == "fill":
            await page.fill(require(action, "selector"), str(action.get("text", "")))
        elif kind == "select":
            await page.select_option(require(action, "selector"), str(action.get("value", "")))
        elif kind == "press":
            key = action.get("key") or "Enter"
            if action.get("selector"):
                await page.press(action["selector"], key)
            else:
                await page.keyboard.press(key)
        elif kind == "scroll":
            await page.evaluate("(a) => window.scrollBy(Number(a.x || 0), Number(a.y || 0))",
                                action)
        elif kind == "scrollTo":
            await self.scroll_to(action)
        elif kind == "script":
            await page.evaluate(require(action, "expression"))
        elif kind == "wait":
            await asyncio.sleep(min(int(action.get("ms", 0)), self.budget_left_ms()) / 1000)
        elif kind == "waitForSelector":
            await page.wait_for_selector(require(action, "selector"),
                                         state=action.get("state", "visible"))
        elif kind == "waitForFunction":
            await page.wait_for_function(require(action, "expression"))
        else:
            raise ValueError(f"unsupported action type: {kind}")

    async def scroll_to(self, action):
        if action.get("selector"):
            await self.page.eval_on_selector(
                action["selector"], "el => el.scrollIntoView({block: 'start'})")
            return
        await self.page.evaluate(
            "(a) => window.scrollTo(Number(a.x || 0), Number(a.y || 0))", action)

    async def apply_wait(self, wait_for):
        if not wait_for:
            return True
        ok = True
        if wait_for.get("selector"):
            ok = ok and await self.try_wait(
                self.page.wait_for_selector(wait_for["selector"],
                                            state=wait_for.get("state", "visible")))
        if wait_for.get("function"):
            ok = ok and await self.try_wait(self.page.wait_for_function(wait_for["function"]))
        if wait_for.get("ms"):
            await asyncio.sleep(min(int(wait_for["ms"]), self.budget_left_ms()) / 1000)
        return ok

    async def try_wait(self, awaitable):
        try:
            await awaitable
            return True
        except Exception:  # noqa: BLE001 - 等待失败照常截图，让调用方看到卡在哪
            return False

    # ── 截图 ────────────────────────────────────────────────────────────────

    async def shoot(self, path, locator=None, page=None, **options):
        """所有截图的唯一出口，格式差异只在这里分叉。

        Playwright 的 screenshot 只认 png 和 jpeg，webp 得直接走 CDP。
        """
        page = page or self.page
        if self.image_format == "webp":
            await self.shoot_webp(path, locator, page, options)
            return
        options["type"] = self.image_format
        if self.image_format == "jpeg":
            options["quality"] = self.image_quality
        options.setdefault(
            "timeout", min(SCREENSHOT_TIMEOUT_MS, max(1000, self.budget_left_ms())))
        await (locator or page).screenshot(path=str(path), **options)

    async def shoot_webp(self, path, locator, page, options):
        """CDP 的 clip 用文档坐标，和 Playwright 的元素截图不是一套参照系，
        所以元素矩形要从页面里现算，把滚动偏移加回去。"""
        clip = options.get("clip")
        if locator is not None:
            clip = await locator.evaluate(ELEMENT_PAGE_RECT)
        elif clip is None:
            clip = await page.evaluate(VIEWPORT_PAGE_RECT)
        if not clip or clip["width"] < 1 or clip["height"] < 1:
            raise ValueError("empty clip")
        session = await self.cdp_session(page)
        shot = await session.send("Page.captureScreenshot", {
            "format": "webp", "quality": self.image_quality,
            "captureBeyondViewport": True,
            # clip 用的是 CSS 像素，不吃上下文的 deviceScaleFactor，得自己乘回去，
            # 否则同一条命令换个格式就悄悄少了几倍分辨率。
            "clip": {"x": clip["x"], "y": clip["y"], "width": clip["width"],
                     "height": clip["height"], "scale": self.dsf}})
        Path(path).write_bytes(base64.b64decode(shot["data"]))

    async def cdp_session(self, page=None):
        # 只有 webp 用得上，按需建，别让另外两种格式白付一次握手。
        # CDP 会话绑死在具体页面上，并行导出时每页各一个，不能混用。
        page = page or self.page
        if page not in self.cdp:
            self.cdp[page] = await self.context.new_cdp_session(page)
        return self.cdp[page]

    # ── 截图 ────────────────────────────────────────────────────────────────

    CRASH_PAGE_MARKERS = CHROMIUM_CRASH_PAGE_MARKERS
    CRASH_PROBE_TIMEOUT_MS = CHROMIUM_CRASH_PROBE_TIMEOUT_MS

    async def page_crashed(self):
        """渲染器崩溃或页面已变成崩溃页时返回 True。

        判定依据（按可靠性排序）：
        1. crash 事件标志（renderer 真崩了）
        2. 小型浏览器错误文档命中崩溃页标记，且不存在正常导出目标/Bifrost 提示
        页面慢、evaluate 超时或暂时不可用不视为崩溃——慢不等于崩，
        否则长页面在慢加载时会误判崩溃并错误放弃导出。
        """
        if getattr(self.recorder, "_page_crashed", False):
            return True
        try:
            probe = await self.run_with_deadline(
                self.page.evaluate(CHROMIUM_CRASH_PAGE_PROBE),
                "probe renderer crash", self.CRASH_PROBE_TIMEOUT_MS)
        except Exception:  # noqa: BLE001 - 暂时不可用不等于崩溃
            return False
        return is_chromium_crash_probe(probe)

    async def recover_crashed_page(self):
        """Replace a crashed Page; a renderer crash is not reliably recoverable via reload."""
        old_page = self.page
        self.recorder._page_crashed = False
        try:
            if self.context is not None:
                self.page = await self.run_with_deadline(
                    self.context.new_page(), "create replacement page", 10000)
                await self.recorder.attach(self.page, self.origin)
                await self.navigate(self.current_query)
                try:
                    await old_page.close()
                except Exception:  # noqa: BLE001
                    pass
            else:
                await self.run_with_deadline(
                    self.page.reload(), "reload crashed page", 30000)
                await self.settle(full=True)
        except Exception as exc:  # noqa: BLE001
            self.page = old_page
            self.notes.append(f"page crash recovery failed: {str(exc).splitlines()[0][:STACK_CAP]}")
            return False
        return not await self.page_crashed()

    async def capture(self, name, clip, page=None):
        artifact_dir = self.capture_artifact_dir()
        artifact_dir.mkdir(parents=True, exist_ok=True)
        if isinstance(clip, dict) and clip.get("selector"):
            return await self.capture_element(name, clip["selector"], page=page)
        if clip == "full":
            return await self.capture_full(name)
        path = artifact_dir / f"{name}{self.image_suffix}"
        await self.run_with_deadline(
            self.shoot(path, page=page),
            f"capture viewport {name}", max(DEFAULT_ACTION_TIMEOUT_MS, 30000))
        return [shot_entry(self.finalize(path), clip="viewport")], []

    async def capture_element(self, name, selector, context=None, page=None):
        context = context or {}
        page = page or self.page
        # 渲染器崩溃会截到 "Aw, Snap!" 崩溃页，截图前检测并重试一次。恢复只会换主页面；
        # 并行标签页崩了就让截图自己报错，由条目记下原因。
        if page is self.page and await self.page_crashed():
            log_json("page_crashed_before_capture", {
                "name": name,
                "selector": selector,
                **{k: v for k, v in context.items() if k != "target"},
            })
            if not await self.recover_crashed_page():
                log_json("page_crash_unrecovered", {
                    "name": name,
                    "selector": selector,
                })
                return [], ["page crashed and recovery failed"]
            if context.get("hasAction"):
                replay_error = await self.apply_export_action(context.get("index"), {
                    "hasAction": True,
                    "waitMs": context.get("waitMs"),
                })
                if replay_error:
                    return [], [f"page recovered but action replay failed: {replay_error}"]
                await self.settle(full=False)
                await self.prepare_export_frame(selector)
            page = self.page
        locator = page.locator(selector).first
        box = None
        try:
            if await locator.count() > 0:
                box = await locator.bounding_box()
        except Exception:  # noqa: BLE001
            box = None
        if not box or box["width"] < 1 or box["height"] < 1:
            log_json("element_screenshot_fallback", {
                **context,
                "name": name,
                "selector": selector,
                "box": box,
                "reason": "empty_or_unusable_box",
                "target": await self.capture_target_diagnostic(selector, page),
            })
            if context.get("requireTarget"):
                return [], [f"clip selector '{selector}' not usable; export target is required"]
            shots, _ = await self.capture(name, "viewport", page)
            return shots, [f"clip selector '{selector}' not usable, fell back to viewport"]
        # 超高元素：单次 locator.screenshot() 会因渲染像素超限而超时/失败，
        # 改为按元素边界分段截图（滚动截屏），段数由元素高度和单段上限决定。
        if self.should_segment_element(box):
            # Locator.bounding_box() 返回相对当前视口的坐标，而 full_page clip 使用文档
            # 坐标。页面滚动过时必须补上 scroll offset，否则会截到目标上方的内容。
            try:
                scroll = await page.evaluate("() => ({x: window.scrollX, y: window.scrollY})")
            except Exception:  # noqa: BLE001 - 未滚动页面等价于零偏移
                scroll = {}
            document_box = dict(box)
            document_box["x"] += float((scroll or {}).get("x") or 0)
            document_box["y"] += float((scroll or {}).get("y") or 0)
            return await self.capture_element_segmented(
                name, selector, document_box, context, page)
        path = self.capture_artifact_dir() / f"{name}{self.image_suffix}"
        diagnostic = await self.capture_target_diagnostic(selector, page)
        log_json("before_element_screenshot", {
            **context,
            "name": name,
            "selector": selector,
            "path": display_path(path),
            "box": rounded_box(box),
            "deviceScaleFactor": self.dsf,
            "timeoutMs": self.item_timeout_ms(),
            "budgetLeftMs": self.budget_left_ms(),
            "target": diagnostic,
        })
        start = time.monotonic()
        try:
            await self.run_with_deadline(
                self.shoot(path, locator, page=page),
                f"capture element {name}", max(DEFAULT_ACTION_TIMEOUT_MS, 30000))
        except Exception as exc:  # noqa: BLE001
            elapsed_ms = int((time.monotonic() - start) * 1000)
            log_json("element_screenshot_failed", {
                **context,
                "name": name,
                "selector": selector,
                "path": display_path(path),
                "elapsedMs": elapsed_ms,
                "error": str(exc).splitlines()[0][:STACK_CAP],
                "box": rounded_box(box),
                "deviceScaleFactor": self.dsf,
                "budgetLeftMs": self.budget_left_ms(),
                "target": await self.capture_target_diagnostic(selector, page),
            })
            raise
        elapsed_ms = int((time.monotonic() - start) * 1000)
        log_json("after_element_screenshot", {
            **context,
            "name": name,
            "selector": selector,
            "path": display_path(path),
            "elapsedMs": elapsed_ms,
            "box": rounded_box(box),
            "budgetLeftMs": self.budget_left_ms(),
        })
        return [shot_entry(self.finalize(path), clip="element", selector=selector)], []

    def should_segment_element(self, box):
        """元素渲染像素超过单段上限就需要分段，避免单次截图超时/纹理超限。"""
        return (box["height"] * max(self.dsf, 0.1) > MAX_SCREENSHOT_PX or
                box["width"] * max(self.dsf, 0.1) > MAX_SCREENSHOT_PX)

    async def capture_element_segmented(self, name, selector, box, context=None, page=None):
        """超高/超宽元素按元素边界分段截图（滚动截屏）。

        与 capture_full 类似，但以元素的 bounding_box 为边界（元素可能不在
        页面顶部），clip 必须配合 full_page=True 才能跨视口截取。
        """
        context = context or {}
        page = page or self.page
        element_x = max(0, box["x"])
        element_y = max(0, box["y"])
        width = max(1, box["width"])
        height = max(1, box["height"])
        # 单段物理像素上限：除以 dsf 得到 CSS 像素段高，保证实际渲染像素不超限。
        # 收紧系数（/2）同时压低单段渲染耗时，避免高 dsf 下 10s 截图超时。
        segment_px_limit = max(1, int(MAX_SCREENSHOT_PX / 2))
        max_segment = min(SEGMENT_SCREENS * self.profile["height"],
                          max(1, int(segment_px_limit / max(self.dsf, 0.1))))
        cols = max(1, math.ceil(width * max(self.dsf, 0.1) / segment_px_limit))
        rows = max(1, math.ceil(height / max_segment))
        seg_w = width / cols
        seg_h = height / rows
        shots = []
        total = rows * cols
        for row in range(rows):
            for col in range(cols):
                top = element_y + row * seg_h
                left = element_x + col * seg_w
                seg_h_px = min(seg_h, height - row * seg_h)
                seg_w_px = min(seg_w, width - col * seg_w)
                suffix = "" if total == 1 else f".{row * cols + col + 1}"
                path = self.capture_artifact_dir() / f"{name}{suffix}{self.image_suffix}"
                diagnostic = await self.capture_target_diagnostic(selector, page)
                log_json("before_element_segment_screenshot", {
                    **context,
                    "name": name,
                    "selector": selector,
                    "path": display_path(path),
                    "segment": row * cols + col + 1,
                    "segmentTotal": total,
                    "clip": rounded_box({"x": left, "y": top,
                                         "width": seg_w_px, "height": seg_h_px}),
                    "box": rounded_box(box),
                    "deviceScaleFactor": self.dsf,
                    "budgetLeftMs": self.budget_left_ms(),
                    "target": diagnostic,
                })
                start = time.monotonic()
                try:
                    # Playwright Python 没有 get_default_timeout()。不要为单次大图
                    # 修改 page 的全局默认值，直接给 screenshot 传剩余预算内的超时。
                    screenshot_timeout_ms = max(1000, int(self.budget_left_ms() * 0.9))
                    await self.run_with_deadline(
                        self.shoot(
                            path, page=page, full_page=True,
                            timeout=screenshot_timeout_ms, clip={
                                "x": left, "y": top,
                                "width": seg_w_px, "height": seg_h_px}),
                        f"capture element segment {row * cols + col + 1}/{total}",
                        screenshot_timeout_ms)
                except Exception as exc:  # noqa: BLE001
                    elapsed_ms = int((time.monotonic() - start) * 1000)
                    log_json("element_segment_screenshot_failed", {
                        **context,
                        "name": name,
                        "selector": selector,
                        "path": display_path(path),
                        "segment": row * cols + col + 1,
                        "segmentTotal": total,
                        "elapsedMs": elapsed_ms,
                        "error": str(exc).splitlines()[0][:STACK_CAP],
                        "box": rounded_box(box),
                        "deviceScaleFactor": self.dsf,
                        "budgetLeftMs": self.budget_left_ms(),
                    })
                    raise
                elapsed_ms = int((time.monotonic() - start) * 1000)
                log_json("after_element_segment_screenshot", {
                    **context,
                    "name": name,
                    "selector": selector,
                    "path": display_path(path),
                    "segment": row * cols + col + 1,
                    "segmentTotal": total,
                    "elapsedMs": elapsed_ms,
                    "clip": rounded_box({"x": left, "y": top,
                                         "width": seg_w_px, "height": seg_h_px}),
                    "budgetLeftMs": self.budget_left_ms(),
                })
                shots.append(shot_entry(path, clip="element", selector=selector,
                                        segment=row * cols + col + 1, segmentTotal=total))
        notes = await self.stitch_element_shots(name, shots, rows, cols)
        return shots, notes

    async def stitch_element_shots(self, name, shots, rows, cols):
        """把分段截图拼回一张完整元素图。依赖 Pillow，缺了就保留分段图。"""
        if len(shots) <= 1:
            return []
        try:
            from PIL import Image
        except ImportError:
            return ["Pillow unavailable, segmented element shots kept"]
        source_paths = [Path(shot["path"]) for shot in shots]
        tiles = []
        stitched = None
        try:
            for source_path in source_paths:
                with Image.open(source_path) as source:
                    tiles.append(source.convert("RGB"))
            col_widths = [0] * cols
            row_heights = [0] * rows
            for index, tile in enumerate(tiles):
                row, col = divmod(index, cols)
                col_widths[col] = max(col_widths[col], tile.width)
                row_heights[row] = max(row_heights[row], tile.height)
            width, height = sum(col_widths), sum(row_heights)
            if width < 1 or height < 1:
                raise ValueError(f"invalid stitched dimensions: {width}x{height}")
            stitched = Image.new("RGB", (width, height), "white")
            x_offsets = [sum(col_widths[:index]) for index in range(cols)]
            y_offsets = [sum(row_heights[:index]) for index in range(rows)]
            for index, tile in enumerate(tiles):
                row, col = divmod(index, cols)
                stitched.paste(tile, (x_offsets[col], y_offsets[row]))
            stitched_path = self.capture_artifact_dir() / f"{name}.full.png"
            with atomic_output_path(stitched_path) as temporary:
                stitched.save(temporary, "PNG")
            cleanup_errors = discard_files(source_paths)
            if cleanup_errors:
                self.notes.extend(f"segment cleanup failed: {item}" for item in cleanup_errors)
            shots[:] = [shot_entry(self.finalize(stitched_path), clip="element",
                                   selector=shots[0]["selector"], segmented=True)]
            return []
        except Exception as exc:  # noqa: BLE001 - 拼接失败就保留分段图，不影响主流程
            return [f"segment stitch failed: {exc}"]
        finally:
            if stitched is not None:
                stitched.close()
            for tile in tiles:
                tile.close()

    async def capture_target_diagnostic(self, selector, page=None):
        try:
            return await (page or self.page).evaluate(CAPTURE_TARGET_DIAGNOSTIC, selector)
        except Exception as exc:  # noqa: BLE001
            return {"error": str(exc).splitlines()[0][:STACK_CAP]}

    async def capture_full(self, name):
        height = await self.page.evaluate("() => document.documentElement.scrollHeight")
        width = self.profile["width"]
        segment = min(SEGMENT_SCREENS * self.profile["height"],
                      max(1, int(MAX_SCREENSHOT_PX / max(self.dsf, 0.1))))
        total = max(1, math.ceil(height / segment))
        shots = []
        for index in range(total):
            top = index * segment
            bottom = min(top + segment, height)
            suffix = "" if total == 1 else f".{index + 1}"
            path = self.capture_artifact_dir() / f"{name}{suffix}{self.image_suffix}"
            # clip 必须配合 full_page，否则 Playwright 只在当前视口内裁剪，
            # 超出视口的段会直接报 "Clipped area is empty or outside"。
            await self.run_with_deadline(
                self.shoot(path, full_page=True, clip={
                    "x": 0, "y": top, "width": width, "height": max(1, bottom - top)}),
                f"capture full page segment {index + 1}/{total}",
                max(DEFAULT_ACTION_TIMEOUT_MS, 30000))
            shots.append(shot_entry(self.finalize(path), clip="full",
                                    segment=index + 1, yRange=[top, bottom]))
        notes = await self.write_map(name, shots, total)
        return shots, notes

    async def write_map(self, name, shots, total):
        """整页缩略图：一眼看全局结构。依赖 Pillow，缺了就跳过。"""
        if total <= 1:
            return []
        try:
            from PIL import Image
        except ImportError:
            return ["Pillow unavailable, full-page map skipped"]
        tiles = []
        stitched = None
        try:
            for shot in shots:
                with Image.open(shot["path"]) as source:
                    tiles.append(source.convert("RGB"))
            width = max(tile.width for tile in tiles)
            stitched = Image.new("RGB", (width, sum(t.height for t in tiles)), "white")
            offset = 0
            for tile in tiles:
                stitched.paste(tile, (0, offset))
                offset += tile.height
            scale = min(1.0, 2000 / stitched.height)
            resized = stitched.resize((max(1, int(stitched.width * scale)),
                                       max(1, int(stitched.height * scale))))
            stitched.close()
            stitched = resized
            map_path = self.capture_artifact_dir() / f"{name}.map.png"
            with atomic_output_path(map_path) as temporary:
                stitched.save(temporary, "PNG")
            shots.insert(0, shot_entry(map_path, clip="map"))
            return []
        except Exception as exc:  # noqa: BLE001 - 地图是锦上添花，失败不影响主流程
            return [f"map generation failed: {exc}"]
        finally:
            if stitched is not None:
                stitched.close()
            for tile in tiles:
                tile.close()

    # ── 输出 ────────────────────────────────────────────────────────────────

    def build_state_result(self, name, index, shots, shot_notes, actions, wait_ok, dom):
        bucket = self.recorder.bucket(name)
        result = {
            "name": name,
            "index": index,
            "screenshots": shots,
            "actions": actions,
            "waitSatisfied": wait_ok,
            "viewport": {"width": self.profile["width"], "height": self.profile["height"]},
        }
        result.update(summarize_bucket(bucket))
        result["dom"] = summarize_dom(dom)
        if shot_notes:
            result["notes"] = shot_notes
        return result

    def build_timing(self):
        """一次抓取的耗时画像。

        browserProfile 说明缓存有没有被复用，其余字段用来判断慢在网络、脚本还是等待策略。
        键集恒定：导航失败时值为 null，调用方不用兼容两种形状。
        """
        timing = {key: None for key in TIMING_KEYS}
        timing.update(self.timing)
        timing["launchMs"] = self.session.launch_ms if self.session else 0
        timing["browserProfile"] = self.session.profile_label if self.session else "none"
        return timing

    def build_result(self):
        load = summarize_bucket(self.recorder.bucket("__load__"))
        shots = [shot["path"] for shot in self.produced_screenshots()
                 if shot.get("path") and artifact_exists(shot["path"])]
        result = {
            "schemaVersion": SCHEMA_VERSION,
            "command": self.command,
            "meta": self.meta,
            # 放在错误字段之前：先看到"去开图"，再看到那些空数组。
            "overview": self.overview,
            "screenshots": shots,
            "nextStep": next_step_hint(shots, self.package, self.overview,
                                       self.keep_loose_images),
            "target": {"entry": None if self.args.url else self.args.entry,
                       "url": self.base_url, "deliver": self.deliver,
                       "outDir": display_path(self.out_dir) if self.out_dir else None},
            "viewport": {"preset": self.args.viewport,
                         "width": self.base_profile["width"],
                         "height": self.base_profile["height"],
                         "deviceScaleFactor": self.dsf},
            "load": load,
            "states": self.result_states,
            "runtime": {
                "elapsedMs": self.elapsed_ms(),
                "budgetMs": self.budget_ms,
                "budgetExceeded": bool(self.skipped or self.export_skipped),
                "skippedStates": self.skipped + self.export_skipped,
                "motion": self.motion,
                "reveal": self.reveal,
                "networkConfig": self.session.network_diagnostics if self.session else None,
                "timing": self.build_timing(),
                "notes": self.notes,
            },
        }
        if self.command == "export":
            result["export"] = self.export_result or {
                "defined": False, "error": "export capture did not run"}
            result["export"]["package"] = self.package
        return result


def require(action, key):
    value = action.get(key)
    if not value:
        raise ValueError(f"action '{action.get('type')}' requires '{key}'")
    return value


def dedupe_rejection_console(console_items, page_errors):
    """pageerror 也报了同一个 rejection 时，丢掉注入脚本转写的 console 副本。
    只在确实对得上时才丢，pageerror 没覆盖的版本仍保留这条唯一线索。"""
    if not page_errors:
        return console_items
    stacks = {error.get("stack", "") for error in page_errors if error.get("stack")}
    messages = [error.get("message", "") for error in page_errors if error.get("message")]
    kept = []
    for item in console_items:
        body = item.get("text", "")
        if body.startswith(REJECTION_PREFIX):
            body = body[len(REJECTION_PREFIX):]
            head = body.splitlines()[0] if body else ""
            if body in stacks or any(message in head for message in messages):
                continue
        kept.append(item)
    return kept


def summarize_network(network):
    seen = {item["url"] for item in network["httpErrors"]}
    source = {
        "external": network["external"],
        # 404 的样式表/脚本会先收到响应、再被 abort，于是 response 和 requestfailed
        # 双双触发。httpErrors 带状态码信息量更大，重复的 failed 条目丢掉。
        "failed": [item for item in network["failed"] if item["url"] not in seen],
        "httpErrors": network["httpErrors"],
    }
    result, truncated = {}, {}
    for key, items in source.items():
        result[key], omitted = cap_list(items)
        if omitted:
            truncated[f"network.{key}"] = omitted
    return result, truncated


def summarize_bucket(bucket):
    cleaned = {
        "console": dedupe_rejection_console(bucket["console"], bucket["pageErrors"]),
        "pageErrors": bucket["pageErrors"],
        "dialogs": bucket["dialogs"],
    }
    result, truncated = {}, {}
    for key, items in cleaned.items():
        result[key], omitted = cap_list(items)
        if omitted:
            truncated[key] = omitted
    result["network"], network_truncated = summarize_network(bucket["network"])
    truncated.update(network_truncated)
    if truncated:
        result["truncated"] = truncated
    return result


def summarize_dom(dom):
    broken, broken_omitted = cap_list(dom.get("brokenImages", []))
    overflowing, overflow_omitted = cap_list(dom.get("overflowing", []))
    summary = {
        "title": dom.get("title", ""),
        "documentHeight": dom.get("documentHeight", 0),
        "documentWidth": dom.get("documentWidth", 0),
        "innerTextLength": dom.get("innerTextLength", 0),
        "visiblePointRatio": dom.get("visiblePointRatio", 0),
        "elementCount": dom.get("elementCount", 0),
        "brokenImages": broken,
        "overflowing": overflowing,
    }
    omitted = {}
    if broken_omitted:
        omitted["brokenImages"] = broken_omitted
    if overflow_omitted:
        omitted["overflowing"] = overflow_omitted
    if omitted:
        summary["truncated"] = omitted
    return summary


def export_entry_count(descriptor):
    """没有协议和空清单都记 0。要区分这两种情况时看 runtime.notes：
    只有"声明了协议但返回空数组"才会留下一条 note。"""
    return len(descriptor.get("entries") or [])


def artifact_exists(path):
    """Only publish artifacts that exist as non-empty regular files."""
    try:
        target = Path(path)
        return target.is_file() and target.stat().st_size > 0
    except (OSError, TypeError, ValueError):
        return False


def export_integrity_error(export, require_entry_artifacts=False):
    """Return the first reason an export is incomplete, or None when it is coherent."""
    if not export.get("defined"):
        return export.get("error") or "export protocol is not defined"
    if export.get("error"):
        return str(export["error"])
    entries = list(export.get("entries") or [])
    selected_count = int(export.get("selectedEntryCount", len(entries)) or 0)
    if len(entries) != selected_count:
        return f"captured {len(entries)} of {selected_count} selected export entries"
    skipped = list(export.get("skipped") or [])
    if skipped:
        return f"{len(skipped)} selected export entry(s) were skipped"
    for entry in entries:
        label = str(entry.get("label") or entry.get("index"))
        if entry.get("error"):
            return f"export entry failed: {label}: {entry['error']}"
        if require_entry_artifacts:
            shots = list(entry.get("screenshots") or [])
            valid = [shot for shot in shots if artifact_exists(shot.get("path"))]
            if len(valid) != len(shots) or not valid:
                return f"export entry has no complete screenshot: {label}"
    return None


@contextlib.contextmanager
def atomic_output_path(target):
    """Yield a sibling temporary path and publish it with os.replace on success."""
    target = Path(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, raw = tempfile.mkstemp(
        prefix=f".{target.stem}-", suffix=target.suffix or ".tmp", dir=str(target.parent))
    os.close(fd)
    temporary = Path(raw)
    try:
        yield temporary
        if not artifact_exists(temporary):
            raise RuntimeError(f"generated artifact is empty: {temporary}")
        os.replace(temporary, target)
    finally:
        try:
            temporary.unlink()
        except FileNotFoundError:
            pass


def write_zip(paths, target):
    import zipfile

    # 产物是已压缩的图片（PNG/JPEG），再 DEFLATE 没有收益却要花几秒 CPU
    # （23MB PNG 实测 ~5s）。用 STORED 仅打包不压缩，快且产物几乎不变大。
    with atomic_output_path(target) as temporary:
        with zipfile.ZipFile(temporary, "w", zipfile.ZIP_STORED) as archive:
            for path in paths:
                archive.write(path, arcname=Path(path).name)


def publish_file(source, target):
    """Copy a completed local artifact into its final location atomically."""
    with atomic_output_path(target) as temporary:
        shutil.copyfile(source, temporary)


def write_pdf(paths, target, dsf):
    """一张图一页，顺序即导出清单顺序。

    Pillow 按 72 DPI 换算物理尺寸，deviceScaleFactor 放大的图会得到成倍变大的
    页面。这里让 DPI 跟着 dsf 走，2 倍图仍然印成 1 倍图的尺寸，只是更清晰。
    """
    from PIL import Image

    if not paths:
        raise ValueError("no images to write into PDF")
    # 一次只解码一页。20 张 1080p@2x 图片若全部转 RGB 常驻会占约 475 MiB，
    # 低配沙箱容易触发 renderer/进程 OOM；逐页临时 PDF 后再合并，峰值接近单页。
    target = Path(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    # Individual page PDFs can be large and are never deliverables. Keep them on the
    # sandbox-local filesystem even when `target.parent` is a mounted TOS directory.
    with tempfile.TemporaryDirectory(prefix="capture-pdf-pages-") as temp_dir:
        parts = []
        for index, path in enumerate(paths):
            part = Path(temp_dir) / f"{index + 1:04d}.pdf"
            with Image.open(path) as source:
                page = source.convert("RGB")
                try:
                    page.save(part, "PDF", resolution=72.0 * max(1.0, dsf))
                finally:
                    page.close()
            parts.append(part)
        merge_pdf(parts, target)


def overview_columns(count):
    """单张总览的列数：最多 2，且不超过本张实际格数。"""
    return max(1, min(OVERVIEW_MAX_COLS, count))


def overview_scale(cell_w, cell_h, rows):
    """只缩小、不放大：让 rows 行格子加缝后高度不超过 OVERVIEW_MAX_PX。

    read_file 对更高的图会整张等比缩小，所以这里先把高度卡死，换每格更大的有效像素。
    """
    rows = max(1, rows)
    budget = OVERVIEW_MAX_PX - OVERVIEW_GAP_PX * (rows + 1)
    if budget < 1 or cell_h < 1:
        return 1.0
    return min(1.0, budget / (rows * cell_h))


def write_overview(paths, out_dir, stem):
    """把散图拼成宫格总览图，行优先，返回 (sheets, notes)。

    最多 2 行 × 2 列，按导出顺序切张；高度压在 read_file 的 1536 上限内，避免拼完
    再被管道缩糊。这是给模型看的辅助图，不是交付物。
    """
    try:
        from PIL import Image
    except ImportError:
        return [], ["Pillow unavailable, overview skipped"]
    try:
        # 不在这里 convert：那会把每张图整幅解码再整幅转一遍色，而它们马上就要被缩。
        # Image.open 只读文件头，真正的解码推迟到 resize 时，按缩小后的尺寸算。
        tiles = [Image.open(path) for path in paths]
        cell_w = max(tile.width for tile in tiles)
        cell_h = max(tile.height for tile in tiles)
        per_sheet = OVERVIEW_MAX_ROWS * OVERVIEW_MAX_COLS
        # 最密的一张会铺满 2 行（超过 2 张时）；整批共用一个 scale，各张总览尺寸才一致。
        worst_rows = OVERVIEW_MAX_ROWS if len(tiles) > OVERVIEW_MAX_COLS else 1
        scale = overview_scale(cell_w, cell_h, worst_rows)
        tile_w = max(1, int(cell_w * scale))
        tile_h = max(1, int(cell_h * scale))
        groups = [tiles[start:start + per_sheet] for start in range(0, len(tiles), per_sheet)]
        sheets = []
        for index, group in enumerate(groups):
            columns = overview_columns(len(group))
            rows = max(1, math.ceil(len(group) / columns))
            suffix = "" if len(groups) == 1 else f".{index + 1}"
            target = out_dir / f"{stem}.overview{suffix}.png"
            render_overview_sheet(Image, group, columns, (tile_w, tile_h), scale, target)
            first = index * per_sheet + 1
            sheets.append({"path": display_path(target), "columns": columns, "rows": rows,
                           "entryRange": [first, first + len(group) - 1]})
        return sheets, []
    except Exception as exc:  # noqa: BLE001 - 总览图是锦上添花，失败不影响主流程
        return [], [f"overview generation failed: {str(exc).splitlines()[0]}"]


def render_overview_sheet(Image, tiles, columns, cell, scale, target):
    """尺寸不一的图按最大格对齐居中，格与格之间留缝，边界才不会糊成一片。

    总览图已经按高度预算缩过，双线性配合 reducing_gap 足够；压缩级别调低是因为
    它是辅助图，不是交付物，多花的字节还不如省下的时间值钱。
    """
    resample = getattr(Image, "Resampling", Image).BILINEAR
    tile_w, tile_h = cell
    rows = math.ceil(len(tiles) / columns)
    sheet = Image.new("RGB", (columns * tile_w + OVERVIEW_GAP_PX * (columns + 1),
                              rows * tile_h + OVERVIEW_GAP_PX * (rows + 1)), OVERVIEW_BG)
    for index, tile in enumerate(tiles):
        row, col = divmod(index, columns)
        resized = tile.resize((max(1, int(tile.width * scale)),
                               max(1, int(tile.height * scale))),
                              resample, reducing_gap=2.0).convert("RGB")
        x = OVERVIEW_GAP_PX + col * (tile_w + OVERVIEW_GAP_PX) + (tile_w - resized.width) // 2
        y = OVERVIEW_GAP_PX + row * (tile_h + OVERVIEW_GAP_PX) + (tile_h - resized.height) // 2
        sheet.paste(resized, (x, y))
    sheet.save(target, compress_level=3)


def merge_pdf(paths, target):
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    with contextlib.ExitStack() as stack:
        for path in paths:
            stream = stack.enter_context(open(path, "rb"))
            reader = PdfReader(stream)
            for page in reader.pages:
                writer.add_page(page)
        with atomic_output_path(target) as temporary:
            with open(temporary, "wb") as output:
                writer.write(output)


def safe_file_stem(value):
    return bounded_file_stem(value, fallback="page", max_bytes=100)


def discard_files(paths):
    failures = []
    for path in paths:
        try:
            Path(path).unlink()
        except FileNotFoundError:
            continue
        except OSError as exc:
            failures.append(f"{path}: {exc}")
    return failures


def rmdir_if_empty(directory):
    try:
        directory.rmdir()
    except OSError:  # 目录非空或不存在，都不该影响主流程
        pass


def next_step_hint(shots, package, overview=(), keep_loose_images=False):
    """把"去看图"写进 stdout 而不是只写在 SKILL.md 里。

    调用方一定会读这份 JSON，却不一定读得到文档里那节；而全空的错误数组本身
    就很像一份"已经验完"的结论，读完就交付是最容易发生的失败。指令跟着数据走，
    才落在它真正会被读到的位置。

    这里点名 read_file 并给出确切张数："去看图"不是一个能被执行的动作，模型得自己
    补上"看图用哪个工具"这一跳，而它恰好会漏。"""
    if package and package.get("error"):
        return (f"Packaging failed ({package['error']}), so the deliverable was not produced. "
                "The loose images listed in `screenshots` are what actually exists.")
    if package:
        loose = ("The loose images were kept for debug inspection. " if keep_loose_images else
                 "The loose images were removed. ")
        return (f"{package['entryCount']} export entry(s) packaged into {package['path']}. "
                f"That file is the deliverable; {loose}"
                "Run this command without --deliver when you need images to inspect.")
    if not shots:
        return ("No screenshot was produced, so nothing here describes how the page looks. "
                "Fix the capture before judging the design.")
    scan = ("Look for breakage, not for design quality: content escaping its container, "
            "elements colliding or spaced against the page's own rhythm, text running past "
            "its box or cut off mid-sentence, empty slots where an icon or image belongs.")
    if overview:
        return (f"{len(shots)} screenshot(s) written, plus {len(overview)} overview sheet(s) "
                f"under `overview`, tiled in export order. read_file them ONE AT A TIME — not "
                "in parallel, not several in a turn: open one sheet, state a verdict for each "
                "page on it (\"page 7: clean\" counts), then open the next. Four pages at a "
                f"time is the point; {len(overview)} sheets in one turn is twenty pages you "
                f"will summarise instead of read. {scan} Each sheet tiles at most 2x2 and "
                "stays under the height read_file would shrink, so a tile is already the "
                "full-size image — open a path from `screenshots` only when a tile actually "
                "leaves you unsure, not as a second pass. Looking is not optional and nobody "
                "needs to ask you for it. The rest of this JSON only reports whether the page "
                "crashed.")
    return (f"{len(shots)} screenshot(s) written. read_file them one at a time, stating what "
            f"you found in each before opening the next. {scan} Looking is not optional and "
            "nobody needs to ask you for it. The rest of this JSON only reports whether the "
            "page crashed — it says nothing about what it looks like.")


def capture_succeeded(result):
    """退出码只表示抓取有没有跑起来，不表示页面合不合格。
    需要封面的调用方判 meta.cover 是否为 null，不要读退出码。"""
    if result["command"] == "export":
        export = result.get("export") or {}
        if (result.get("target") or {}).get("deliver", True):
            return deliver_export_succeeded(export)
        # 验证跑：空清单是合法答案（页面声明没有可导出物），只有协议本身不可用才算失败；
        # 个别条目出错写在条目里，留给看图那一步判断。
        return bool(export.get("defined")) and "error" not in export
    if result["command"] == "meta":
        return bool(result["meta"]["cover"])
    return bool(result["states"])


def deliver_export_succeeded(export):
    """交付物要么完整要么判负：缺一页的包交到用户手里，比一次报错难发现得多。"""
    package = export.get("package")
    if (package or {}).get("error"):
        return False
    if export_integrity_error(export):
        return False
    entries = list(export.get("entries") or [])
    if not entries:
        return True
    if package:
        return artifact_exists(package.get("path"))
    return all(
        entry.get("screenshots")
        and all(artifact_exists(shot.get("path")) for shot in entry["screenshots"])
        for entry in entries)


def fail(message):
    """stdout 保持和成功时一致的形状，调用方不用兼容两种 JSON。"""
    print(json.dumps({"schemaVersion": SCHEMA_VERSION, "command": None,
                      "meta": {"type": None, "title": "", "cover": None,
                               "coverWidth": 0, "coverHeight": 0, "exportCount": 0},
                      "screenshots": [], "nextStep": next_step_hint([], None),
                      "fatal": message}, ensure_ascii=False, indent=2))
    log(f"fatal: {message}")
    return 1


def warm_fail(message):
    """warm 的 stdout 也保持单一形状，启动脚本不用兼容两种 JSON。"""
    print(json.dumps({"schemaVersion": SCHEMA_VERSION, "command": "warm",
                      "warm": {"ok": False, "warmed": 0, "skipped": 0, "brokenFixtures": 0,
                               "failedLocal": 0, "failedRemote": 0,
                               "externalResources": 0, "cachedResources": 0, "pages": []},
                      "runtime": {"elapsedMs": 0, "budgetExceeded": False,
                                  "browserProfile": "none", "launchMs": 0, "notes": []},
                      "nextStep": "Warm-up did not run; the next capture pays the full cold cost.",
                      "fatal": message}, ensure_ascii=False, indent=2))
    sys.stdout.flush()
    log(f"fatal: {message}")
    return 1


async def warm_main(args):
    try:
        warmer = Warmer(args)
    except Exception as exc:  # noqa: BLE001
        return warm_fail(f"invalid arguments: {exc}")
    pages = warmer.collect()
    log(f"command=warm pages={len(pages)} budget={warmer.budget_ms}ms")
    if pages:
        try:
            from playwright.async_api import async_playwright
        except ImportError as exc:
            return warm_fail(f"playwright unavailable: {exc}")
        try:
            async with async_playwright() as playwright:
                await warmer.run(playwright, pages)
        except Exception as exc:  # noqa: BLE001 - 预热失败只该拖慢后续，不该中断启动
            warmer.fatal = str(exc).splitlines()[0] if str(exc) else repr(exc)
            warmer.notes.append(f"aborted: {warmer.fatal}")
            log(f"aborted: {warmer.fatal}")
    result = warmer.build_result()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.stdout.flush()
    log(f"warm done in {result['runtime']['elapsedMs']}ms, {result['warm']['warmed']} page(s), "
        f"profile={result['runtime']['browserProfile']}, "
        f"cached={result['warm']['cachedResources']}/{result['warm']['externalResources']}")
    return 0 if result["warm"]["ok"] else 1


async def run(capturer):
    from playwright.async_api import async_playwright

    async with async_playwright() as playwright:
        session = capturer.start_session(playwright)
        try:
            await capturer.run_all()
            await capturer.recorder.drain_diagnostics()
        finally:
            await session.close()


async def main():
    try:
        args = parse_args()
    except Exception as exc:  # noqa: BLE001
        return fail(f"invalid arguments: {exc}")
    if args.command == "warm":
        return await warm_main(args)
    try:
        capturer = Capturer(args)
    except Exception as exc:  # noqa: BLE001
        return fail(f"invalid arguments: {exc}")

    log(f"command={args.command} cwd={capturer.root} entry={args.entry} "
        f"viewport={args.viewport} states={len(capturer.states)}")
    try:
        capturer.resolve_target()
    except Exception as exc:  # noqa: BLE001
        return fail(str(exc))
    log(f"output: {display_path(capturer.out_dir)}")

    try:
        await run(capturer)
    except ImportError as exc:
        return fail(f"playwright unavailable: {exc}")
    except Exception as exc:  # noqa: BLE001
        first_line = str(exc).splitlines()[0] if str(exc) else repr(exc)
        capturer.notes.append(f"aborted: {first_line}")
        log(f"aborted: {first_line}")
    finally:
        if capturer.server:
            capturer.server.close()

    result = capturer.build_result()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    log(f"done in {result['runtime']['elapsedMs']}ms, "
        f"{len(capturer.produced_screenshots())} shot(s), cover={result['meta']['cover']}")
    return 0 if capture_succeeded(result) else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
