(selector) => {
  // 按 CSS 的绘制顺序把导出页拆成一串图层：能用 PPTX 原生对象表达的（形状、图片、文本框）
  // 给出几何和样式，表达不了的标成快照，由 Python 在它所在的层级截图补上。
  // 调用方随后通过 window.__ccPptx 逐层隐藏、截快照、最后恢复页面。
  if (window.__ccPptx) { try { window.__ccPptx.restore(); } catch (e) { /* 上一页残留 */ } }
  const root = document.querySelector(selector);
  if (!root) return { error: 'selector matched no element' };
  root.scrollIntoView({ block: 'start', inline: 'start' });
  const rootRect = root.getBoundingClientRect();
  const W = root.offsetWidth || rootRect.width;
  const H = root.offsetHeight || rootRect.height;
  const rootScale = W ? rootRect.width / W : 1;
  const TOL = 1.5;
  const MAX_ITEMS = 800;
  const MAX_CHARS = 20000;
  const ISO_MARGIN = 40;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const counts = {};
  const tally = (key) => { counts[key] = (counts[key] || 0) + 1; };

  const styles = new Map();
  const cs = (el) => {
    let s = styles.get(el);
    if (!s) { s = getComputedStyle(el); styles.set(el, s); }
    return s;
  };
  // 计算样式里的颜色不一定是 rgb()：Tailwind v4 给的是 oklch()。画一个像素再读回来，
  // 任何写法都落成 sRGB，和浏览器实际画出来的一致。
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const colorMemo = new Map();
  const parseColor = (text) => {
    if (!text) return null;
    if (colorMemo.has(text)) return colorMemo.get(text);
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = '#000';
    pixel.fillStyle = text;
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
    const out = { r, g, b, a: a / 255 };
    colorMemo.set(text, out);
    return out;
  };
  const hex = (c) => [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v)))
    .toString(16).padStart(2, '0')).join('').toUpperCase();
  const r2 = (v) => +(+v).toFixed(2);
  const rel = (r) => ({
    x: r2((r.left - rootRect.left) / rootScale), y: r2((r.top - rootRect.top) / rootScale),
    w: r2(r.width / rootScale), h: r2(r.height / rootScale),
  });
  const box = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });
  const intersect = (a, b) => {
    if (!a || !b) return null;
    const out = box(Math.max(a.left, b.left), Math.max(a.top, b.top), Math.min(a.right, b.right), Math.min(a.bottom, b.bottom));
    return out.width > 0.5 && out.height > 0.5 ? out : null;
  };
  const inside = (a, b) => a.left >= b.left - TOL && a.top >= b.top - TOL
    && a.right <= b.right + TOL && a.bottom <= b.bottom + TOL;
  const expand = (r, m) => box(r.left - m, r.top - m, r.right + m, r.bottom + m);
  const unionRect = (rects) => {
    const list = [...rects].filter((r) => r.width > 0 && r.height > 0);
    if (!list.length) return null;
    return box(Math.min(...list.map((r) => r.left)), Math.min(...list.map((r) => r.top)),
      Math.max(...list.map((r) => r.right)), Math.max(...list.map((r) => r.bottom)));
  };
  const liveRoot = () => root.getBoundingClientRect();
  const splitTop = (text) => {
    const out = [];
    let depth = 0, start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) { out.push(text.slice(start, i).trim()); start = i + 1; }
    }
    out.push(text.slice(start).trim());
    return out.filter(Boolean);
  };
  const COLOR_HEAD = /^((?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\)|#[0-9a-f]{3,8}|[a-z]+)\s*/i;
  const scaleOf = (el, r) => (el.offsetWidth && r.width ? r.width / el.offsetWidth : 1);

  // 行内元素归到最近的块级祖先：一个块级元素就是 PPTX 里的一个文本框。
  const isInline = (el) => {
    const d = cs(el).display;
    return d === 'inline' || d === 'contents' || d.startsWith('ruby');
  };
  const blockOf = (el) => {
    while (el !== root && el.parentElement && isInline(el)) el = el.parentElement;
    return el;
  };
  const ATOMIC_DISPLAY = /^inline-(block|flex|grid|table)$/;
  const REPLACED = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'TEXTAREA', 'SELECT', 'PROGRESS', 'METER']);
  // 内容在 shadow DOM 里的（iconify-icon 之类的 Web Component）遍历不到，只能整体当一张图；
  // 不当成对象的话它会留在底图里，被上层的形状盖住。
  const isReplaced = (el) => REPLACED.has(el.tagName.toUpperCase())
    || (el.namespaceURI === SVG_NS && el.tagName.toLowerCase() === 'svg')
    || !!el.shadowRoot || (el.tagName.includes('-') && !el.childNodes.length);

  const alphaMemo = new Map();
  const alphaOf = (el) => {
    if (!el || el === root) return 1;
    if (alphaMemo.has(el)) return alphaMemo.get(el);
    const v = parseFloat(cs(el).opacity || '1') * alphaOf(el.parentElement);
    alphaMemo.set(el, v);
    return v;
  };

  // CSS 四角会在相邻半径之和超过边长时整体收缩；保留横纵半径，供图片自定义几何裁剪。
  const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];
  const cornerRadii = (el, r) => {
    const s = cs(el);
    const scale = scaleOf(el, r);
    const bw = el.offsetWidth || r.width / scale, bh = el.offsetHeight || r.height / scale;
    const conv = (v, base) => (v.endsWith('%') ? parseFloat(v) / 100 * base : parseFloat(v) || 0);
    const raw = CORNERS.map((k) => {
      const parts = (s[k] || '0px').split(/\s+/);
      return [conv(parts[0], bw) * scale, conv(parts[1] || parts[0], bh) * scale];
    });
    // CSS：同一条边上两个圆角之和超过边长时，四个角按最紧那条边的比例一起缩小。
    // 所以 9999px 在横条上缩成两端半圆的胶囊，只有 50% 这种横纵分别撑满的才是椭圆。
    const [tl, tr, br, bl] = raw;
    const f = Math.min(1, ...[r.width / (tl[0] + tr[0]), r.width / (bl[0] + br[0]),
      r.height / (tl[1] + bl[1]), r.height / (tr[1] + br[1])].filter(Number.isFinite));
    return raw.map(([rx, ry]) => [rx * f, ry * f]);
  };
  // 圆角：0 = 无，数字 = 四角一致的圆角半径，'ellipse' = 50% 画出的椭圆，-1 = 四角不一致。
  const radiusOf = (el, r) => {
    const norm = cornerRadii(el, r);
    if (norm.every(([rx, ry]) => rx < 0.5 && ry < 0.5)) return 0;
    if (Math.abs(r.width - r.height) > 1
        && norm.every(([rx, ry]) => rx >= r.width / 2 - 0.5 && ry >= r.height / 2 - 0.5)) return 'ellipse';
    const [a, b] = norm[0];
    if (Math.abs(a - b) < 0.5 && norm.every(([rx, ry]) => Math.abs(rx - a) < 0.5 && Math.abs(ry - b) < 0.5)) return a;
    return -1;
  };
  const exportCorners = (corners) => corners
    ? corners.map(([rx, ry]) => [r2(rx / rootScale), r2(ry / rootScale)]) : null;
  // 裁剪链：祖先里所有 overflow 不是 visible 的盒子的交集，外加圆角裁剪盒。
  // radius=-1 表示四角不一致；同时保留 corners，图片可用 PowerPoint 自定义几何裁剪。
  const clipMemo = new Map();
  const clipFor = (container) => {
    if (!container) return { rect: null, radius: 0, radiusRect: null, corners: null };
    if (clipMemo.has(container)) return clipMemo.get(container);
    let out = container === root || !container.parentElement
      ? { rect: null, radius: 0, radiusRect: null, corners: null } : clipFor(container.parentElement);
    const s = cs(container);
    if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || /paint|strict|content/.test(s.contain || '')) {
      // overflow 裁在内边距盒上，圆角也跟着缩成内圆角（外半径减边框宽）。
      const outer = container.getBoundingClientRect();
      const scale = scaleOf(container, outer);
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((side) => (parseFloat(s[`border${side}Width`]) || 0) * scale);
      const r = box(outer.left + bw[3], outer.top + bw[0], outer.right - bw[1], outer.bottom - bw[2]);
      const rect = out.rect ? (intersect(out.rect, r) || box(r.left, r.top, r.left, r.top)) : r;
      const rad = radiusOf(container, outer);
      const innerCorners = cornerRadii(container, outer).map(([rx, ry], index) => {
        const xBorder = index === 0 || index === 3 ? bw[3] : bw[1];
        const yBorder = index < 2 ? bw[0] : bw[2];
        return [Math.max(0, rx - xBorder), Math.max(0, ry - yBorder)];
      });
      const inner = rad > 0 ? Math.max(0, rad - Math.max(...bw))
        : rad === 'ellipse' ? Math.min(r.width, r.height) / 2 : rad === -1 ? -1 : 0;
      const complex = out.radius === -1 || inner === -1;
      const keepOuter = out.radius === -1 && inner !== -1 && out.radiusRect && inside(out.radiusRect, r);
      const corners = inner === -1 && out.radius !== -1 ? innerCorners : keepOuter ? out.corners : null;
      out = { rect, radius: complex ? -1 : inner > 0 ? inner : out.radius,
        radiusRect: inner === -1 || inner > 0 ? r : out.radiusRect, corners };
    }
    clipMemo.set(container, out);
    return out;
  };
  const touchesCorners = (r, rr, rad) => {
    if (!rr || !rad) return false;
    const hitX = [r.left < rr.left + rad, r.right > rr.right - rad];
    const hitY = [r.top < rr.top + rad, r.bottom > rr.bottom - rad];
    return (hitX[0] || hitX[1]) && (hitY[0] || hitY[1]);
  };

  // ── 隐藏与标记：全部记账，restore 时原样倒回去 ─────────────────────────
  const touched = [];
  const setImportant = (el, prop, value) => {
    touched.push([el, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
    el.style.setProperty(prop, value, 'important');
  };
  const marks = [];
  const mark = (el, attr, value, list = marks) => { el.setAttribute(attr, value); list.push([el, attr]); };
  const hideSheet = document.createElement('style');
  hideSheet.setAttribute('data-cc-pptx', 'hide');
  document.head.appendChild(hideSheet);
  const hideRules = [];
  const hideBox = (el, parts) => {
    if (parts.color) setImportant(el, 'background-color', 'transparent');
    if (parts.image) setImportant(el, 'background-image', 'none');
    if (parts.border) {
      setImportant(el, 'border-color', 'transparent');
      setImportant(el, 'border-image-source', 'none');
    }
    if (parts.shadow) setImportant(el, 'box-shadow', 'none');
    if (parts.outline) setImportant(el, 'outline-color', 'transparent');
    if (parts.backdrop) {
      setImportant(el, 'backdrop-filter', 'none');
      setImportant(el, '-webkit-backdrop-filter', 'none');
    }
  };
  const ALL_BOX = { color: true, image: true, border: true, shadow: true, outline: true, backdrop: true };
  const isBgText = (s) => s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text';
  // 只藏字形：-webkit-text-fill-color 不影响 currentColor，图标描边和边框不会跟着消失。
  const hideText = (owners) => {
    for (const o of owners) {
      setImportant(o, '-webkit-text-fill-color', 'transparent');
      setImportant(o, 'text-shadow', 'none');
      setImportant(o, '-webkit-text-stroke-width', '0px');
      setImportant(o, 'text-decoration-color', 'transparent');
      setImportant(o, 'text-emphasis-color', 'transparent');
      if (isBgText(cs(o))) setImportant(o, 'background-image', 'none');
    }
  };

  const items = [];
  const push = (pub, hide, extra = {}) => {
    if (items.length >= MAX_ITEMS) { tally('budget'); return false; }
    items.push({ pub, hide, ...extra });
    return true;
  };

  // ── 样式解析 ────────────────────────────────────────────────────────────
  const shadowLayers = (text, scale) => (text && text !== 'none' ? splitTop(text) : []).map((layer) => {
    const inset = /\binset\b/.test(layer);
    const body = layer.replace(/\binset\b/, '').trim();
    const m = /^-?[\d.]/.test(body) ? null : COLOR_HEAD.exec(body);
    const color = parseColor(m ? m[1] : 'rgba(0,0,0,1)');
    const nums = (body.slice(m ? m[0].length : 0).match(/-?[\d.]+px/g) || []).map((v) => parseFloat(v) * scale);
    const [x = 0, y = 0, blur = 0, spread = 0] = nums;
    return { inset, x, y, blur, spread, color };
  }).filter((l) => l.color && l.color.a > 0.01 && (l.blur > 0 || l.spread !== 0 || l.x || l.y));

  const sideInfo = (s, scale) => ['Top', 'Right', 'Bottom', 'Left'].map((side) => {
    const style = s[`border${side}Style`];
    const width = style === 'none' || style === 'hidden' ? 0 : parseFloat(s[`border${side}Width`]) * scale;
    const color = parseColor(s[`border${side}Color`]);
    return { side, style, width, color, visible: width > 0.1 && color && color.a > 0.01 };
  });

  // getBoundingClientRect 不包含 CSS filter 画到盒子外面的像素。独立截图如果仍只留固定
  // ISO_MARGIN，blur(120px) 这类氛围光会在截图边缘被硬切成矩形。PowerPoint 对极低
  // alpha 比浏览器更敏感，保留到 4σ 才能让图片边缘真正透明；drop-shadow 再把偏移算
  // 进去。检查整棵子树，是因为 groupOpacity 等效果
  // 会把带 filter 的后代连同父级一起截图，不会再单独遍历到后代。
  const filterOutset = (el) => {
    let outset = ISO_MARGIN;
    for (const node of [el, ...el.querySelectorAll('*')].slice(0, 500)) {
      const filter = cs(node).filter || '';
      for (const match of filter.matchAll(/blur\(\s*([\d.]+)px\s*\)/gi)) {
        outset = Math.max(outset, parseFloat(match[1]) * 4 * rootScale);
      }
      for (const match of filter.matchAll(/drop-shadow\(([^)]*(?:\([^)]*\)[^)]*)*)\)/gi)) {
        const nums = (match[1].match(/-?[\d.]+px/g) || []).map((v) => parseFloat(v));
        const [x = 0, y = 0, blur = 0] = nums;
        outset = Math.max(outset, (Math.max(Math.abs(x), Math.abs(y)) + blur * 4) * rootScale);
      }
    }
    return outset;
  };

  // linear-gradient → { angle（CSS 角度，0 朝上顺时针）, stops }。解析不了的返回 null，由调用方截图。
  const parseLinear = (text, w, h) => {
    const m = /^linear-gradient\(([\s\S]*)\)$/.exec(text.trim());
    if (!m) return null;
    const parts = splitTop(m[1]);
    let angle = 180;
    const dir = parts[0].replace(/\bin\s+[a-z-]+(\s+(longer|shorter|increasing|decreasing)\s+hue)?/i, '').trim().toLowerCase();
    if (dir === '' || /^to\s|(deg|turn|rad|grad)$/.test(dir)) {
      parts.shift();
      if (dir.startsWith('to ')) {
        const v = dir.slice(3).split(/\s+/);
        const hs = v.includes('left') ? -1 : v.includes('right') ? 1 : 0;
        const vs = v.includes('top') ? -1 : v.includes('bottom') ? 1 : 0;
        if (!vs) angle = hs > 0 ? 90 : 270;
        else if (!hs) angle = vs > 0 ? 180 : 0;
        else angle = Math.atan2(hs * h, -vs * w) * 180 / Math.PI;
      } else if (dir.endsWith('deg')) angle = parseFloat(dir);
      else if (dir.endsWith('turn')) angle = parseFloat(dir) * 360;
      else if (dir.endsWith('grad')) angle = parseFloat(dir) * 0.9;
      else if (dir.endsWith('rad')) angle = parseFloat(dir) * 180 / Math.PI;
    }
    angle = ((angle % 360) + 360) % 360;
    const rad = angle * Math.PI / 180;
    const length = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad)) || 1;
    const stops = [];
    for (const p of parts) {
      if (/^-?[\d.]/.test(p)) continue;  // 只有位置的是颜色提示，PPTX 没有对应物
      const cm = COLOR_HEAD.exec(p);
      if (!cm) return null;
      const color = parseColor(cm[1]);
      if (!color) return null;
      const pos = p.slice(cm[0].length).trim().split(/\s+/).filter(Boolean)
        .map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : v.endsWith('px') ? parseFloat(v) / length : NaN))
        .filter(Number.isFinite);
      if (!pos.length) stops.push({ color, pos: null });
      else for (const v of pos) stops.push({ color, pos: v });
    }
    if (stops.length < 2) return null;
    if (stops[0].pos == null) stops[0].pos = 0;
    if (stops[stops.length - 1].pos == null) stops[stops.length - 1].pos = 1;
    for (let i = 1; i < stops.length; i++) {
      if (stops[i].pos != null) continue;
      let j = i;
      while (stops[j].pos == null) j++;
      const a = stops[i - 1].pos, b = stops[j].pos;
      for (let k = i; k < j; k++) stops[k].pos = a + (b - a) * (k - i + 1) / (j - i + 1);
    }
    for (let i = 1; i < stops.length; i++) stops[i].pos = Math.max(stops[i].pos, stops[i - 1].pos);
    if (stops[0].pos < -0.001 || stops[stops.length - 1].pos > 1.001) return null;
    return { type: 'linear', angle: r2(angle), stops: stops.map(({ color, pos }) => (
      { pos: r2(Math.min(1, Math.max(0, pos))), color: hex(color), alpha: r2(color.a) })) };
  };

  // ── 快照类图层 ──────────────────────────────────────────────────────────
  // snap：不透明，在它的层级截图，底下已画好的内容一起进图——毛玻璃、混合模式靠这个才对。
  // iso：透明，只渲染它自己（其余元素全部 visibility:hidden），能单独拖动而不带走一块背景。
  const pushSnap = (reason, rectFn, hide, extra = {}) => {
    const r = rectFn();
    if (!r) return false;
    const added = push({ kind: 'snap', reason, rect: rel(r), ...extra }, hide, { rectFn });
    if (added) tally(reason);
    return added;
  };
  const subtreeRect = (el) => unionRect([el.getBoundingClientRect(),
    ...[...el.querySelectorAll('*')].slice(0, 500).map((n) => n.getBoundingClientRect())]);
  const pubRect = (pub) => box(
    rootRect.left + pub.x * rootScale, rootRect.top + pub.y * rootScale,
    rootRect.left + (pub.x + pub.w) * rootScale, rootRect.top + (pub.y + pub.h) * rootScale);
  // z:auto 的装饰层画在普通流文字之后时，会在 PowerPoint 中挡住原生文字的选择。
  // 把覆盖范围内已生成的文字提到装饰层之后：截图时 hideFrom 会先藏字，PPTX 中则由
  // 原生文字盖回去。调用方只对不承载交互、视觉上作为背景的图层使用。
  const liftEditableTextAboveLastLayer = (coverage) => {
    if (items.length < 2 || !coverage) return 0;
    const snap = items[items.length - 1];
    const kept = [], lifted = [];
    for (const item of items.slice(0, -1)) {
      const pub = item.pub || {};
      if (pub.kind === 'text' && pub.w > 0 && pub.h > 0 && intersect(pubRect(pub), coverage)) lifted.push(item);
      else kept.push(item);
    }
    if (!lifted.length) return 0;
    items.splice(0, items.length, ...kept, snap, ...lifted);
    return lifted.length;
  };
  const isoRoots = new Set();
  const pushIso = (el, reason) => {
    const margin = filterOutset(el);
    const rectFn = () => intersect(expand(subtreeRect(el) || el.getBoundingClientRect(), margin), liveRoot());
    const r = rectFn();
    if (!r) return;
    if (push({ kind: 'iso', reason, rect: rel(r) }, () => setImportant(el, 'opacity', '0'),
      { iso: { mode: 'tree', el }, rectFn })) {
      isoRoots.add(el);
      tally(reason);
    }
  };
  const pushTextIso = (owners, reason) => {
    const list = [...owners];
    const rectFn = () => {
      const u = unionRect(list.flatMap((o) => [...o.getClientRects()]));
      return u ? intersect(expand(u, 24), liveRoot()) : null;
    };
    const r = rectFn();
    if (!r) return;
    if (push({ kind: 'iso', reason, rect: rel(r) }, () => hideText(list),
      { iso: { mode: 'text', owners: list }, rectFn })) tally(reason);
  };
  let pseudoSeq = 0;
  const pseudoIds = new Map();
  const emitPseudo = (p) => {
    let id = pseudoIds.get(p.el);
    if (!id) { id = String(++pseudoSeq); pseudoIds.set(p.el, id); mark(p.el, 'data-cc-pp', id); }
    const rectFn = () => liveRoot();
    if (push({ kind: 'iso', reason: 'pseudo', rect: rel(liveRoot()) },
      () => hideRules.push(`[data-cc-pp="${id}"]${p.pe}{visibility:hidden!important}`),
      { iso: { mode: 'pseudo', el: p.el, pe: p.pe }, rectFn })) tally('pseudo');
  };
  const pseudoItems = (el) => ['::before', '::after'].map((pe) => {
    const ps = getComputedStyle(el, pe);
    if (!ps || ps.content === 'none' || ps.content === 'normal' || ps.display === 'none'
        || ps.visibility !== 'visible') return null;
    const text = ps.content !== '""' && ps.content !== "''";
    const bg = parseColor(ps.backgroundColor);
    const paint = (bg && bg.a > 0.01) || ps.backgroundImage !== 'none' || ps.boxShadow !== 'none'
      || ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(ps[`border${side}Width`]) > 0);
    return text || paint ? { el, pe, s: ps } : null;
  }).filter(Boolean);

  // 圆角卡片只有一条边有色（border-top: 4px 这类强调条）：PPTX 没有单边描边，拆成
  // 边框色的外层圆角矩形 + 背景色的内层圆角矩形，内层往有色那边让出边框宽度。
  // 外层在其余三边各缩进 1px 藏到内层下面，免得两个形状的抗锯齿边叠出一圈色边。
  const accentOk = (vis, radius, opaqueFill) => vis.length === 1 && vis[0].style === 'solid'
    && typeof radius === 'number' && radius > 0 && opaqueFill && vis[0].color.a > 0.99;
  const ACCENT_INSET = { Top: [0, 1, 0, -1], Bottom: [0, 0, 0, -1], Left: [1, 0, -1, 0], Right: [0, 0, -1, 0] };
  const emitAccent = (side, base, bg, shadow, shape) => {
    const t = side.width / rootScale;
    const keep = { Top: [1, 0, 1, 1], Bottom: [1, 1, 1, 0], Left: [0, 1, 1, 1], Right: [1, 1, 0, 1] }[side.side];
    const [l, tp, rt, bt] = keep;
    shape({ x: r2(base.x + l), y: r2(base.y + tp), w: r2(base.w - l - rt), h: r2(base.h - tp - bt),
      fill: { type: 'solid', color: hex(side.color), alpha: 1 }, shadow }, { shadow: true, border: true });
    const g = ACCENT_INSET[side.side].map((v) => v * t);
    shape({ x: r2(base.x + g[0]), y: r2(base.y + g[1]), w: r2(base.w + g[2]), h: r2(base.h + g[3]),
      fill: { type: 'solid', color: hex(bg), alpha: 1 } }, { color: true });
    tally('shape');
    tally('shape');
  };

  // ── 盒子：背景色、线性渐变、背景图、边框、外阴影 ─────────────────────────
  const emitBox = (el, inline) => {
    if (el === root || !(el instanceof HTMLElement)) return;
    const s = cs(el);
    if (s.visibility !== 'visible' || isBgText(s)) return;
    const bg = parseColor(s.backgroundColor);
    const hasColor = bg && bg.a > 0.01;
    const layers = s.backgroundImage && s.backgroundImage !== 'none' ? splitTop(s.backgroundImage) : [];
    const rects = inline ? [...el.getClientRects()].filter((r) => r.width > 0 && r.height > 0) : [el.getBoundingClientRect()];
    if (!rects.length) return;
    const r = inline && rects.length > 1 ? unionRect(rects) : rects[0];
    const scale = inline ? 1 : scaleOf(el, r);
    const sides = sideInfo(s, scale);
    const shadows = shadowLayers(s.boxShadow, scale);
    const outlineColor = parseColor(s.outlineColor);
    const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && outlineColor && outlineColor.a > 0.01;
    const backdrop = (s.backdropFilter && s.backdropFilter !== 'none') || (s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none');
    const anyBorder = sides.some((x) => x.visible);
    const borderImage = !!s.borderImageSource && s.borderImageSource !== 'none';
    if (!hasColor && !layers.length && !anyBorder && !shadows.length && !outline && !backdrop && !borderImage) return;
    if (r.width < 0.5 || r.height < 0.5) return;
    const white = hasColor && bg.a > 0.99 && bg.r > 248 && bg.g > 248 && bg.b > 248;
    const covers = (outer, inner) => inner.left <= outer.left + TOL && inner.top <= outer.top + TOL
      && inner.right >= outer.right - TOL && inner.bottom >= outer.bottom - TOL;
    const coveredByChild = white && !inline && !layers.length && !anyBorder && !shadows.length
      && [...el.children].some((child) => {
        const childStyle = cs(child);
        const childColor = parseColor(childStyle.backgroundColor);
        const childPaints = (childColor && childColor.a > 0.99)
          || (childStyle.backgroundImage && childStyle.backgroundImage !== 'none');
        return childPaints && parseFloat(childStyle.opacity || '1') > 0.99
          && covers(r, child.getBoundingClientRect());
      });
    // 某些导出根挂着默认白底，真正全幅背景却在直接子节点。子节点已完全覆盖时保留白形状
    // 只会在渐变/滤镜快照边缘漏出白缝；删掉它不改变浏览器的正常合成结果。
    if (coveredByChild) {
      tally('suppressedCoveredWhite');
      return;
    }
    const margin = shadows.reduce((m, l) => Math.max(m, Math.abs(l.x) + l.blur + Math.max(0, l.spread),
      Math.abs(l.y) + l.blur + Math.max(0, l.spread)), 0) + (outline ? parseFloat(s.outlineWidth) + Math.abs(parseFloat(s.outlineOffset) || 0) : 0);
    const radius = radiusOf(el, r);
    const alpha = r2(alphaOf(el));
    const outer = shadows.filter((l) => !l.inset);
    const nativeShadow = (l) => ({ color: hex(l.color), alpha: r2(l.color.a * alpha), x: r2(l.x / rootScale),
      y: r2(l.y / rootScale), blur: r2(l.blur / rootScale) });
    // 盒子自己的快照尽量只截边框盒、按圆角裁，外阴影改成原生阴影：快照的边缘落在盒子边上，
    // 不会在阴影区域留下一块不透明的方形底，换个渲染器下层合成有出入时也看不出接缝。
    // 纯扩散环（0 0 0 1px 这种）紧贴盒子，截图范围外扩环宽把它包进来；被祖先裁掉、描边
    // 这些画在盒子外面又转不成原生效果的，仍按带外扩的范围截。
    const ringOut = outer.filter((l) => !l.blur && !l.x && !l.y).reduce((m, l) => Math.max(m, l.spread), 0);
    const softOut = outer.filter((l) => l.blur || l.x || l.y);
    const tightOk = !inline && !outline && radius !== -1 && (radius !== 'ellipse' || !ringOut);
    const snap = (reason, tight = tightOk) => {
      const rectFn = () => {
        const live = inline ? unionRect(el.getClientRects()) : el.getBoundingClientRect();
        return live ? intersect(expand(live, tight ? ringOut : margin), liveRoot()) : null;
      };
      const added = pushSnap(reason, rectFn, () => hideBox(el, ALL_BOX),
        tight ? { tight: true, geom: radius === 'ellipse' ? 'ellipse' : radius > 0 ? 'roundRect' : 'rect',
          radius: radius > 0 ? r2((radius + ringOut) / rootScale) : 0,
          shadow: softOut.length ? nativeShadow(softOut[0]) : null } : {});
      if (added && reason === 'gradient') {
        const current = rectFn();
        const coverage = current ? current.width * current.height
          / Math.max(1, rootRect.width * rootRect.height) : 0;
        const lifted = liftEditableTextAboveLastLayer(coverage >= 0.8 ? liveRoot() : current);
        if (lifted) counts.gradientTextLifted = (counts.gradientTextLifted || 0) + lifted;
      }
      return added;
    };
    if (inline && rects.length > 1) {
      // 跨行高亮的每一行本来就是独立色块；整段截图会把文字一起烤进不透明图片，
      // 再压住后续生成的可编辑文本。纯色高亮按 rect 拆形状即可完整表达。
      if (hasColor && !layers.length && !anyBorder && !shadows.length && !outline && !backdrop && !borderImage) {
        for (const lineRect of rects) {
          push({ kind: 'shape', ...rel(lineRect), geom: radius > 0 ? 'roundRect' : 'rect',
            radius: radius > 0 ? r2(radius / rootScale) : 0,
            fill: { type: 'solid', color: hex(bg), alpha: r2(bg.a) },
            line: null, shadow: null, alpha }, () => hideBox(el, { color: true }));
          tally('shape');
        }
        return;
      }
      return snap('inlineBox');
    }
    if (backdrop) return snap('backdrop');
    if (outline) return snap('outline');
    if (borderImage) return snap('borderImage', false);
    // 背景只铺到内边距盒或内容盒时，形状按边框盒画会大一圈。
    if ((hasColor || layers.length) && /padding|content/.test(s.backgroundClip || '')) return snap('backgroundClip');
    const clip = clipFor(el.parentElement);
    if (radius === -1) {
      // 单纯的非对称圆角色块可用自定义几何原生表达；图片、阴影、边框和复杂祖先裁剪
      // 仍保留截图，避免扩大第二阶段已经验证过的裁剪边界。
      const safeClip = !clip.rect || (inside(r, clip.rect) && !clip.radius);
      if (hasColor && !layers.length && !anyBorder && !shadows.length && safeClip) {
        push({ kind: 'shape', ...rel(r), geom: 'customRoundRect',
          corners: exportCorners(cornerRadii(el, r)),
          fill: { type: 'solid', color: hex(bg), alpha: r2(bg.a) }, line: null, shadow: null, alpha },
        () => hideBox(el, { color: true }));
        tally('shape');
        return;
      }
      return snap('radius');
    }
    let geomRect = r;
    if (clip.rect) {
      if (!intersect(clip.rect, r)) return;
      if (!inside(r, clip.rect)) {
        if (radius || anyBorder || shadows.length || layers.length) return snap('clipped', false);
        geomRect = intersect(clip.rect, r);
      }
      if (clip.radius > 0 && touchesCorners(geomRect, clip.radiusRect, clip.radius)
          && !(radius && Math.abs(radius - clip.radius) < 1 && inside(clip.radiusRect, expand(geomRect, TOL)))) return snap('clipCorner', false);
    }
    // 多层背景自下而上拆开：照片上压一层渐变遮罩是最常见的写法，拆开后照片可以单独替换。
    // background-size 等属性按层逗号分隔，层数多于取值时循环取。
    const w = el.offsetWidth || r.width, h = el.offsetHeight || r.height;
    const sizes = splitTop(s.backgroundSize), positions = splitTop(s.backgroundPosition);
    const repeats = splitTop(s.backgroundRepeat);
    const paints = [];
    for (let i = layers.length - 1; i >= 0; i--) {
      const pick = (list) => list[i % list.length];
      if (layers[i].startsWith('linear-gradient(')) {
        if (!/^(auto|auto auto|100% 100%|cover)$/.test(pick(sizes))) return snap('gradient');
        const g = parseLinear(layers[i], w, h);
        if (!g) return snap('gradient');
        // DrawingML 和浏览器对大面积渐变的插值不同，PowerPoint 容易出现斜向色带；
        // 带透明色标的渐变还会在不同色彩空间里与底图合成，导致卡片明显偏亮。
        // 只回退渐变所在的背景层，前景文字仍保持可编辑。
        const large = r.width * r.height >= rootRect.width * rootRect.height * 0.5;
        const simpleFade = s.pointerEvents === 'none' && g.stops.length === 2
          && g.stops.some((stop) => stop.alpha <= 0.001)
          && g.stops.some((stop) => stop.alpha >= 0.999)
          && g.stops.every((stop, index) => Math.abs(stop.pos - index) < 0.001);
        if ((large || g.stops.some((stop) => stop.alpha < 0.999)) && !simpleFade) return snap('gradient');
        paints.push({ fill: g, liftText: simpleFade });
      } else if (/^url\(/.test(layers[i])) {
        paints.push({ url: layers[i].slice(4, -1).trim().replace(/^["']|["']$/g, ''),
          fit: { size: pick(sizes), position: pick(positions), repeat: pick(repeats) } });
      } else return snap('gradient');
    }
    const vis = sides.filter((x) => x.visible);
    let line = null, bars = [], accent = null;
    if (vis.length) {
      const first = vis[0];
      const same = vis.length === 4 && vis.every((x) => Math.abs(x.width - first.width) < 0.1 && x.style === first.style
        && hex(x.color) === hex(first.color) && Math.abs(x.color.a - first.color.a) < 0.01);
      if (same && /^(solid|dashed|dotted)$/.test(first.style)) {
        line = { w: r2(first.width / rootScale), color: hex(first.color), alpha: r2(first.color.a), dash: first.style };
      } else if (!radius && vis.every((x) => x.style === 'solid')) bars = vis;
      else if (accentOk(vis, radius, hasColor && bg.a > 0.99 && !paints.length)) accent = vis[0];
      else return snap('border');
    }
    const rings = shadows.filter((l) => !l.inset && !l.blur && !l.x && !l.y && l.spread > 0);
    const soft = shadows.filter((l) => !rings.includes(l));
    if (soft.some((l) => l.inset)) return snap('insetShadow');
    // 透明盒子的外阴影：PPTX 只会给描边投影，和 CSS 的整块投影不是一回事。
    if (soft.length && !hasColor && !paints.some((p) => p.fill)) return snap('shadow');
    const base = { ...rel(geomRect), geom: radius === 'ellipse' ? 'ellipse' : radius > 0 ? 'roundRect' : 'rect',
      radius: radius > 0 ? r2(radius / rootScale) : 0, alpha };
    const shadow = soft.length ? { color: hex(soft[0].color), alpha: r2(soft[0].color.a), x: r2(soft[0].x / rootScale),
      y: r2(soft[0].y / rootScale), blur: r2(soft[0].blur / rootScale) } : null;
    const shape = (extra, parts) => push({ kind: 'shape', ...base, fill: null, line: null, shadow: null, ...extra },
      () => hideBox(el, parts));
    for (const ring of rings) {
      const sp = ring.spread / rootScale;
      shape({ x: r2(base.x - sp / 2), y: r2(base.y - sp / 2), w: r2(base.w + sp), h: r2(base.h + sp),
        radius: base.radius ? r2(base.radius + sp / 2) : 0,
        line: { w: r2(sp), color: hex(ring.color), alpha: r2(ring.color.a), dash: 'solid' } }, { shadow: true });
      tally('ring');
    }
    if (accent) return emitAccent(accent, base, bg, shadow, shape);
    // 背景色在最底下，其上是各层背景图；阴影挂在最底层的形状上，边框挂在最顶层的形状上，
    // 顶层是图片时边框单独成一个形状，免得被图片盖住。
    const seq = [...(hasColor ? [{ fill: { type: 'solid', color: hex(bg), alpha: r2(bg.a) } }] : []), ...paints];
    const lastIsShape = seq.length > 0 && !!seq[seq.length - 1].fill;
    const bw = sides.map((x) => (x.visible ? x.width : 0));
    const pad = box(r.left + bw[3], r.top + bw[0], r.right - bw[1], r.bottom - bw[2]);
    seq.forEach((p, k) => {
      const first = k === 0, withLine = k === seq.length - 1 && !!line;
      if (p.fill) {
        const solid = p.fill.type === 'solid';
        shape({ fill: p.fill, shadow: first ? shadow : null, line: withLine ? line : null },
          { color: solid, image: !solid, shadow: first, border: withLine });
        tally('shape');
        if (p.liftText) {
          const lifted = liftEditableTextAboveLastLayer(r);
          if (lifted) counts.gradientTextLifted = (counts.gradientTextLifted || 0) + lifted;
        }
        return;
      }
      const missingBackground = el.getAttribute('data-cc-media-placeholder-bg');
      push({ kind: 'picture', source: missingBackground ? 'placeholder' : 'background',
        src: missingBackground || new URL(p.url, location.href).href, alt: '',
        box: rel(pad), paint: rel(r), clip: clip.rect ? rel(clip.rect) : null,
        clipRadius: clip.radius === -1 ? -1 : clip.radius > 0 ? r2(clip.radius / rootScale) : 0,
        clipRadiusRect: clip.radiusRect ? rel(clip.radiusRect) : null, fit: p.fit,
        clipCorners: clip.radius === -1 ? exportCorners(clip.corners) : null,
        radius: radius === -1 ? -1 : radius === 'ellipse' ? 'ellipse' : radius > 0 ? r2(radius / rootScale) : 0,
        radiusCorners: radius === -1 ? exportCorners(cornerRadii(el, r)) : null, alpha },
      () => hideBox(el, { image: true }), { rectFn: () => intersect(el.getBoundingClientRect(), liveRoot()) });
      tally('picture');
    });
    if (line && !lastIsShape) {
      shape({ line }, { border: true });
      tally('shape');
    }
    for (const bar of bars) {
      const t = bar.width / rootScale;
      const g = { Top: [base.x, base.y, base.w, t], Bottom: [base.x, base.y + base.h - t, base.w, t],
        Left: [base.x, base.y, t, base.h], Right: [base.x + base.w - t, base.y, t, base.h] }[bar.side];
      shape({ x: r2(g[0]), y: r2(g[1]), w: r2(g[2]), h: r2(g[3]), geom: 'rect', radius: 0,
        fill: { type: 'solid', color: hex(bar.color), alpha: r2(bar.color.a) } }, { border: true });
      tally('shape');
    }
  };

  // ── 图片 ────────────────────────────────────────────────────────────────
  const emitImg = (img) => {
    const s = cs(img);
    if (s.visibility !== 'visible') return;
    const r = img.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const placeholderSrc = img.getAttribute('data-cc-media-placeholder-src');
    const missing = !!placeholderSrc || !img.complete || !img.naturalWidth;
    if (missing) tally('brokenImage');
    const scale = scaleOf(img, r);
    const px = (k) => (parseFloat(s[k]) || 0) * scale;
    const content = box(r.left + px('borderLeftWidth') + px('paddingLeft'), r.top + px('borderTopWidth') + px('paddingTop'),
      r.right - px('borderRightWidth') - px('paddingRight'), r.bottom - px('borderBottomWidth') - px('paddingBottom'));
    const clip = clipFor(img.parentElement);
    const radius = radiusOf(img, r);
    push({ kind: 'picture', source: missing ? 'placeholder' : 'img',
      src: placeholderSrc || img.currentSrc || img.src, alt: img.alt || '',
      box: rel(content), paint: rel(content), clip: clip.rect ? rel(clip.rect) : null,
      clipRadius: clip.radius === -1 ? -1 : clip.radius > 0 ? r2(clip.radius / rootScale) : 0,
      clipRadiusRect: clip.radiusRect ? rel(clip.radiusRect) : null,
      clipCorners: clip.radius === -1 ? exportCorners(clip.corners) : null,
      fit: { objectFit: s.objectFit, position: s.objectPosition },
      intrinsic: { w: img.naturalWidth || content.w, h: img.naturalHeight || content.h },
      radius: radius === -1 ? -1 : radius === 'ellipse' ? 'ellipse' : radius > 0 ? r2(radius / rootScale) : 0,
      radiusCorners: radius === -1 ? exportCorners(cornerRadii(img, r)) : null,
      alpha: r2(alphaOf(img)) },
    () => setImportant(img, 'visibility', 'hidden'),
    { iso: { mode: 'tree', el: img }, rectFn: () => intersect(expand(img.getBoundingClientRect(), 2), liveRoot()) });
    tally('picture');
  };

  // 小型单色 SVG（主要是 Lucide 图标）可以安全地转成 DrawingML 自由形状。复杂插画、
  // 渐变、蒙版等仍走截图，避免为了可编辑性牺牲视觉正确性。
  const SVG_GEOMETRY = 'path,line,polyline,polygon,rect,circle,ellipse';
  const SVG_ALLOWED = new Set(['svg', 'g', 'path', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'title', 'desc']);
  const distanceToLine = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    if (!dx && !dy) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  const simplifyPoints = (points, tolerance = 0.18) => {
    if (points.length <= 2) return points;
    let max = 0, at = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const d = distanceToLine(points[i], points[0], points[points.length - 1]);
      if (d > max) { max = d; at = i; }
    }
    if (max <= tolerance) return [points[0], points[points.length - 1]];
    const left = simplifyPoints(points.slice(0, at + 1), tolerance);
    return [...left.slice(0, -1), ...simplifyPoints(points.slice(at), tolerance)];
  };
  const svgPieces = (node) => {
    if (node.tagName.toLowerCase() !== 'path') return { nodes: [node], cleanup: () => {} };
    const d = node.getAttribute('d') || '';
    const starts = [...d.matchAll(/[Mm]/g)].map((m) => m.index);
    if (starts.length < 2) return { nodes: [node], cleanup: () => {} };
    if (starts.slice(1).some((at) => d[at] === 'm')) return null;
    const nodes = starts.map((at, i) => {
      const clone = node.cloneNode(false);
      clone.removeAttribute('id');
      clone.setAttribute('d', d.slice(at, starts[i + 1] || d.length));
      node.parentNode.appendChild(clone);
      return clone;
    });
    return { nodes, cleanup: () => nodes.forEach((item) => item.remove()) };
  };
  const svgClosed = (node) => {
    const tag = node.tagName.toLowerCase();
    return /^(polygon|rect|circle|ellipse)$/.test(tag)
      || (tag === 'path' && /z\s*$/i.test(node.getAttribute('d') || ''));
  };
  const sampleSvgPiece = (node) => {
    const matrix = node.getScreenCTM();
    const length = node.getTotalLength();
    if (!matrix || !Number.isFinite(length) || length <= 0) return null;
    const scale = (Math.hypot(matrix.a, matrix.b) + Math.hypot(matrix.c, matrix.d)) / 2;
    const closed = svgClosed(node);
    const steps = Math.min(96, Math.max(closed ? 12 : 4, Math.ceil(length * scale / 1.5)));
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const p = node.getPointAtLength(length * i / steps);
      const q = new DOMPoint(p.x, p.y).matrixTransform(matrix);
      points.push({ x: q.x, y: q.y });
    }
    const simple = simplifyPoints(points);
    if (closed && simple.length > 2) simple.pop();
    return simple.length >= (closed ? 3 : 2) ? { closed, points: simple } : null;
  };
  const svgPaint = (node) => {
    const s = cs(node);
    if (s.display === 'none' || s.visibility !== 'visible') return { hidden: true };
    if ((s.filter && s.filter !== 'none') || (s.clipPath && s.clipPath !== 'none')
        || ((s.maskImage || s.webkitMaskImage || 'none') !== 'none')
        || (s.mixBlendMode && s.mixBlendMode !== 'normal')) return null;
    if (/url\(/.test(s.fill) || /url\(/.test(s.stroke) || s.fillRule === 'evenodd'
        || s.strokeDasharray !== 'none' || s.vectorEffect === 'non-scaling-stroke'
        || s.filter !== 'none' || s.mixBlendMode !== 'normal' || s.clipPath !== 'none'
        || (s.maskImage || s.webkitMaskImage || 'none') !== 'none') return null;
    const opacity = alphaOf(node);
    const fillColor = s.fill === 'none' ? null : parseColor(s.fill);
    const strokeColor = s.stroke === 'none' ? null : parseColor(s.stroke);
    const matrix = node.getScreenCTM();
    if (!matrix) return null;
    const sx = Math.hypot(matrix.a, matrix.b), sy = Math.hypot(matrix.c, matrix.d);
    // PowerPoint 的一条线不能横纵使用不同线宽；非等比拉伸的 SVG 保留截图更准确。
    if (Math.abs(sx - sy) / Math.max(sx, sy, 0.001) > 0.03) return null;
    const scale = (sx + sy) / 2 / rootScale;
    const fill = fillColor && fillColor.a > 0.001 ? {
      type: 'solid', color: hex(fillColor),
      alpha: r2(fillColor.a * (parseFloat(s.fillOpacity) || 0) * opacity),
    } : null;
    const line = strokeColor && strokeColor.a > 0.001 && parseFloat(s.strokeWidth) > 0 ? {
      w: r2(parseFloat(s.strokeWidth) * scale), color: hex(strokeColor),
      alpha: r2(strokeColor.a * (parseFloat(s.strokeOpacity) || 0) * opacity), dash: 'solid',
      cap: s.strokeLinecap, join: s.strokeLinejoin,
    } : null;
    return fill || line ? { fill, line } : { hidden: true };
  };
  const svgShapeItem = (paths, paint) => {
    const points = paths.flatMap((path) => path.points);
    if (!points.length) return null;
    const bounds = box(Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)),
      Math.max(...points.map((p) => p.x)), Math.max(...points.map((p) => p.y)));
    if (bounds.width < 0.5 || bounds.height < 0.5 || !inside(bounds, liveRoot())) return null;
    const normalized = paths.map((path) => ({ closed: path.closed, points: path.points.map((p) => ({
      x: Math.round((p.x - bounds.left) / bounds.width * 100000),
      y: Math.round((p.y - bounds.top) / bounds.height * 100000),
    })) }));
    return { kind: 'shape', ...rel(bounds), geom: 'custom', paths: normalized,
      fill: paint.fill, line: paint.line, alpha: 1 };
  };
  const emitEditableSvg = (svg) => {
    const rect = svg.getBoundingClientRect();
    const tags = [...svg.querySelectorAll('*')];
    const rootStyle = cs(svg);
    if (rect.width < 1 || rect.height < 1 || rect.width > 128 || rect.height > 128
        || tags.length > 40 || tags.some((node) => !SVG_ALLOWED.has(node.tagName.toLowerCase()))
        || (rootStyle.filter && rootStyle.filter !== 'none')
        || (rootStyle.clipPath && rootStyle.clipPath !== 'none')
        || ((rootStyle.maskImage || rootStyle.webkitMaskImage || 'none') !== 'none')
        || (rootStyle.mixBlendMode && rootStyle.mixBlendMode !== 'normal')) return false;
    const clip = clipFor(svg.parentElement);
    if (clip.rect && (!inside(rect, clip.rect) || clip.radius === -1
        || (clip.radius > 0 && touchesCorners(rect, clip.radiusRect, clip.radius)))) return false;
    const nodes = [...svg.querySelectorAll(SVG_GEOMETRY)];
    if (!nodes.length || nodes.length > 24) return false;
    const records = [];
    for (const node of nodes) {
      const current = svgPaint(node);
      if (!current) return false;
      if (current.hidden) continue;
      const pieces = svgPieces(node);
      if (!pieces) return false;
      const paths = [];
      try {
        for (const piece of pieces.nodes) {
          const sampled = sampleSvgPiece(piece);
          if (!sampled) return false;
          paths.push(sampled);
        }
      } finally { pieces.cleanup(); }
      records.push({ paint: current, paths });
    }
    if (!records.length || records.flatMap((record) => record.paths.flatMap((path) => path.points)).length > 320) return false;
    const oneStyle = records.every((record) => JSON.stringify(record.paint) === JSON.stringify(records[0].paint));
    const groupedOpacity = [svg, ...svg.querySelectorAll('g')].some((node) => parseFloat(cs(node).opacity) < 0.999);
    if (!oneStyle && groupedOpacity) return false;
    const groups = oneStyle
      ? [{ paint: records[0].paint, paths: records.flatMap((record) => record.paths) }] : records;
    const shapes = groups.map((group) => svgShapeItem(group.paths, group.paint));
    if (shapes.some((shape) => !shape) || items.length + shapes.length > MAX_ITEMS) return false;
    for (const shape of shapes) {
      push(shape, () => setImportant(svg, 'visibility', 'hidden'));
      tally('shape');
    }
    return true;
  };
  const emitReplaced = (el) => {
    emitBox(el, false);
    if (el.tagName.toUpperCase() === 'IMG') return emitImg(el);
    if (el.namespaceURI === SVG_NS && el.tagName.toLowerCase() === 'svg' && emitEditableSvg(el)) return;
    pushIso(el, el.tagName.toLowerCase());
  };

  // ── 文本 ────────────────────────────────────────────────────────────────
  const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui',
    'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong',
    '-apple-system', 'blinkmacsystemfont']);
  const GENERIC_FALLBACK = {
    serif: ['Times New Roman', 'SimSun'], 'ui-serif': ['Times New Roman', 'SimSun'],
    monospace: ['Courier New', 'SimHei'], 'ui-monospace': ['Courier New', 'SimHei'],
  };
  const CJK_FONT = /\b(SC|TC|HK|JP|KR|CJK)\b|Hei|Song|Kai|Ming|Mincho|Gothic|PingFang|YaHei|DengXian|Fang|[\u4e00-\u9fff]/i;
  const CJK_SERIF = /Serif|Song|Kai|Ming|Mincho|FangSong/i;
  const CJK_SANS = /Sans|Hei|Gothic|PingFang|YaHei|DengXian/i;
  const webFaces = new Map();
  const webFaceNames = new Map();
  // 名字看不出是中文字体的（Ma Shan Zheng、ZCOOL 系列）靠 unicode-range 认：
  // Google Fonts 的中文字体按字符切片，总有几片落在基本汉字区。
  const cjkFaces = new Set();
  const coversCjk = (ranges) => (ranges || '').split(',').some((part) => {
    const m = /U\+([0-9a-f?]+)(?:-([0-9a-f]+))?/i.exec(part.trim());
    if (!m) return false;
    const lo = parseInt(m[1].replace(/\?/g, '0'), 16);
    const hi = m[2] ? parseInt(m[2], 16) : parseInt(m[1].replace(/\?/g, 'f'), 16);
    return lo <= 0x9fff && hi >= 0x4e00;
  });
  for (const face of document.fonts) {
    const family = face.family.replace(/^["']|["']$/g, '');
    const name = family.toLowerCase();
    webFaceNames.set(name, family);
    webFaces.set(name, (webFaces.get(name) || false) || face.status === 'loaded');
    if (coversCjk(face.unicodeRange)) cjkFaces.add(name);
  }
  // CSS Font Loading API 只能告诉我们哪一族已加载，拿不到实际字体 URL。CSSOM 中的
  // @font-face 规则补齐资源地址和字重；Python 随后检查授权并把可用的 TTF/OTF 写进 PPTX。
  const fontFaces = [];
  const fontSources = (text, base) => {
    const out = [];
    const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)(?:\s*format\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\))?/gi;
    for (const m of (text || '').matchAll(re)) {
      const raw = (m[1] || m[2] || m[3] || '').trim();
      if (!raw) continue;
      try { out.push({ url: new URL(raw, base).href, format: (m[4] || m[5] || m[6] || '').trim().toLowerCase() }); } catch (e) { /* invalid URL */ }
    }
    return out;
  };
  const scanFontRules = (rules, base) => {
    for (const rule of rules) {
      if (rule.type === CSSRule.FONT_FACE_RULE) {
        const family = rule.style.getPropertyValue('font-family').trim().replace(/^["']|["']$/g, '');
        if (family) fontFaces.push({
          family, weight: rule.style.getPropertyValue('font-weight') || 'normal',
          style: rule.style.getPropertyValue('font-style') || 'normal',
          stretch: rule.style.getPropertyValue('font-stretch') || 'normal',
          unicodeRange: rule.style.getPropertyValue('unicode-range') || 'U+0-10FFFF',
          sources: fontSources(rule.style.getPropertyValue('src'), base),
        });
      } else if (rule.cssRules) scanFontRules(rule.cssRules, base);
      else if (rule.styleSheet) {
        try { scanFontRules(rule.styleSheet.cssRules, rule.styleSheet.href || base); } catch (e) { /* cross-origin CSS */ }
      }
    }
  };
  const fontStyleSheets = [];
  for (const sheet of document.styleSheets) {
    if (sheet.href) fontStyleSheets.push(sheet.href);
    try { scanFontRules(sheet.cssRules, sheet.href || location.href); } catch (e) { /* cross-origin CSS */ }
  }
  const isCjkFont = (name) => CJK_FONT.test(name) || cjkFaces.has(name.toLowerCase());
  const loadedCjkFallback = (generic) => {
    const candidates = [...cjkFaces]
      .filter((name) => webFaces.get(name))
      .map((name) => webFaceNames.get(name) || name);
    const serif = generic === 'serif' || generic === 'ui-serif' || generic === 'fangsong';
    const matcher = serif ? CJK_SERIF : CJK_SANS;
    return candidates.find((name) => matcher.test(name)) || null;
  };
  // 声明成网络字体却没加载成功的，浏览器实际也没用它，跳过；没声明过的当作本机字体。
  const usable = (name) => {
    const key = name.toLowerCase();
    if (GENERIC.has(key) || /emoji|symbol/i.test(name)) return false;
    return !webFaces.has(key) || webFaces.get(key);
  };
  const fontMemo = new Map();
  const fontsOf = (s) => {
    const list = s.fontFamily;
    if (fontMemo.has(list)) return fontMemo.get(list);
    const names = list.split(',').map((f) => f.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    const picked = names.filter(usable);
    const generic = names.find((n) => GENERIC.has(n.toLowerCase())) || 'sans-serif';
    const genericName = generic.toLowerCase();
    const fallback = GENERIC_FALLBACK[genericName] || ['Arial', 'Microsoft YaHei'];
    const latin = picked.find((n) => !isCjkFont(n)) || picked[0] || fallback[0];
    const ea = picked.find(isCjkFont) || loadedCjkFallback(genericName) || fallback[1];
    const out = { latin, ea,
      latinFallback: picked.find((n) => n !== latin && !webFaces.get(n.toLowerCase())) || fallback[0],
      eaFallback: picked.find((n) => n !== ea && isCjkFont(n)) || fallback[1] };
    fontMemo.set(list, out);
    return out;
  };
  // 文本框表达不了的写法：这些字改走透明截图，位置和层级仍然对，只是不能改字。
  const textIssue = (owner, block) => {
    for (let n = owner; n; n = n.parentElement) {
      const s = cs(n);
      if (s.writingMode && !s.writingMode.startsWith('horizontal')) return 'vertical';
      if (isBgText(s)) return 'gradientText';
      if (parseFloat(s.webkitTextStrokeWidth || '0') > 0) return 'strokeText';
      if (n === block || n === root) break;
    }
    const s = cs(owner);
    if ((s.textDecorationLine || '').replace(/\bnone\b/g, '').trim()
        && !/^(solid)?$/.test(s.textDecorationStyle || 'solid')) return 'textDecoration';
    const color = parseColor(s.color), fill = parseColor(s.webkitTextFillColor);
    if (fill && color && (fill.a !== color.a || fill.r !== color.r || fill.g !== color.g || fill.b !== color.b)) return 'fillText';
    return null;
  };
  const transformText = (text, s) => {
    if (s.textTransform === 'lowercase') return text.toLowerCase();
    if (s.textTransform === 'capitalize') return text.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
    return text;
  };
  // 文字只挂得住一个外阴影，取第一层：照片上的标题靠它保可读性，丢了比近似更糟。
  const textShadowOf = (s, factor) => {
    const text = s.textShadow;
    if (!text || text === 'none') return null;
    const first = splitTop(text)[0];
    const m = COLOR_HEAD.exec(first);
    const color = parseColor(m ? m[1] : 'rgba(0,0,0,0.5)');
    const nums = first.slice(m ? m[0].length : 0).match(/-?[\d.]+px/g) || [];
    const [x, y, blur] = nums.map((v) => parseFloat(v) * factor).concat([0, 0, 0]);
    if (!color || color.a < 0.02) return null;
    return { color: hex(color), alpha: r2(color.a), x: r2(x), y: r2(y), blur: r2(blur) };
  };
  const runStyle = (owner, blockScale) => {
    const s = cs(owner);
    const color = parseColor(s.color) || { r: 0, g: 0, b: 0, a: 1 };
    const fonts = fontsOf(s);
    const factor = blockScale / rootScale;
    const deco = s.textDecorationLine || '';
    const weight = parseInt(s.fontWeight, 10) || 400;
    return {
      font: fonts.latin, ea: fonts.ea, size: r2(parseFloat(s.fontSize) * factor),
      fontFallback: fonts.latinFallback, eaFallback: fonts.eaFallback,
      fontWeb: !!webFaces.get(fonts.latin.toLowerCase()), eaWeb: !!webFaces.get(fonts.ea.toLowerCase()),
      weight, bold: weight >= 600,
      italic: s.fontStyle === 'italic' || s.fontStyle.startsWith('oblique'),
      color: hex(color), alpha: +(color.a * alphaOf(owner)).toFixed(3),
      spacing: s.letterSpacing === 'normal' ? 0 : r2(parseFloat(s.letterSpacing) * factor),
      underline: deco.includes('underline'), strike: deco.includes('line-through'),
      caps: s.textTransform === 'uppercase' ? 'all' : (s.fontVariantCaps === 'small-caps' ? 'small' : null),
      shadow: textShadowOf(s, factor),
    };
  };
  const measureContext = document.createElement('canvas').getContext('2d');
  const fitRunToInk = (run) => {
    if (!measureContext || !run.text) return run.style;
    const style = { ...run.style };
    const families = `${JSON.stringify(style.font)}, ${JSON.stringify(style.ea)}`;
    measureContext.font = `${style.italic ? 'italic' : 'normal'} ${style.weight || 400} ${style.size}px ${families}`;
    const glyphWidth = measureContext.measureText(run.text).width;
    const gaps = Math.max(0, [...run.text].length - 1);
    const targetWidth = glyphWidth + style.spacing * gaps;
    const actualWidth = (run.right - run.left) / rootScale;
    if (!(targetWidth > actualWidth + 0.25) || !(glyphWidth > 0)) return style;
    // PowerPoint 会按目标字体的真实字面宽度绘制，即使文本框不折行也会越界。按浏览器
    // 实际墨迹宽度收小字号，保留字距和可编辑性，避免相邻 flex/grid 标题互相覆盖。
    const scale = Math.max(0.5, Math.min(1, (actualWidth - style.spacing * gaps) / glyphWidth));
    style.size = r2(style.size * scale);
    return style;
  };
  const roundedClipContains = (x, y, clip) => {
    const rr = clip.radiusRect;
    if (!rr) return true;
    const corners = clip.radius === -1 ? clip.corners
      : clip.radius > 0 ? Array(4).fill([clip.radius, clip.radius]) : null;
    if (!corners) return true;
    const tests = [
      [x < rr.left + corners[0][0] && y < rr.top + corners[0][1],
        rr.left + corners[0][0], rr.top + corners[0][1], corners[0]],
      [x > rr.right - corners[1][0] && y < rr.top + corners[1][1],
        rr.right - corners[1][0], rr.top + corners[1][1], corners[1]],
      [x > rr.right - corners[2][0] && y > rr.bottom - corners[2][1],
        rr.right - corners[2][0], rr.bottom - corners[2][1], corners[2]],
      [x < rr.left + corners[3][0] && y > rr.bottom - corners[3][1],
        rr.left + corners[3][0], rr.bottom - corners[3][1], corners[3]],
    ];
    for (const [active, cx, cy, [rx, ry]] of tests) {
      if (!active || rx < TOL || ry < TOL) continue;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 + 1e-4) return false;
    }
    return true;
  };
  const roundedClipCuts = (r, clip) => {
    const dx = Math.min(TOL, r.width / 4), dy = Math.min(TOL, r.height / 4);
    return [[r.left + dx, r.top + dy], [r.right - dx, r.top + dy],
      [r.right - dx, r.bottom - dy], [r.left + dx, r.bottom - dy]]
      .some(([x, y]) => !roundedClipContains(x, y, clip));
  };
  const clippedText = (el, ink, chars) => {
    for (let n = el; n; n = n.parentElement) {
      const s = cs(n);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const r = n.getBoundingClientRect();
        if (ink.left < r.left - TOL || ink.right > r.right + TOL || ink.top < r.top - TOL || ink.bottom > r.bottom + TOL) return true;
      }
      if (s.webkitLineClamp && s.webkitLineClamp !== 'none') return true;
      if (n === root) break;
    }
    // PowerPoint 的原生文本框不会继承祖先的圆角裁剪。若某个字符碰到被裁掉的角，
    // 只让这一块文字走透明快照；同页其余文字仍保持原生可编辑。
    const clip = clipFor(el.parentElement);
    return (chars || []).some((c) => roundedClipCuts(c.r, clip));
  };
  // 行内块、图片、图标夹在一行文字中间时，它是单独的一层，而 PPTX 里前后两段字会接到
  // 一起，正好压在它上面。落在行首行尾的不影响排版，照常转。
  const midLineObject = (block, lines) => {
    for (const el of block.querySelectorAll('*')) {
      const atomic = isReplaced(el) || ATOMIC_DISPLAY.test(cs(el).display);
      if (!atomic || !el.parentElement || blockOf(el.parentElement) !== block) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      for (const line of lines) {
        const overlap = Math.min(r.bottom, line.bottom) - Math.max(r.top, line.top);
        if (overlap < Math.min(r.height, line.bottom - line.top) / 2) continue;
        if (r.left > line.left + TOL && r.right < line.right - TOL) return true;
      }
    }
    return false;
  };
  // 多栏排版里，段落从栏底接到下一栏顶部时字符往右上跳，按行重建会把两栏的行拼到一起。
  const inColumns = (block) => {
    for (let n = block; n && n !== root.parentElement; n = n.parentElement) {
      const s = cs(n);
      if ((s.columnCount && s.columnCount !== 'auto') || (s.columnWidth && s.columnWidth !== 'auto')) return true;
    }
    return false;
  };
  // ::first-letter / ::first-line 的样式拿不到 run 上（Range 量出来的是本体样式），
  // 首字下沉之类只能整段截图。
  const FIRST_PROPS = ['fontSize', 'fontWeight', 'fontStyle', 'fontFamily', 'color', 'float', 'letterSpacing', 'textTransform'];
  const firstStyled = (block) => {
    for (let n = block; n && n !== root.parentElement; n = n.parentElement) {
      const s = cs(n);
      for (const pe of ['::first-letter', '::first-line']) {
        const p = getComputedStyle(n, pe);
        if (FIRST_PROPS.some((k) => p[k] !== s[k])) return true;
      }
    }
    return false;
  };
  const splitLines = (chars) => {
    // 切行主要看横向回跳：同一行里字符只往右走，折到下一行才会跳回左边。只比纵向
    // 位置不够——行高收得紧的标题，上下两行字符的内容框本身就是重叠的。
    const lines = [];
    const midY = (r) => r.top + r.height / 2;
    let prev = null;
    for (const c of chars) {
      let line = lines[lines.length - 1];
      const wrapped = prev && c.r.left < prev.r.left - TOL && midY(c.r) > midY(prev.r) + TOL;
      prev = c;
      if (!line || wrapped || c.r.top >= line.bottom - TOL) {
        line = { top: c.r.top, bottom: c.r.bottom, left: c.r.left, right: c.r.right, chars: [] };
        lines.push(line);
      }
      line.top = Math.min(line.top, c.r.top); line.bottom = Math.max(line.bottom, c.r.bottom);
      line.left = Math.min(line.left, c.r.left); line.right = Math.max(line.right, c.r.right);
      line.chars.push(c);
    }
    return lines;
  };
  const toRuns = (lines, blockScale) => lines.map((line) => {
    const runs = [];
    for (const c of line.chars) {
      const style = { ...runStyle(c.owner, blockScale) };
      // Web font缺少单个符号时，PowerPoint 的自动替代可能把十字等字符映成彩色 emoji。
      // 只给该字符显式指定符号字体，不牵连同一标题里的拉丁/泰文主字体。
      if (c.ch === '\u271d') {
        style.font = 'Arial Unicode MS'; style.ea = 'Arial Unicode MS';
        style.fontWeb = false; style.eaWeb = false;
      }
      // PowerPoint 会按 run 的语言决定弯引号等中性标点使用 latin 还是 ea 字体。若把
      // “中文” 合成一个 zh-CN run，引号会被当成全角 CJK 字形，标题会凭空变宽。
      const script = /[\u2e80-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/u.test(c.ch) ? 'ea' : 'latin';
      const key = `${script}:${JSON.stringify(style)}`;
      const text = transformText(c.ch.replace(/[\s\u00a0]+/g, ' '), cs(c.owner));
      const last = runs[runs.length - 1];
      if (last && last.key === key) {
        last.text += text;
        last.left = Math.min(last.left, c.r.left);
        last.right = Math.max(last.right, c.r.right);
      } else runs.push({ key, text, style, left: c.r.left, right: c.r.right });
    }
    // 行尾的空格在浏览器里是悬挂的，丢掉。
    if (runs.length) runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/\s+$/, '');
    if (runs.length) runs[0].text = runs[0].text.replace(/^\s+/, '');
    return runs.filter((r) => r.text).map((run) => ({ text: run.text, ...fitRunToInk(run) }));
  });

  const range = document.createRange();
  let charBudget = MAX_CHARS;
  const allOwners = new Set();
  const textItems = [];
  const blockLayers = new Map();
  const emitText = (block, nodes, layer) => {
    if (!blockLayers.has(block)) blockLayers.set(block, new Set());
    blockLayers.get(block).add(layer);
    const owners = new Set();
    const chars = [];
    let issue = null;
    for (const node of nodes) {
      const owner = node.parentElement;
      const s = cs(owner);
      if (s.visibility !== 'visible') continue;
      const own = textIssue(owner, block);
      const color = parseColor(s.color);
      // 渐变字的写法正是 color: transparent 加 background-clip: text，要先认出效果再看透明度。
      if (!own && (color ? color.a : 1) * alphaOf(owner) < 0.02) continue;
      owners.add(owner);
      issue = issue || own;
      if (issue) continue;
      const text = node.textContent;
      for (let i = 0; i < text.length && charBudget > 0; ) {
        const step = text.codePointAt(i) > 0xffff ? 2 : 1;
        range.setStart(node, i);
        range.setEnd(node, i + step);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (rects.length) { chars.push({ ch: text.slice(i, i + step), r: rects[rects.length - 1], owner }); charBudget--; }
        i += step;
      }
    }
    if (!owners.size) return;
    owners.forEach((o) => allOwners.add(o));
    if (issue) return pushTextIso(owners, issue);
    if (!chars.length) return;
    if (charBudget <= 0) return pushTextIso(owners, 'budget');
    const lines = splitLines(chars);
    const ink = box(Math.min(...lines.map((l) => l.left)), lines[0].top,
      Math.max(...lines.map((l) => l.right)), lines[lines.length - 1].bottom);
    if (!intersect(ink, rootRect)) return;
    if (!inside(ink, rootRect)) return pushTextIso(owners, 'outsideFrame');
    if (clippedText(nodes[0].parentElement, ink, chars)) return pushTextIso(owners, 'clippedText');
    if (inColumns(block)) return pushTextIso(owners, 'columns');
    if (firstStyled(block)) return pushTextIso(owners, 'firstLetter');
    if (midLineObject(block, lines)) return pushTextIso(owners, 'inlineObject');
    const blockRect = block.getBoundingClientRect();
    const blockScale = block.offsetWidth ? blockRect.width / block.offsetWidth : rootScale;
    const runLines = toRuns(lines, blockScale);
    if (!runLines.some((runs) => runs.length)) return;
    const bs = cs(block);
    const tops = lines.map((l) => l.top);
    const steps = tops.slice(1).map((t, i) => t - tops[i]);
    const gaps = [...steps].sort((a, b) => a - b);
    const contentH = lines[0].bottom - lines[0].top;
    // 行距取不小于中位数六成的最小间距：<br><br> 留出的空行会让个别间距翻倍，只有两行时
    // 中位数就是那个翻倍的值。
    const median = gaps[Math.floor(gaps.length / 2)];
    let pitch = gaps.length ? gaps.find((g) => g >= median * 0.6) : parseFloat(bs.lineHeight) * blockScale;
    if (!(pitch > 0)) pitch = contentH;
    // 空行里没有字符，只能从间距反推：多出几倍行距就补几个空行，否则下一段会顶上来。
    const outLines = [];
    runLines.forEach((runs, i) => {
      const blanks = i ? Math.max(0, Math.round(steps[i - 1] / pitch) - 1) : 0;
      for (let k = 0; k < blanks; k++) outLines.push([]);
      outLines.push(runs);
    });
    const align = { center: 'ctr', right: 'r', end: 'r', '-webkit-center': 'ctr', '-webkit-right': 'r', justify: 'just' }[bs.textAlign] || 'l';
    const list = [...owners];
    const at = rel(ink);
    if (push({ kind: 'text', ...at, firstLineHeight: r2(contentH / rootScale), lineHeight: r2(pitch / rootScale),
      align, lines: outLines,
      lineBoxes: lines.map((line) => rel(box(line.left, line.top, line.right, line.bottom))) },
    () => hideText(list),
    { owners: list, iso: { mode: 'text', owners: list },
      rectFn: () => intersect(expand(ink, 24), liveRoot()) })) {
      textItems.push({ item: items[items.length - 1], block });
      tally('text');
    }
  };

  // ── 绘制顺序（CSS 2.1 附录 E）──────────────────────────────────────────
  // 每个层叠上下文内部：自身背景 → 负 z → 块级盒子背景 → 浮动 → 行内内容（文字、
  // 替换元素、行内块、列表符号） → z 为 0/auto 的定位元素（树序） → 正 z。
  // z:auto 的定位元素、浮动、行内块不建立层叠上下文：它们自己作为一个整体画，但内部的
  // 定位后代和子层叠上下文要提到外层最近的层叠上下文里，和那里的兄弟一起按 z 排序。
  const zOf = (s) => (s.zIndex === 'auto' ? 0 : parseInt(s.zIndex, 10) || 0);
  const flexItem = (el) => el.parentElement && /flex|grid/.test(cs(el.parentElement).display);
  const hasTransform = (s) => (s.transform && s.transform !== 'none') || (s.translate && s.translate !== 'none')
    || (s.rotate && s.rotate !== 'none') || (s.scale && s.scale !== 'none');
  const isPositioned = (s) => s.position !== 'static';
  const hasBackdrop = (s) => (s.backdropFilter && s.backdropFilter !== 'none')
    || (s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none');
  const hasVisibleText = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const owner = node.parentElement;
      if (!owner || owner.namespaceURI === SVG_NS) continue;
      const s = cs(owner);
      if (s.display === 'none' || s.visibility !== 'visible' || alphaOf(owner) <= 0.01) continue;
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some((rect) => rect.width > 0 && rect.height > 0
          && intersect(rect, rootRect))) return true;
    }
    return false;
  };
  const isSC = (el, s) => (isPositioned(s) && s.zIndex !== 'auto') || s.position === 'fixed' || s.position === 'sticky'
    || (s.zIndex !== 'auto' && flexItem(el)) || parseFloat(s.opacity) < 1 || hasTransform(s) || s.filter !== 'none' || s.isolation === 'isolate'
    || (s.clipPath && s.clipPath !== 'none') || ((s.maskImage || s.webkitMaskImage || 'none') !== 'none')
    || (s.mixBlendMode && s.mixBlendMode !== 'normal') || (s.perspective && s.perspective !== 'none')
    || hasBackdrop(s)
    || /transform|opacity|filter/.test(s.willChange || '') || /paint|strict|content|layout/.test(s.contain || '');
  // 整棵子树只能按图处理的效果。只含平移和缩放的 transform 已经反映在包围盒里，照常拆。
  const effectOf = (el, s) => {
    if (hasBackdrop(s)) {
      const r = el.getBoundingClientRect();
      // 无文字的小控件仍整组截图，避免图标与毛玻璃底拆层；只要包含可见 DOM 文字，
      // 就沿用 box snap，仅烘焙毛玻璃背景，再把文字和可拆子对象叠回去。
      if (r.width * r.height < rootRect.width * rootRect.height * 0.2
          && !hasVisibleText(el)) return 'backdropGroup';
    }
    if (s.mixBlendMode && s.mixBlendMode !== 'normal') return 'blend';
    if (s.filter && s.filter !== 'none') return 'filter';
    if ((s.maskImage || s.webkitMaskImage || 'none') !== 'none') return 'mask';
    if (s.clipPath && s.clipPath !== 'none') return 'clipPath';
    if ((s.rotate && s.rotate !== 'none') || (s.perspective && s.perspective !== 'none')) return 'transform';
    if (s.transform && s.transform !== 'none') {
      try {
        const m = new DOMMatrixReadOnly(s.transform);
        if (!m.is2D || Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3) return 'transform';
      } catch (e) { return 'transform'; }
    }
    return null;
  };
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'HEAD', 'TITLE']);
  let layerSeq = 0;

  // 整组透明（opacity < 1）时浏览器先把子树合成再统一变透明；拆开后每个对象各自半透明，
  // 重叠处会透出下层（文字压在底色上也算重叠），这种组只能整体截图。
  const OPACITY_ISO = 0.98;
  const paints = (el, s) => {
    const bg = parseColor(s.backgroundColor);
    return isReplaced(el) || (bg && bg.a > 0.01) || s.backgroundImage !== 'none' || s.boxShadow !== 'none'
      || ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none')
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  };
  const overlapsInside = (el) => {
    const rects = [];
    for (const d of [el, ...el.querySelectorAll('*')]) {
      const s = cs(d);
      if (s.display === 'none' || s.visibility !== 'visible' || !paints(d, s)) continue;
      const r = d.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (rects.some((o) => intersect(o, r)) || rects.length > 80) return true;
      rects.push(r);
    }
    return false;
  };
  const queue = (sc, z, run) => (z < 0 ? sc.negZ : z > 0 ? sc.posZ : sc.zero).push({ z, run });
  const pseudoMemo = new Map();
  const pseudosOf = (el) => {
    if (!pseudoMemo.has(el)) pseudoMemo.set(el, pseudoItems(el));
    return pseudoMemo.get(el);
  };
  // 按树序把定位后代、子层叠上下文、定位的伪元素挂到 sc 上；遇到子层叠上下文就停，
  // 它内部的东西由它自己排。z:auto 的定位元素自己排进 z=0 层，后代继续往下找。
  const hoist = (el, sc) => {
    const positionedPseudos = (node, pe) => pseudosOf(node)
      .filter((p) => p.pe === pe && isPositioned(p.s))
      .forEach((p) => queue(sc, zOf(p.s), () => emitPseudo(p)));
    const walk = (node) => {
      for (const child of node.children) {
        if (SKIP_TAGS.has(child.tagName.toUpperCase())) continue;
        const s = cs(child);
        if (s.display === 'none') continue;
        if (isSC(child, s)) { queue(sc, zOf(s), () => paintSC(child)); continue; }
        if (isPositioned(s)) queue(sc, 0, () => paintUnit(child));
        if (isReplaced(child)) continue;
        positionedPseudos(child, '::before');
        walk(child);
        positionedPseudos(child, '::after');
      }
    };
    positionedPseudos(el, '::before');
    walk(el);
    positionedPseudos(el, '::after');
  };
  const markerIds = new Map();
  const emitMarker = (li) => {
    const s = cs(li);
    if (s.visibility !== 'visible') return;
    const ms = getComputedStyle(li, '::marker');
    if (s.listStyleType === 'none' && s.listStyleImage === 'none'
        && (!ms.content || /^(normal|none|""|'')$/.test(ms.content))) return;
    let id = markerIds.get(li);
    if (!id) { id = String(markerIds.size + 1); markerIds.set(li, id); mark(li, 'data-cc-pm', id); }
    // 外侧符号画在 li 盒子左边，截图范围往左多留一段；透明边随后会被收掉。
    const rectFn = () => {
      const r = li.getBoundingClientRect();
      return intersect(box(r.left - 80, r.top, r.right, r.bottom), liveRoot());
    };
    const r = rectFn();
    if (!r) return;
    if (push({ kind: 'iso', reason: 'marker', rect: rel(r) },
      () => hideRules.push(`html [data-cc-pm="${id}"]::marker{color:transparent!important;-webkit-text-fill-color:transparent!important}`),
      { iso: { mode: 'marker', el: li, color: ms.color }, rectFn })) tally('marker');
  };

  const collect = (parent, ctx) => {
    const pseudos = parent === ctx.owner || parent.nodeType !== 1 ? [] : pseudosOf(parent);
    const place = (p) => { if (!isPositioned(p.s)) ctx.inline.push({ type: 'pseudo', p }); };
    pseudos.filter((p) => p.pe === '::before').forEach(place);
    for (const child of parent.childNodes) {
      if (child.nodeType === 3) {
        if (!child.textContent.trim() || parent.namespaceURI === SVG_NS) continue;
        const block = blockOf(parent);
        if (!ctx.groups.has(block)) { ctx.groups.set(block, []); ctx.inline.push({ type: 'text', block }); }
        ctx.groups.get(block).push(child);
        continue;
      }
      if (child.nodeType !== 1 || SKIP_TAGS.has(child.tagName.toUpperCase())) continue;
      const s = cs(child);
      if (s.display === 'none') continue;
      if (s.display === 'contents') { collect(child, ctx); continue; }
      if (isSC(child, s) || isPositioned(s)) continue;  // 已由 hoist 挂到层叠上下文上
      if (s.float !== 'none') ctx.floats.push(child);
      else if (isReplaced(child)) ctx.inline.push({ type: 'replaced', el: child });
      else if (ATOMIC_DISPLAY.test(s.display)) ctx.inline.push({ type: 'atomic', el: child });
      else if (isInline(child)) { ctx.inline.push({ type: 'inlineBox', el: child }); collect(child, ctx); }
      else {
        ctx.blocks.push(child);
        if (s.display === 'list-item') ctx.inline.push({ type: 'marker', el: child });
        collect(child, ctx);
      }
    }
    pseudos.filter((p) => p.pe === '::after').forEach(place);
  };

  // 流内内容：块级背景 → 浮动 → 行内内容。定位的东西不在这里，在层叠上下文的 z 列表里。
  const paintFlow = (el) => {
    const ctx = { owner: el, layer: ++layerSeq, groups: new Map(), blocks: [], floats: [], inline: [] };
    const own = pseudosOf(el).filter((p) => !isPositioned(p.s));
    own.filter((p) => p.pe === '::before').forEach((p) => ctx.inline.push({ type: 'pseudo', p }));
    collect(el, ctx);
    own.filter((p) => p.pe === '::after').forEach((p) => ctx.inline.push({ type: 'pseudo', p }));
    if (el !== root && cs(el).display === 'list-item') ctx.inline.unshift({ type: 'marker', el });
    ctx.blocks.forEach((b) => emitBox(b, false));
    ctx.floats.forEach((f) => paintUnit(f));
    // CSS 行内盒背景先于同一行的文字墨迹绘制；先落所有 inlineBox，避免高亮色块/快照
    // 后写入 PPTX 时盖住已经生成的可编辑文字。
    ctx.inline.filter((e) => e.type === 'inlineBox').forEach((e) => emitBox(e.el, true));
    for (const e of ctx.inline) {
      if (e.type === 'text') emitText(e.block, ctx.groups.get(e.block), ctx.layer);
      else if (e.type === 'replaced') emitReplaced(e.el);
      else if (e.type === 'atomic') paintUnit(e.el);
      else if (e.type === 'inlineBox') continue;
      else if (e.type === 'pseudo') emitPseudo(e.p);
      else if (e.type === 'marker') emitMarker(e.el);
    }
  };
  // 自成一层但不建立层叠上下文的：z:auto 的定位元素、浮动、行内块。
  const paintUnit = (el) => {
    if (items.length >= MAX_ITEMS) return;
    if (isReplaced(el)) return emitReplaced(el);
    emitBox(el, isInline(el));
    paintFlow(el);
  };
  const rootIsSC = isSC(root, cs(root));
  const paintSC = (el) => {
    if (items.length >= MAX_ITEMS) return;
    const s = cs(el);
    if (el !== root) {
      const eff = effectOf(el, s);
      if (eff === 'blend') {
        emitBox(el, false);
        return pushSnap('blend', () => intersect(expand(subtreeRect(el) || el.getBoundingClientRect(), 2), liveRoot()),
          () => setImportant(el, 'opacity', '0'));
      }
      // 纯装饰滤镜通常是半透明环境光。透明 PNG 交给 PowerPoint 再合成会改变亮度，
      // 连同已经绘制的底层一起截图可固定浏览器中的最终颜色。
      if (eff === 'filter' && s.pointerEvents === 'none') {
        const rectFn = () => intersect(
          expand(subtreeRect(el) || el.getBoundingClientRect(), filterOutset(el)), liveRoot());
        const r = rectFn();
        if (!r || !pushSnap('filter', rectFn, () => setImportant(el, 'opacity', '0'))) return;
        // Python 会把覆盖四分之一以上页面的滤镜快照扩成整页，避免暗色背景接缝；
        // 因而此时要提起全部原生文字，而不仅是当前局部矩形相交的文字。
        const coverage = r.width * r.height / Math.max(1, rootRect.width * rootRect.height);
        const lifted = liftEditableTextAboveLastLayer(coverage >= 0.25 ? liveRoot() : r);
        if (lifted) counts.filterTextLifted = (counts.filterTextLifted || 0) + lifted;
        return;
      }
      if (eff === 'backdropGroup') {
        isoRoots.add(el);
        return pushSnap('backdropGroup',
          () => intersect(subtreeRect(el) || el.getBoundingClientRect(), liveRoot()),
          () => setImportant(el, 'opacity', '0'));
      }
      if (eff) return pushIso(el, eff);
      if (parseFloat(s.opacity) < OPACITY_ISO && !isReplaced(el) && overlapsInside(el)) return pushIso(el, 'groupOpacity');
      if (isReplaced(el)) return emitReplaced(el);
      emitBox(el, isInline(el));
    }
    const sc = { negZ: [], zero: [], posZ: [] };
    hoist(el, sc);
    const byZ = (a, b) => a.z - b.z;
    // 导出根元素自己不建立层叠上下文时，负 z 的内容画在它的背景下面（属于更外层），
    // 不拆，原样留在底图里就是浏览器看到的样子。
    if (el !== root || rootIsSC) sc.negZ.sort(byZ).forEach((e) => e.run());
    paintFlow(el);
    sc.zero.forEach((e) => e.run());
    sc.posZ.sort(byZ).forEach((e) => e.run());
  };
  paintSC(root);

  // 结构门禁：页面上确实有墨迹的 DOM 文本，必须落到文本框或某个覆盖它的截图层。
  // 遍历/层叠判断若漏掉一个标题，宁可只把该块整体截图，也不能静默交付空白。
  const uncoveredText = new Set();
  const textWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = textWalker.nextNode(); node; node = textWalker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const owner = node.parentElement;
    if (!owner || cs(owner).visibility !== 'visible' || cs(owner).display === 'none') continue;
    if (allOwners.has(owner) || [...isoRoots].some((isoRoot) => isoRoot.contains(owner))) continue;
    range.selectNodeContents(node);
    const visible = [...range.getClientRects()].some((rect) => rect.width > 0 && rect.height > 0
      && intersect(rect, rootRect));
    if (!visible) continue;
    const block = blockOf(owner);
    uncoveredText.add(block === root ? owner : block);
  }
  for (const block of [...uncoveredText].slice(0, 20)) pushIso(block, 'textCoverage');
  if (uncoveredText.size) counts.visibleTextUncovered = uncoveredText.size;

  // 同一个块的文字被拆进了不同层（中间夹着定位的 span 之类），各段单独成框会互相挤占
  // 位置，全部改成透明截图。
  for (const { item, block } of textItems) {
    if (blockLayers.get(block).size < 2) continue;
    item.pub = { kind: 'iso', reason: 'splitText', rect: item.pub };
    item.iso = { mode: 'text', owners: item.owners };
    tally('splitText');
  }

  // ── 继承值钉住 ─────────────────────────────────────────────────────────
  // 藏字靠的几个属性都会继承。先把文字所在元素的后代和伪元素按现值钉成行内样式，
  // 之后藏某个文本框时只改它自己的 owner，别的层的字、::marker 列表符号不会被连带抹掉。
  const PIN = ['-webkit-text-fill-color', 'text-shadow', '-webkit-text-stroke-width', 'text-decoration-color', 'text-emphasis-color'];
  const pinRules = [];
  let pinSeq = 0;
  const pinPseudo = (el) => {
    const rules = [];
    for (const pe of ['::before', '::after', '::marker']) {
      const ps = getComputedStyle(el, pe);
      if (pe === '::marker' ? cs(el).display !== 'list-item' : (ps.content === 'none' || ps.content === 'normal')) continue;
      rules.push(`${pe}{${PIN.map((p) => `${p}:${ps.getPropertyValue(p)} !important`).join(';')}}`);
    }
    if (!rules.length) return;
    const id = String(++pinSeq);
    mark(el, 'data-cc-pk', id);
    rules.forEach((r) => pinRules.push(`[data-cc-pk="${id}"]${r}`));
  };
  const pinned = new Set();
  const pinValues = [];
  for (const owner of allOwners) {
    for (const d of [owner, ...owner.querySelectorAll('*')]) {
      if (pinned.has(d)) continue;
      pinned.add(d);
      pinPseudo(d);
      if (d !== owner && !allOwners.has(d)) {
        const s = getComputedStyle(d);
        pinValues.push([d, PIN.map((p) => s.getPropertyValue(p))]);
      }
    }
  }
  const pinSheet = document.createElement('style');
  pinSheet.setAttribute('data-cc-pptx', 'pin');
  pinSheet.textContent = pinRules.join('\n');
  document.head.appendChild(pinSheet);
  for (const [el, values] of pinValues) PIN.forEach((p, i) => setImportant(el, p, values[i]));

  // ── 对外接口：Python 逐层隐藏、单独渲染、截图，最后恢复 ────────────────
  const isoSheet = document.createElement('style');
  isoSheet.setAttribute('data-cc-pptx', 'iso');
  document.head.appendChild(isoSheet);
  const isoMarks = [];
  const isoTouched = [];
  const isoStyle = (el, prop, value) => {
    isoTouched.push([el, prop, el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
    el.style.setProperty(prop, value, 'important');
  };
  const undo = (list) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const [el, prop, value, priority] = list[i];
      if (value) el.style.setProperty(prop, value, priority); else el.style.removeProperty(prop);
    }
    list.length = 0;
  };
  const ISO_BASE = 'html,body{background:transparent!important}'
    + 'html[data-cc-isoon] *:not([data-cc-iso]):not([data-cc-iso] *){visibility:hidden!important}'
    + '[data-cc-iso]{visibility:visible!important}[data-cc-isohide]{visibility:hidden!important}';
  const hidden = new Set();
  const docRect = (r) => {
    if (!r) return null;
    const f = liveRoot();
    return { x: r2(r.left + scrollX), y: r2(r.top + scrollY), w: r2(r.width), h: r2(r.height),
      frameX: f.left + scrollX, frameY: f.top + scrollY, scale: rootScale };
  };
  window.__ccPptx = {
    // 截不了的层留在底图里：标成已隐藏但不真的藏。
    keep(list) { list.forEach((i) => hidden.add(i)); },
    hideFrom(from) {
      for (let i = items.length - 1; i >= from; i--) {
        if (hidden.has(i)) continue;
        hidden.add(i);
        items[i].hide();
      }
      hideSheet.textContent = hideRules.join('\n');
    },
    rect(i) { return docRect(items[i].rectFn ? items[i].rectFn() : null); },
    frame() { return docRect(liveRoot()); },
    isoBegin(i) {
      const iso = items[i].iso;
      if (!iso) return false;
      mark(document.documentElement, 'data-cc-isoon', '', isoMarks);
      let css = ISO_BASE;
      if (iso.mode === 'tree') mark(iso.el, 'data-cc-iso', '', isoMarks);
      if (iso.mode === 'pseudo') {
        mark(iso.el, 'data-cc-isop', '', isoMarks);
        css = `${ISO_BASE}html[data-cc-isoon] *{visibility:hidden!important}[data-cc-isop]${iso.pe}{visibility:visible!important}`;
      }
      const BARE = '[data-cc-iso]{background-color:transparent!important;border-color:transparent!important;'
        + 'box-shadow:none!important;outline-color:transparent!important}'
        + '[data-cc-iso]::before,[data-cc-iso]::after{visibility:hidden!important}';
      if (iso.mode === 'text') {
        const set = new Set(iso.owners);
        for (const o of iso.owners) {
          mark(o, 'data-cc-iso', '', isoMarks);
          if (!isBgText(cs(o))) isoStyle(o, 'background-image', 'none');
          for (const d of o.querySelectorAll('*')) if (!set.has(d)) mark(d, 'data-cc-isohide', '', isoMarks);
        }
        css += `${BARE}[data-cc-iso]::marker{color:transparent!important}`;
      }
      // 列表符号：只留 li 本身，字设成透明色，符号单独把颜色改回来。
      if (iso.mode === 'marker') {
        mark(iso.el, 'data-cc-iso', '', isoMarks);
        mark(iso.el, 'data-cc-isom', '', isoMarks);
        isoStyle(iso.el, 'color', 'transparent');
        isoStyle(iso.el, 'text-shadow', 'none');
        isoStyle(iso.el, 'background-image', 'none');
        for (const d of iso.el.querySelectorAll('*')) mark(d, 'data-cc-isohide', '', isoMarks);
        css += `${BARE}html [data-cc-isom]::marker{color:${iso.color}!important;-webkit-text-fill-color:${iso.color}!important}`;
      }
      isoSheet.textContent = css;
      return true;
    },
    isoEnd() {
      for (const [el, attr] of isoMarks) el.removeAttribute(attr);
      isoMarks.length = 0;
      undo(isoTouched);
      isoSheet.textContent = '';
    },
    restore() {
      this.isoEnd();
      undo(touched);
      for (const [el, attr] of marks) el.removeAttribute(attr);
      [hideSheet, pinSheet, isoSheet].forEach((sheet) => sheet.remove());
      hidden.clear();
      window.__ccPptx = null;
    },
  };
  return { width: r2(W), height: r2(H), items: items.map((it) => it.pub), counts, fontFaces, fontStyleSheets,
    scroll: { x: scrollX, y: scrollY } };
}
